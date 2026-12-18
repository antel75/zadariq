-- ZadarIQ, Lovable Cloud only. Enable after https://www.zadariq.city/api/sunday returns the verified JSON.
-- Regenerate with node scripts/sunday/lovable-sql.mjs --cron. No credentials or request parameters.
begin;
set local lock_timeout = '4s';
do $checks$
begin
  if to_regclass('cron.job') is null or to_regclass('net._http_response') is null
    or to_regclass('public.shop_sunday_schedule') is null
    or to_regclass('public.pending_places') is null then
    raise exception 'Missing pg_cron, pg_net, or ZadarIQ tables';
  end if;
end $checks$;

-- This private table keeps only request IDs and aggregate counts, never HTTP payloads.
create table if not exists private.ziq_sunday_runs_v1 (
  request_id bigint primary key,
  requested_at timestamptz not null default now(),
  finished_at timestamptz,
  outcome text not null default 'waiting',
  applied integer not null default 0
);
alter table private.ziq_sunday_runs_v1 enable row level security;
revoke all on private.ziq_sunday_runs_v1 from public, anon, authenticated;
create index if not exists ziq_sunday_runs_pending_v1
  on private.ziq_sunday_runs_v1(requested_at) where finished_at is null;

create or replace function private.ziq_sunday_request_v1()
returns void language plpgsql security invoker set search_path = '' as $request$
begin
  if not pg_try_advisory_xact_lock(67814, 31) then return; end if;
  if exists (select 1 from private.ziq_sunday_runs_v1
    where finished_at is null and requested_at >= now() - interval '20 minutes') then return; end if;
  insert into private.ziq_sunday_runs_v1(request_id)
  select net.http_get(
    url := 'https://www.zadariq.city/api/sunday',
    headers := '{"Accept":"application/json"}'::jsonb,
    timeout_milliseconds := 15000
  );
end $request$;
revoke all on function private.ziq_sunday_request_v1() from public, anon, authenticated;

-- pg_net starts the GET only when the previous transaction commits.
-- Never use a URL, business ID, or SQL statement supplied by a response.
create or replace function private.ziq_sunday_consume_v1()
returns void language plpgsql security invoker set search_path = '' as $consume$
declare
  job record;
  body jsonb;
  fetched timestamptz;
  today date := (now() at time zone 'Europe/Zagreb')::date;
  changed integer;
