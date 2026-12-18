-- psql only. Isolated local copy of photos.sql + photo-editor.sql with a mocked has_role.
\set ON_ERROR_STOP on
begin;
do $$ begin
  if current_database()<>'iq_inbox_test' or inet_server_addr() is not null
    or not current_setting('plpgsql.check_asserts')::boolean
    or to_regnamespace('cron') is not null or to_regnamespace('net') is not null
    or exists(select from private.iq_photo_pairs) or exists(select from private.iq_photographers)
    or exists(select from private.iq_photo_editor_key)
    or position('local.test_admin' in pg_get_functiondef('private.has_role(uuid,public.app_role)'::regprocedure))=0
  then raise exception 'Use a fresh isolated local iq_inbox_test database'; end if;
end $$;
create schema cron;
create table cron.job(jobname text primary key, schedule text, command text);
create function cron.schedule(text,text,text) returns bigint language sql as $$
  insert into cron.job values($1,$2,$3) returning 1::bigint
$$;
commit;
\ir ../lovable/photo-alerts.sql
\ir ../lovable/photo-alerts.sql
begin;
set local time zone 'Pacific/Honolulu';
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('local.mock_user',true),'')::uuid
$$;
do $$
declare
  p uuid; q uuid; doc jsonb; reason_code text;
  thursday timestamptz:=timestamptz '2030-03-28 19:30:00+00';
  october timestamptz:=timestamptz '2030-10-24 18:30:00+00';
