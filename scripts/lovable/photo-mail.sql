-- Lovable only, after photo-alerts.sql. Provision only the SHA-256 digest privately.
begin;
set local lock_timeout='4s';
do $$ begin
  if to_regclass('cron.job') is null or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null
    or to_regprocedure('private.iq_photo_current_alerts(timestamptz)') is null
    or to_regprocedure('public.iq_photo_editor(text,jsonb)') is null
    or not exists(select from pg_class where oid='private.iq_photo_alert_outbox'::regclass
      and relrowsecurity and not has_table_privilege('anon',oid,'SELECT')
      and not has_table_privilege('authenticated',oid,'SELECT'))
    then raise exception 'Check ZadarIQ, pg_net, pg_cron and photo-alerts.sql'; end if;
end $$;

create table if not exists private.iq_photo_mail_config(
 singleton boolean primary key default true check(singleton),
 key_hash text not null check(key_hash collate "C" ~ '^[0-9a-f]{64}$'),
 enabled boolean not null default false, activated_at timestamptz not null default now()
);
create table if not exists private.iq_photo_mail_delivery(
 kind text, ref text, primary key(kind,ref),
 delivery uuid unique not null default gen_random_uuid(), ticket_hash text unique,
 attempts int not null default 0 check(attempts between 0 and 3),
 first_try timestamptz not null default now(), last_try timestamptz,
 claimed_at timestamptz, ack_at timestamptz, sent_at timestamptz
);
alter table private.iq_photo_mail_config enable row level security;
alter table private.iq_photo_mail_delivery enable row level security;
revoke all on private.iq_photo_mail_config,private.iq_photo_mail_delivery from public,anon,authenticated;

create or replace function private.iq_photo_mail_activate()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.enabled and not old.enabled then new.activated_at:=now(); end if;
 return new;
end $$;
revoke all on function private.iq_photo_mail_activate() from public,anon,authenticated;
create or replace trigger iq_photo_mail_activate before update of enabled on private.iq_photo_mail_config
 for each row execute function private.iq_photo_mail_activate();