begin
  if not pg_try_advisory_xact_lock(67814, 32) then return; end if;
  for job in
    select r.request_id, r.requested_at, h.status_code, h.timed_out, h.error_msg,
      case when h.content_type ilike 'application/json%' and octet_length(h.content) between 2 and 131072
        then h.content end as payload
    from private.ziq_sunday_runs_v1 r
    left join net._http_response h on h.id=r.request_id and h.created>=r.requested_at
    where r.finished_at is null
    order by r.requested_at limit 12
    for update of r skip locked
  loop
    if job.status_code is null and job.error_msg is null and job.timed_out is not true
        and job.requested_at > now() - interval '20 minutes' then continue; end if;
    if job.status_code is distinct from 200 or job.timed_out is true or job.error_msg is not null or job.payload is null
        or job.requested_at < now() - interval '1 hour' then
      update private.ziq_sunday_runs_v1 set finished_at=now(),outcome='http_error'
      where request_id=job.request_id;
      continue;
    end if;
    begin
      body := job.payload::jsonb;
      if jsonb_typeof(body->'rows') is distinct from 'array' or jsonb_array_length(body->'rows') not between 1 and 400
        or jsonb_typeof(body->'sources') is distinct from 'object' or jsonb_typeof(body->'checked') is distinct from 'array'
        or jsonb_typeof(body->'blocked') is distinct from 'array'
        or coalesce(body->>'generatedAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$'
        then raise exception 'Unexpected Sunday response'; end if;
      fetched := (body->>'generatedAt')::timestamptz;
      if fetched not between now()-interval '75 minutes' and now()+interval '5 minutes'
        then raise exception 'Stale Sunday response'; end if;

      with allowed(k,b,src,url,n,a,aliases) as (values
        ('bipa-bleiburskih-zrtava-17','ap_f66d4965-5934-4f64-ae93-ce0e0a462b30','bipa','https://bipa.hr/poslovnice/','Bipa','Bleiburških žrtava 17, Zadar',array[]::text[]),
        ('bipa-siroka-ulica-3','ap_73d93880-5328-4e93-a112-4da660859c3f','bipa','https://bipa.hr/poslovnice/','Bipa','Široka ulica 3, Zadar',array[]::text[]),
        ('bipa-ulica-bana-josipa-jelacica-20','ap_1f502919-9ce5-4f75-8509-90850a2272cc','bipa','https://bipa.hr/poslovnice/','Bipa','Ulica bana Josipa Jelačića 20, Zadar',array[]::text[]),
        ('bipa-ulica-benka-benkovica-17','ap_8f03a308-6e43-40c4-aab2-9b0153de037e','bipa','https://bipa.hr/poslovnice/','Bipa','Ulica Benka Benkovića 17, Zadar',array[]::text[]),
        ('emmezeta','ap_a832abbc-5cf6-4b19-bd39-f2bfd8f5de33','emmezeta','https://www.emmezeta.hr/cms/page/view/page_id/8','Emmezeta — Termiti','Ulica 84. gardijske bojne HV Termiti 20, Zadar',array[]::text[]),
        ('hey-park','ap_87e11d8c-2009-4030-924e-1bdab211ab81','hey','https://heyparks.hr/lokacije/zadar/','Hey Park','Ul. Matije Gupca 59, Zadar',array['ap_da83c913-238b-4e4f-a5f7-78646429dd25']::text[]),
        ('kaufland-andrije-hebranga-2','ap_63404fe8-be93-458d-a040-ae35a987f268','kaufland1','https://www.kaufland.hr/usluge/poslovnica/zadar-2030.html','Kaufland','Andrije Hebranga 2, Zadar',array['ap_3c86c53a-b49d-481c-b7c2-f1b8ea211fd8']::text[]),
        ('kaufland-ulica-4-gardijske-brigade-69','ap_a332e56f-85bb-42af-a8dd-5857b1bc3f01','kaufland2','https://www.kaufland.hr/usluge/poslovnica/zadar-sinjoretovo-6130.html','Kaufland','Ulica 4. gardijske brigade 69, Zadar',array[]::text[]),
        ('lidl-benka-benkovica-17','ap_4d159725-5b26-4035-bb82-1d5f98d88395','lidl1','https://www.lidl.hr/s/hr-HR/trazilica-trgovina/zadar/benka-benkovica-17/','Lidl','Benka Benkovića 17, Zadar',array['ap_27bfabf7-b1e6-4bf5-8ed6-829482bb649c']::text[]),
        ('lidl-benkovacka-cesta-2','ap_68b7229a-9178-4553-a55f-6a17d1d2caea','lidl3','https://www.lidl.hr/s/hr-HR/trazilica-trgovina/zadar/benkovacka-cesta-2/','Lidl','Benkovačka cesta 2, Zadar',array['ap_ffffcc76-9568-478a-81a5-c870a4cfd5b7','ap_08535ca9-e50a-4f19-98b5-6aa8ea276df3']::text[]),
        ('lidl-put-murvice-18','ap_ba572331-ad31-4eb2-bfde-669f4346cea1','lidl2','https://www.lidl.hr/s/hr-HR/trazilica-trgovina/zadar/put-murvice-18/','Lidl Zadar (Put Murvice)','Put Murvice 18',array[]::text[]),
        ('ribola-put-petrica-51c','sh10','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Petrići','Put Petrića 51C, Zadar',array['ap_d2299b1b-c45d-4a3e-8736-7c08fac9779c']::text[]),
        ('ribola-put-simunova-2','ap_690a6b7c-7f11-4ff1-bfe6-c514061cb7f2','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Šimunova','Put Šimunova 2, Zadar',array['ap_5c6f9cb8-4798-4168-a076-e320b713571d','ap_101a4640-7e01-4f2a-89c1-7dca1f908a73']::text[]),
        ('ribola-ulica-andrije-hebranga-10a','sh42','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Hebranga','Ulica Andrije Hebranga 10a, Zadar',array['ap_a4c36c5d-39db-4ad0-888b-4b8698a034e0']::text[]),
        ('ribola-ulica-ivana-lucica-18','ap_9e401c56-b860-4f45-b2be-7c775beef5e2','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola','Ulica Ivana Lucića 18, Zadar',array['ap_8e30e999-2a45-4b6d-a762-36bf424a6cfd','ap_7e6b71f4-459e-47fe-8adb-f0a799de1888']::text[]),
        ('ribola-ulica-krste-odaka-5a','sh44','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Odaka','Ulica Krste Odaka 5a, Zadar',array['ap_18619f1e-8b98-4f56-9517-6fbc6e70050e','ap_1b994188-95f2-4b32-9be2-48a02b896cdc']::text[]),
        ('ribola-ulica-matije-gupca-22a','ap_8fc59852-a04c-4b7c-829e-ccc39a6b9018','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola','Ulica Matije Gupca 22A, Zadar',array[]::text[]),
        ('ribola-ulica-miroslava-krleze-1a','ap_914b2b5c-92c4-4305-b9b2-1779364978a0','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Krleže','Ulica Miroslava Krleže 1A, Zadar',array[]::text[]),
        ('ribola-ulica-zrinsko-frankopanska-18','sh48','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Frankopanska','Ulica Zrinsko Frankopanska 18, Zadar',array['ap_bcbb05f9-32a7-40a0-a5a3-03655d8763be']::text[]),
        ('ribola-vukovarska-ulica-6a','sh11','ribola','https://ribola.hr/radno-vrijeme-nedjeljom/','Ribola — Vukovarska','Vukovarska ulica 6a, Zadar',array['ap_29036dd3-2d51-4b9a-a27b-5f20fed50cf6']::text[]),
        ('spar-galleria','sh47','cgspar','https://citygalleria.hr/trgovine/spar/','SPAR — City Galleria','Polačišće ul. 4, Zadar',array['ap_f29a3b25-aab7-4567-9498-a7e681ac7e59','ap_d92593d8-eaea-40d1-9c42-b38ad021703c','ap_7df11bfc-d1fb-42bc-91a9-d062cf83a0d5']::text[]),
        ('studenac-ul-mihovila-pavlinovica-49','ap_87203d19-eda4-4ec5-8daf-0d0fc742abae','studenac','https://www.studenac.hr/trgovine/597/kusaj-domace','Studenac','Ul. Mihovila Pavlinovića 49, Zadar',array[]::text[]),
        ('supernova','ap_1e92defb-1b89-48fc-bddb-a014c0226114','supernova','https://www.supernova-zadar.hr/radno-vrijeme/','Supernova','Ul. Akcije Maslenica 1, Zadar',array[]::text[])
      ), incoming as (
        select v, count(*) over (partition by v->>'key',v->>'sunday') as copies
        from jsonb_array_elements(body->'rows') row_data(v)
      ), validated as (
        select b,src,url,aliases,
          case when v->>'sunday' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then (v->>'sunday')::date end as day,
          case when v->>'opens' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (v->>'opens')::time end as opens,
          case when v->>'closes' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (v->>'closes')::time end as closes
        from incoming join allowed on v->>'key'=k
        where copies=1 and v->>'evidence'='official' and v->>'fetchedAt'=body->>'generatedAt'
          and body->'checked' ? src and body->'sources'->src->>'url'=url
          and body->'sources'->src->'official'='true'::jsonb
          and jsonb_typeof(v->'sources')='array' and v->'sources'->>0=src
          and (src<>'bipa' or v->'sources' ?| array['radne','nedjelja','portal'])
          and not exists (select 1 from jsonb_array_elements(body->'blocked') h
                          where h->>'key'=k and h->>'sunday'=v->>'sunday')
          and (b ~ '^sh[0-9]+$' or exists (select 1 from public.pending_places p
               where p.id::text=substr(b,4) and p.status='approved' and p.category='shops'
                 and p.proposed_name=n and p.proposed_address=a))
      )
      insert into public.shop_sunday_schedule as s
        (business_id,sunday_date,open_time,close_time,source,source_url,fetched_at)
      select b,day,opens,closes,'ziq:official:'||src,url,fetched
      from validated
      where day between today and today+27 and extract(isodow from day)=7 and opens<closes
        and not exists (select 1 from public.shop_sunday_schedule e
                        where e.sunday_date=day and e.business_id=any(aliases))
      on conflict (business_id,sunday_date) do update
        set open_time=excluded.open_time,close_time=excluded.close_time,fetched_at=excluded.fetched_at
        where s.source=excluded.source and s.source_url=excluded.source_url
          and s.notes is null and s.fetched_at<excluded.fetched_at;
      get diagnostics changed = row_count;
      update private.ziq_sunday_runs_v1
        set finished_at=now(),applied=changed,outcome=case when changed=0 then 'unchanged' else 'ok' end
        where request_id=job.request_id;
    exception when others then
      update private.ziq_sunday_runs_v1 set finished_at=now(),outcome='rejected_'||sqlstate
        where request_id=job.request_id;
    end;
  end loop;
end $consume$;
revoke all on function private.ziq_sunday_consume_v1() from public, anon, authenticated;

-- Use the configured pg_cron timezone. Never replace or unschedule a pre-existing job.
do $jobs$
begin
  perform pg_advisory_xact_lock(67814, 33);
  if not exists (select 1 from cron.job where jobname='ziq-sunday-request-v1') then
    perform cron.schedule('ziq-sunday-request-v1','15 3,11,17 * * 0,3,5,6','select private.ziq_sunday_request_v1()');
  end if;
  if not exists (select 1 from cron.job where jobname='ziq-sunday-consume-v1') then
    perform cron.schedule('ziq-sunday-consume-v1','19,29 3,11,17 * * 0,3,5,6','select private.ziq_sunday_consume_v1()');
  end if;
end $jobs$;
commit;
