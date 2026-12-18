-- Apply only via the SQL editor of Zadar Local Guide, Lovable Cloud.
-- Additive, dedicated editorial queue. Anonymous clients can only submit via RPC.
begin;
create table if not exists public.guide_tips (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('izlet','marenda','radar','otkrice','dogadaj','mjesto')),
  subject text not null check (length(subject) between 2 and 140),
  message text not null check (length(message) between 3 and 900),
  source_url text check (source_url is null or (length(source_url) <= 500 and source_url ~ '^https://[^[:space:]]+$')),
  ticket uuid not null unique,
  state text not null default 'novo' check (state in ('novo','pregledano','arhiva')),
  created_at timestamptz not null default now()
);
create index if not exists guide_tips_queue on public.guide_tips (state,created_at desc);
create index if not exists guide_tips_recent on public.guide_tips (created_at desc);
alter table public.guide_tips enable row level security;
revoke all on public.guide_tips from public, anon, authenticated;
grant select (id,topic,subject,message,source_url,state,created_at), update(state) on public.guide_tips to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='guide_tips' and policyname='guide_editors') then
    create policy guide_editors on public.guide_tips for all to authenticated
      using ((select private.has_role(auth.uid(),'admin'::public.app_role)))
      with check ((select private.has_role(auth.uid(),'admin'::public.app_role)));
  end if;
end $$;
create or replace function public.send_guide_tip(p_ticket uuid,p_topic text,p_subject text,p_message text,p_url text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_ticket is null or length(p_subject)>140 or length(p_message)>900 or length(p_url)>500 then
    raise exception 'invalid tip';
  end if;
  perform pg_advisory_xact_lock(67814,8);
  if exists (select 1 from public.guide_tips where ticket=p_ticket) then return true; end if;
  if (select count(*) from public.guide_tips where created_at > now()-interval '1 minute')>=30 or
      exists (select 1 from public.guide_tips where created_at>now()-interval '1 hour' and
        topic=p_topic and subject=btrim(p_subject) and message=btrim(p_message)) then
    return false;
  end if;
  insert into public.guide_tips(ticket,topic,subject,message,source_url)
    values(p_ticket,p_topic,btrim(p_subject),btrim(p_message),nullif(btrim(p_url),''));
  return true;
end $$;
revoke all on function public.send_guide_tip(uuid,text,text,text,text) from public;
grant execute on function public.send_guide_tip(uuid,text,text,text,text) to anon,authenticated;
commit;
