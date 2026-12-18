-- Install after photo-editor.sql. Outbox records are internal, never a public feed.
begin;
set local lock_timeout='4s';
do $$ begin
  if to_regclass('cron.job') is null or to_regprocedure('public.iq_photo_editor(text,jsonb)') is null
    or to_regclass('private.iq_photo_editor_key') is null then
    raise exception 'Check pg_cron and photo-editor.sql';
  end if;
end $$;

create table if not exists private.iq_photo_alert_outbox(
  kind text check(kind in ('submitted','hold','monday','offline')),
  ref text, created_at timestamptz not null default now(), sent_at timestamptz,
  primary key(kind,ref)
);
alter table private.iq_photo_alert_outbox enable row level security;
revoke all on private.iq_photo_alert_outbox from public,anon,authenticated;

-- Future dispatchers must join the outbox to current events by (kind,ref) before delivery.
create or replace function private.iq_photo_current_alerts(tick timestamptz default now())
returns table(kind text,ref text,reason text) language sql stable security invoker set search_path='' as $$
  with local_clock as (select tick at time zone 'Europe/Zagreb' as t),
  dates as (select t,date_trunc('week',t)::date+7 as monday from local_clock),
  pending as (
    select id,editor_hold,consent_at from private.iq_photo_pairs where status='pending'
  )
  select case when editor_hold is null then 'submitted' else 'hold' end,id::text,editor_hold
    from pending
  union all
  select 'monday',to_char(monday,'YYYY-MM-DD'),null from dates
    where t>=monday-interval '3 days 3 hours 30 minutes'
      and not exists(select from private.iq_photo_pairs where status='published'
        and date_trunc('week',published_at at time zone 'Europe/Zagreb')::date=monday)
  union all
  select 'offline',to_char(t,'YYYY-MM-DD'),null from dates
    where exists(select from pending where editor_hold is null)
      and coalesce((select last_check from private.iq_photo_editor_key where singleton),
        (select min(consent_at) from pending where editor_hold is null))<tick-interval '16 hours'
$$;
revoke all on function private.iq_photo_current_alerts(timestamptz) from public,anon,authenticated;

create or replace function private.iq_photo_alert_trigger()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.status='pending' and (tg_op='INSERT' or old.editor_hold is distinct from new.editor_hold) then
    insert into private.iq_photo_alert_outbox(kind,ref)
      values(case when new.editor_hold is null then 'submitted' else 'hold' end,new.id::text)
      on conflict do nothing;
  end if;
  return new;
exception when others then
  -- A failed enqueue must not block submission. The next sweep repairs missing events.
  return new;
end $$;
revoke all on function private.iq_photo_alert_trigger() from public,anon,authenticated;
create or replace trigger iq_photo_alert_trigger after insert or update of editor_hold on private.iq_photo_pairs
  for each row execute function private.iq_photo_alert_trigger();

create or replace function private.iq_photo_alert_sweep()
returns void language sql security invoker set search_path='' as $$
  insert into private.iq_photo_alert_outbox(kind,ref)
  select kind,ref from private.iq_photo_current_alerts() on conflict do nothing
$$;
revoke all on function private.iq_photo_alert_sweep() from public,anon,authenticated;

create or replace function public.iq_photo_alerts()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not coalesce(private.has_role(auth.uid(),'admin'::public.app_role),false) then
    raise insufficient_privilege;
  end if;
  return jsonb_build_object(
    'lastCheck',(select last_check from private.iq_photo_editor_key where singleton),
    'alerts',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'reason',reason,
      'ref',case when kind in ('hold','submitted') then left(ref,8) else ref end) order by kind,ref)
      from private.iq_photo_current_alerts()),'[]'::jsonb));
end $$;
revoke all on function public.iq_photo_alerts() from public,anon,authenticated;
grant execute on function public.iq_photo_alerts() to authenticated;

-- Every five minutes regardless of the scheduler's timezone.
do $$ begin
  if not exists(select from cron.job where jobname='zadariq-photo-alerts') then
    perform cron.schedule('zadariq-photo-alerts','*/5 * * * *','select private.iq_photo_alert_sweep()');
  end if;
end $$;
notify pgrst,'reload schema';
commit;
