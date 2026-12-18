begin;
-- Install after photos.sql in Lovable Cloud. No access until a digest is provisioned privately.
do $$ begin
  if to_regprocedure('private.iq_frame_ok(bytea,integer,integer)') is null
    or not exists(select from pg_proc where oid='public.iq_photos(text,jsonb)'::regprocedure
      and position('personal-v3' in prosrc)>0 and position('74038832' in prosrc)>0)
    or exists(select from pg_class where oid in ('private.iq_photographers'::regclass,'private.iq_photo_pairs'::regclass)
      and (not relrowsecurity or has_table_privilege('anon',oid,'SELECT') or has_table_privilege('authenticated',oid,'SELECT')))
    then raise exception 'check photo project and permissions'; end if;
end $$;
create table if not exists private.iq_photo_editor_key(
  singleton boolean primary key default true check(singleton),
  key_hash text not null check(key_hash collate "C" ~ '^[0-9a-f]{64}$'),
  last_check timestamptz
);
alter table private.iq_photo_editor_key enable row level security;
revoke all on private.iq_photo_editor_key from public,anon,authenticated;
alter table private.iq_photo_pairs add column if not exists editor_hold text
  check(editor_hold in ('privacy','credit','quality','rights','links','other'));

create or replace function public.iq_photo_editor(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  pid uuid; owner_id text; entries jsonb; item jsonb; proposed text;
  m bytea; d bytea; frame bytea; release_at timestamptz;
  slot timestamp:=date_trunc('week',now() at time zone 'Europe/Zagreb');
  monday timestamp:=slot+interval '7 days';
  padding constant text:=U&' \00a0\00ad\061c\1680\180e\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200a\200b\200c\200d\200e\200f\202a\202b\202c\202d\202e\202f\205f\2060\2066\2067\2068\2069\3000\feff';
begin
  if jsonb_typeof(p->'token') is distinct from 'string' or (p->>'token') collate "C" !~ '^[0-9a-fA-F]{64}$'
    then return '{"error":401}'; end if;
  -- Keep rotation and the check-in timestamp consistent with this request.
  perform 1 from private.iq_photo_editor_key where singleton and
    key_hash=encode(extensions.digest(convert_to(p->>'token','UTF8'),'sha256'),'hex') for no key update;
  if not found then return '{"error":401}'; end if;

  if op='queue' then
    if p-'token'<>'{}'::jsonb then return '{"error":400}'; end if;
  elsif op in ('preview','hold','approve') then
    if jsonb_typeof(p->'id') is distinct from 'string' or (p->>'id') collate "C" !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      or jsonb_typeof(p->'revision') is distinct from 'string' or (p->>'revision') collate "C" !~ '^[0-9a-f]{64}$'
      or p-'token'-'id'-'revision'-(case op when 'preview' then 'format' when 'hold' then 'reason' else 'title' end)<>'{}'::jsonb
      or (op='preview' and coalesce(p->>'format','') not in ('mobile','desktop'))
      or (op='hold' and coalesce(p->>'reason','') not in ('privacy','credit','quality','rights','links','other'))
      then return '{"error":400}'; end if;
    pid:=(p->>'id')::uuid;
    -- Same weekly lock as manual approval. Match photographer then photo lock order for withdrawal.
    if op='approve' then perform pg_advisory_xact_lock(74038832); end if;
    select u.username into owner_id from private.iq_photographers u
      join private.iq_photo_pairs s on s.owner_name=u.username
      where s.id=pid and s.status='pending' and s.editor_hold is null for share of u;
    if not found then return '{"error":404}'; end if;
    select s.mobile,s.desktop into m,d from private.iq_photo_pairs s
      where s.id=pid and s.owner_name=owner_id and s.status='pending' and s.editor_hold is null for update;
    if not found then return '{"error":404}'; end if;
  else return '{"error":400}';
  end if;

  -- One allowlist and one canonical revision for queue and all decisions. Never serialize account data.
  with pending as (
    select s.id,s.consent_at,s.mobile,s.desktop,
      jsonb_build_object('id',s.id,'author',u.author,'title',s.title,'story',s.story,
        'portfolio',s.portfolio,'printOffer',s.print_offer,'consentVersion',s.consent_version,
        'hasMobile',s.mobile is not null,'hasDesktop',s.desktop is not null) as card
    from private.iq_photo_pairs s join private.iq_photographers u on u.username=s.owner_name
    where s.status='pending' and s.editor_hold is null and (pid is null or s.id=pid)
  )
  select coalesce(jsonb_agg(card||jsonb_build_object('revision',
    encode(extensions.digest(convert_to(jsonb_build_array(card,extract(epoch from consent_at),
      encode(extensions.digest(mobile,'sha256'),'hex'),encode(extensions.digest(desktop,'sha256'),'hex')
    )::text,'UTF8'),'sha256'),'hex')) order by consent_at,id),'[]'::jsonb) into entries from pending;

  if op='queue' then
    update private.iq_photo_editor_key set last_check=clock_timestamp() where singleton;
    return jsonb_build_object('pending',entries,
      'held',(select count(*) from private.iq_photo_pairs where status='pending' and editor_hold is not null),
      'nextMonday',to_char(monday,'YYYY-MM-DD'),
      'nextReady',exists(select from private.iq_photo_pairs where status='published'
        and date_trunc('week',published_at at time zone 'Europe/Zagreb')=monday));
  end if;
  item:=entries->0;
  if item->>'revision' is distinct from p->>'revision' then return '{"error":409}'; end if;
  if op='hold' then
    update private.iq_photo_pairs set editor_hold=p->>'reason' where id=pid;
    return jsonb_build_object('id',pid,'held',true);
  end if;
  if item->>'consentVersion' is distinct from 'personal-v3' or (m is null and d is null)
    or (m is not null and not private.iq_frame_ok(m,1440,3200))
    or (d is not null and not private.iq_frame_ok(d,3840,2160))
    then return '{"error":422}'; end if;
  if op='preview' then
    frame:=case p->>'format' when 'mobile' then m else d end;
    if frame is null then return '{"error":404}'; end if;
    return to_jsonb(replace(encode(frame,'base64'),chr(10),''));
  end if;

  proposed:=item->>'title';
  if proposed='' then
    if jsonb_typeof(p->'title') is distinct from 'string' or length(p->>'title')>70 then return '{"error":422}'; end if;
    proposed:=btrim(p->>'title',padding);
  elsif p ? 'title' then return '{"error":409}';
  end if;
  if length(btrim(proposed,padding)) not between 1 and 70 or proposed ~ '[[:cntrl:]]'
    or proposed ~ U&'[\0080-\009f\2028\2029]' then return '{"error":422}'; end if;
  -- The opening week belongs to the two static ZadarIQ photographs.
  if slot=timestamp '2026-12-14 00:00' then slot:=monday; end if;
  while exists(select from private.iq_photo_pairs where status='published'
      and date_trunc('week',published_at at time zone 'Europe/Zagreb')=slot) loop
    slot:=slot+interval '7 days';
  end loop;
  update private.iq_photo_pairs set title=proposed,status='published',
    published_at=greatest(now(),slot at time zone 'Europe/Zagreb')
    where id=pid and status='pending' and editor_hold is null returning published_at into release_at;
  if not found then return '{"error":409}'; end if;
  return jsonb_build_object('id',pid,'publishedAt',release_at,'title',proposed);
end $$;
revoke all on function public.iq_photo_editor(text,jsonb) from public,anon,authenticated;
grant execute on function public.iq_photo_editor(text,jsonb) to anon;
notify pgrst,'reload schema';
commit;