-- Only the opaque ticket enters the queue. It grants no access without Vercel's secret.
create or replace function private.iq_photo_mail_enqueue(k text,f text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare t text; req bigint;
begin
 if not exists(select from private.iq_photo_mail_config c where singleton and
   ((k='test' and f='test' and not enabled) or (enabled and exists(
     select from private.iq_photo_alert_outbox o where o.kind=k and o.ref=f
       and o.created_at>=c.activated_at and o.sent_at is null)))) then return false; end if;
 insert into private.iq_photo_mail_delivery(kind,ref) values(k,f) on conflict do nothing;
 t:=encode(extensions.gen_random_bytes(32),'hex');
 update private.iq_photo_mail_delivery set
   ticket_hash=encode(extensions.digest(t,'sha256'),'hex'),
   attempts=attempts+1,last_try=now(),claimed_at=null,ack_at=null
 where kind=k and ref=f and sent_at is null and attempts<3 and first_try>now()-interval '23 hours'
   and (last_try is null or last_try<=now()-case attempts when 1 then interval '10 min' else interval '30 min' end);
 if not found then return false; end if;
 begin
   req:=net.http_post(url:='https://www.zadariq.city/api/photo-mail',
      body:=jsonb_build_object('ticket',t),headers:='{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds:=30000);
 exception when others then req:=null;
 end;
 return req is not null;
end $$;
revoke all on function private.iq_photo_mail_enqueue(text,text) from public,anon,authenticated;

create or replace function private.iq_photo_mail_test()
returns boolean language sql security invoker set search_path='' as $$
 select private.iq_photo_mail_enqueue('test','test')
$$;
revoke all on function private.iq_photo_mail_test() from public,anon,authenticated;

create or replace function private.iq_photo_mail_trigger()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform private.iq_photo_mail_enqueue(new.kind,new.ref);
 return new;
exception when others then return new;
end $$;
revoke all on function private.iq_photo_mail_trigger() from public,anon,authenticated;
create or replace trigger iq_photo_mail_trigger after insert on private.iq_photo_alert_outbox
 for each row execute function private.iq_photo_mail_trigger();

-- Only retry current, unacknowledged events. Every attempt has a new ticket, one stable delivery ID.
create or replace function private.iq_photo_mail_tick()
returns void language plpgsql security invoker set search_path='' as $$
declare r record;
begin
 if not pg_try_advisory_xact_lock(67814,36) then return; end if;
 for r in select o.kind,o.ref from private.iq_photo_alert_outbox o
   join private.iq_photo_current_alerts() a using(kind,ref)
   left join private.iq_photo_mail_delivery d using(kind,ref)
   join private.iq_photo_mail_config c on c.enabled and o.created_at>=c.activated_at
   where o.sent_at is null and (d.delivery is null or
     (d.attempts<3 and d.sent_at is null and d.first_try>now()-interval '23 hours'
       and d.last_try<=now()-case d.attempts when 1 then interval '10 min' else interval '30 min' end))
   order by o.created_at limit 8
 loop
   perform private.iq_photo_mail_enqueue(r.kind,r.ref);
 end loop;
end $$;
revoke all on function private.iq_photo_mail_tick() from public,anon,authenticated;

create or replace function public.iq_photo_mail(op text,p jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 c private.iq_photo_mail_config; d private.iq_photo_mail_delivery; why text;
begin
 if jsonb_typeof(p->'token') is distinct from 'string' or (p->>'token') collate "C" !~ '^[0-9a-f]{64}$'
   then return '{"error":401}'; end if;
 select * into c from private.iq_photo_mail_config where singleton
    and key_hash=encode(extensions.digest(convert_to(p->>'token','UTF8'),'sha256'),'hex') for share;
 if not found then return '{"error":401}'; end if;
 if op is null or op not in ('claim','ack') or jsonb_typeof(p->'ticket') is distinct from 'string'
   or (p->>'ticket') collate "C" !~ '^[0-9a-f]{64}$'
   or (op='claim' and p-'ticket'-'token'<>'{}'::jsonb)
   or (op='ack' and (p-'ticket'-'token'-'delivery'-'accepted'<>'{}'::jsonb
     or jsonb_typeof(p->'delivery') is distinct from 'string'
     or jsonb_typeof(p->'accepted') is distinct from 'boolean'))
   then return '{"error":400}'; end if;
 select * into d from private.iq_photo_mail_delivery
   where ticket_hash=encode(extensions.digest(p->>'ticket','sha256'),'hex') for update;
 if not found or d.last_try<=clock_timestamp()-interval '4 minutes' then return '{"error":404}'; end if;
 if d.ack_at is not null or d.sent_at is not null then return '{"error":409}'; end if;
 if op='claim' then
   if d.claimed_at is not null then return '{"error":409}'; end if;
   if d.kind='test' then
     if c.enabled then return '{"error":404}'; end if;
   else
     select a.reason into why from private.iq_photo_current_alerts() a
       join private.iq_photo_alert_outbox o using(kind,ref)
       where c.enabled and o.kind=d.kind and o.ref=d.ref and o.created_at>=c.activated_at and o.sent_at is null;
     if not found then return '{"error":404}'; end if;
   end if;
   update private.iq_photo_mail_delivery set claimed_at=now() where delivery=d.delivery;
   return jsonb_build_object('kind',d.kind,'ref',case when d.kind in ('submitted','hold') then left(d.ref,8)
      else d.ref end,'reason',why,'delivery',d.delivery);
 end if;
 if d.claimed_at is null or p->>'delivery'<>d.delivery::text then return '{"error":409}'; end if;
 update private.iq_photo_mail_delivery set ack_at=now(),sent_at=case when p->'accepted'='true' then now() end
   where delivery=d.delivery;
 if p->'accepted'='true' and d.kind<>'test' then
   update private.iq_photo_alert_outbox set sent_at=now() where kind=d.kind and ref=d.ref;
 end if;
 return 'true';
end $$;
revoke all on function public.iq_photo_mail(text,jsonb) from public,anon,authenticated;
grant execute on function public.iq_photo_mail(text,jsonb) to anon;

do $$ begin
 if not exists(select from cron.job where jobname='zadariq-photo-mail') then
   perform cron.schedule('zadariq-photo-mail','*/5 * * * *','select private.iq_photo_mail_tick()');
 end if;
end $$;
notify pgrst,'reload schema';
commit;