begin
  assert (select count(*)=1 from cron.job where jobname='zadariq-photo-alerts'
    and schedule='*/5 * * * *' and command='select private.iq_photo_alert_sweep()');
  assert not has_function_privilege('anon','public.iq_photo_alerts()','execute');
  assert has_function_privilege('authenticated','public.iq_photo_alerts()','execute');
  assert not has_table_privilege('authenticated','private.iq_photo_alert_outbox','select,insert,update,delete');
  assert not has_table_privilege('anon','private.iq_photo_alert_outbox','select,insert,update,delete');
  assert (select relrowsecurity from pg_class where oid='private.iq_photo_alert_outbox'::regclass);
  assert not has_function_privilege('anon','private.iq_photo_alert_sweep()','execute');
  assert not has_function_privilege('authenticated','private.iq_photo_current_alerts(timestamptz)','execute');

  perform set_config('local.test_admin','yes',true);
  begin
    perform public.iq_photo_alerts(); assert false,'missing user accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('local.mock_user',gen_random_uuid()::text,true);
  perform set_config('local.test_admin','no',true);
  begin
    perform public.iq_photo_alerts(); assert false,'non-admin accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('local.test_admin','yes',true);
  doc:=public.iq_photo_alerts();
  assert doc-'alerts'='{"lastCheck":null}' and jsonb_typeof(doc->'alerts')='array';
  insert into private.iq_photographers(username,author,valid_until) values('PRIVATE','PRIVATE',now());
  insert into private.iq_photo_editor_key(key_hash,last_check) values(repeat('0',64),now());
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into p;
  assert exists(select from private.iq_photo_alert_outbox where kind='submitted' and ref=p::text
    and created_at=now() and sent_at is null);
  doc:=public.iq_photo_alerts();
  assert (doc->>'lastCheck')::timestamptz=now() and doc::text not like '%PRIVATE%' and position(p::text in doc::text)=0;
  assert doc->'alerts' @> jsonb_build_array(jsonb_build_object('kind','submitted','ref',left(p::text,8),'reason',null));
  foreach reason_code in array array['privacy','quality','credit','rights','links','other'] loop
    update private.iq_photo_pairs set editor_hold=reason_code where id=p;
    doc:=public.iq_photo_alerts();
    assert doc->'alerts' @> jsonb_build_array(jsonb_build_object('kind','hold','ref',left(p::text,8),'reason',reason_code));
    assert not exists(select from jsonb_array_elements(doc->'alerts') a where a->>'kind'='submitted');
  end loop;
  perform private.iq_photo_alert_sweep();
  perform private.iq_photo_alert_sweep();
  assert (select count(*)=2 from private.iq_photo_alert_outbox where ref=p::text);
  update private.iq_photo_pairs set status='withdrawn' where id=p;
  assert not exists(select from jsonb_array_elements(public.iq_photo_alerts()->'alerts') a where a->>'ref'=left(p::text,8));

  -- An omitted trigger event is recovered exactly once.
  alter table private.iq_photo_pairs disable trigger iq_photo_alert_trigger;
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into p;
  alter table private.iq_photo_pairs enable trigger iq_photo_alert_trigger;
  assert not exists(select from private.iq_photo_alert_outbox where ref=p::text);
  perform private.iq_photo_alert_sweep();
  perform private.iq_photo_alert_sweep();
  assert (select count(*)=1 from private.iq_photo_alert_outbox where ref=p::text);
  -- The next Monday is in a different UTC offset on both weekends.
  assert not exists(select from private.iq_photo_current_alerts(thursday-interval '1 second') where kind='monday');
  assert exists(select from private.iq_photo_current_alerts(thursday) where kind='monday' and ref='2030-04-01');
  insert into private.iq_photo_pairs(owner_name,title,story,status,published_at)
    values('PRIVATE','PRIVATE','PRIVATE','published',timestamptz '2030-03-31 22:00:00+00') returning id into q;
  assert not exists(select from private.iq_photo_current_alerts(thursday) where kind='monday');
  update private.iq_photo_pairs set status='withdrawn' where id=q;
  assert exists(select from private.iq_photo_current_alerts(thursday+interval '1 day') where kind='monday' and ref='2030-04-01');
  assert not exists(select from private.iq_photo_current_alerts(october-interval '1 second') where kind='monday');
  assert exists(select from private.iq_photo_current_alerts(october) where kind='monday' and ref='2030-10-28');
  assert exists(select from private.iq_photo_current_alerts(timestamptz '2030-10-27 22:59:59+00') where kind='monday');
  assert not exists(select from private.iq_photo_current_alerts(timestamptz '2030-10-27 23:00:00+00') where kind='monday');

  -- A held photo, a recovered HP, or an empty queue cannot raise a stale warning.
  update private.iq_photo_editor_key set last_check=october-interval '16 hours';
  assert not exists(select from private.iq_photo_current_alerts(october) where kind='offline');
  assert exists(select from private.iq_photo_current_alerts(october+interval '1 second') where kind='offline' and ref='2030-10-24');
  assert exists(select from private.iq_photo_current_alerts(october+interval '4 hours') where kind='offline' and ref='2030-10-25');
  update private.iq_photo_editor_key set last_check=now()-interval '17 hours';
  perform private.iq_photo_alert_sweep();
  perform private.iq_photo_alert_sweep();
  assert (select count(*)=1 from private.iq_photo_alert_outbox where kind='offline');
  assert public.iq_photo_alerts()->'alerts' @> '[{"kind":"offline"}]';
  update private.iq_photo_editor_key set last_check=now();
  assert not (public.iq_photo_alerts()->'alerts' @> '[{"kind":"offline"}]');
  update private.iq_photo_editor_key set last_check=null;
  update private.iq_photo_pairs set consent_at=now()-interval '17 hours' where id=p;
  assert public.iq_photo_alerts()->'alerts' @> '[{"kind":"offline"}]';
  update private.iq_photo_pairs set editor_hold='credit' where id=p;
  assert not (public.iq_photo_alerts()->'alerts' @> '[{"kind":"offline"}]');
  update private.iq_photo_pairs set status='published',published_at=now() where id=p;
  assert not exists(select from private.iq_photo_current_alerts() where kind in ('submitted','hold','offline'));
end $$;
rollback;
