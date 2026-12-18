-- psql only, isolated local copy of iq_inbox_test after alerts.sql. No real network or sender.
\set ON_ERROR_STOP on
begin;
do $$ begin
  if current_database()<>'iq_mail_test' or inet_server_addr() is not null
    or not current_setting('plpgsql.check_asserts')::boolean
    or exists(select from pg_extension where extname in ('pg_cron','pg_net'))
    or to_regnamespace('net') is not null or to_regnamespace('vault') is not null
    or exists(select from private.iq_photo_pairs) or exists(select from private.iq_photographers)
    or exists(select from private.iq_photo_alert_outbox)
    or position('local.test_admin' in pg_get_functiondef('private.has_role(uuid,public.app_role)'::regprocedure))=0
  then raise exception 'Use a fresh isolated local iq_mail_test copy'; end if;
end $$;
create schema net;
create table net.mock_request(id bigint generated always as identity, ticket text unique);
-- Deliberately readable by clients. No authorization details, recipient, contact or event in the queue.
grant select on net.mock_request to anon,authenticated;
create function net.http_post(url text,body jsonb default '{}',params jsonb default '{}',headers jsonb default '{}',
  timeout_milliseconds integer default 5000) returns bigint language plpgsql as $$
declare req bigint;
begin
  assert url='https://www.zadariq.city/api/photo-mail';
  assert headers='{"Content-Type":"application/json"}' and params='{}';
  assert body-'ticket'='{}' and body->>'ticket' ~ '^[0-9a-f]{64}$';
  if current_setting('local.mock_offline',true)='yes' then raise exception 'Test enqueue failure'; end if;
  insert into net.mock_request(ticket) values(body->>'ticket') returning id into req;
  return req;
end $$;
commit;
\ir ../lovable/photo-mail.sql
\ir ../lovable/photo-mail.sql
begin;
set local time zone 'Pacific/Honolulu';
do $$
declare
  secret text:=encode(extensions.gen_random_bytes(32),'hex');
  hash text:=encode(extensions.digest(convert_to(secret,'UTF8'),'sha256'),'hex');
  old_photo uuid; p uuid; q uuid; work jsonb; msg jsonb; receipt jsonb;
  last_ticket text; old_ticket text; ref_id text; fresh uuid;
  request_count int;
begin
  assert (select count(*)=1 from cron.job where jobname='zadariq-photo-mail' and schedule='*/5 * * * *'
    and command='select private.iq_photo_mail_tick()');
  assert (select count(*)=1 from cron.job where jobname='zadariq-photo-alerts');
  assert has_function_privilege('anon','public.iq_photo_mail(text,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.iq_photo_mail(text,jsonb)','execute');
  assert not has_function_privilege('anon','private.iq_photo_mail_test()','execute');
  assert not has_function_privilege('authenticated','private.iq_photo_mail_tick()','execute');
  assert not has_function_privilege('anon','private.iq_photo_mail_enqueue(text,text)','execute');
  assert (select count(*)=2 from pg_class where oid in ('private.iq_photo_mail_config'::regclass,
     'private.iq_photo_mail_delivery'::regclass) and relrowsecurity and not has_table_privilege('anon',oid,'select,update')
     and not has_table_privilege('authenticated',oid,'select,update'));
  assert not private.iq_photo_mail_test();
  insert into private.iq_photographers(username,author,valid_until) values('PRIVATE','PRIVATE',now());
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into old_photo;
  insert into private.iq_photo_alert_outbox(kind,ref)
    values('monday',to_char(date_trunc('week',now() at time zone 'Europe/Zagreb')::date+7,'YYYY-MM-DD'));
  update private.iq_photo_alert_outbox set created_at=now()-interval '2 hours';
  assert not exists(select from net.mock_request);
  insert into private.iq_photo_mail_config(key_hash,activated_at) values(hash,now()-interval '3 hours');
  perform private.iq_photo_mail_tick();
  assert not exists(select from net.mock_request);
  assert private.iq_photo_mail_test();
  assert not private.iq_photo_mail_test();
  select ticket into strict last_ticket from net.mock_request;
  assert last_ticket<>secret and last_ticket<>hash;
  work:=jsonb_build_object('token',secret,'ticket',last_ticket);
  assert public.iq_photo_mail('claim',work-'token')='{"error":401}';
  assert public.iq_photo_mail('claim',work||jsonb_build_object('token',hash))='{"error":401}';
  assert public.iq_photo_mail('claim',work||'{"recipient":"test"}')='{"error":400}';
  assert public.iq_photo_mail('claim',work-'ticket')='{"error":400}';
  assert public.iq_photo_mail('claim',work||jsonb_build_object('ticket',secret))='{"error":404}';
  assert public.iq_photo_mail('claim',work||jsonb_build_object('ticket',repeat('A',64)))='{"error":400}';
  assert public.iq_photo_mail('ack',work||jsonb_build_object('delivery',gen_random_uuid(),'accepted',true))='{"error":409}';
  msg:=public.iq_photo_mail('claim',work);
  assert msg-'delivery'='{"kind":"test","ref":"test","reason":null}' and (msg->>'delivery')::uuid is not null;
  assert public.iq_photo_mail('claim',work)='{"error":409}';
  receipt:=work||jsonb_build_object('delivery',msg->>'delivery','accepted',true);
  assert public.iq_photo_mail('ack',receipt||'{"accepted":"true"}')='{"error":400}';
  assert public.iq_photo_mail('ack',receipt||'{"delivery":"other"}')='{"error":409}';
  assert public.iq_photo_mail('ack',receipt)='true';
  assert public.iq_photo_mail('ack',receipt)='{"error":409}';
  assert not private.iq_photo_mail_test();
  assert (select sent_at is not null from private.iq_photo_mail_delivery where kind='test');

  update private.iq_photo_mail_config set enabled=true;
  assert (select activated_at=now() from private.iq_photo_mail_config);
  assert not private.iq_photo_mail_test();
  perform private.iq_photo_mail_tick();
  assert (select count(*)=1 from net.mock_request);
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into p;
  assert (select count(*)=2 from net.mock_request);
  select ticket into last_ticket from net.mock_request order by id desc limit 1;
  work:=jsonb_build_object('token',secret,'ticket',last_ticket);
  msg:=public.iq_photo_mail('claim',work);
  assert msg-'delivery'=jsonb_build_object('kind','submitted','ref',left(p::text,8),'reason',null);
  fresh:=(msg->>'delivery')::uuid;
  assert public.iq_photo_mail('ack',work||jsonb_build_object('delivery',fresh,'accepted',false))='true';
  perform private.iq_photo_mail_tick();
  assert (select count(*)=2 from net.mock_request);
  update private.iq_photo_mail_delivery set last_try=now()-interval '11 minutes' where delivery=fresh;
  perform private.iq_photo_mail_tick();
  assert (select count(*)=3 from net.mock_request);
  assert public.iq_photo_mail('claim',work)='{"error":404}';
  select ticket into last_ticket from net.mock_request order by id desc limit 1;
  work:=jsonb_build_object('token',secret,'ticket',last_ticket);
  assert public.iq_photo_mail('claim',work)=msg;
  assert public.iq_photo_mail('ack',work||jsonb_build_object('delivery',fresh,'accepted',true))='true';
  assert (select sent_at is not null from private.iq_photo_alert_outbox where ref=p::text);
  update private.iq_photo_mail_delivery set last_try=now()-interval '40 minutes' where delivery=fresh;
  perform private.iq_photo_mail_tick();
  assert (select count(*)=3 from net.mock_request);

  -- Revalidate at claim, even when the trigger has already scheduled a POST.
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into q;
  select ticket into old_ticket from net.mock_request order by id desc limit 1;
  update private.iq_photo_pairs set editor_hold='credit' where id=q;
  select ticket into last_ticket from net.mock_request order by id desc limit 1;
  assert last_ticket<>old_ticket;
  assert public.iq_photo_mail('claim',work||jsonb_build_object('ticket',old_ticket))='{"error":404}';
  msg:=public.iq_photo_mail('claim',work||jsonb_build_object('ticket',last_ticket));
  assert msg-'delivery'=jsonb_build_object('kind','hold','ref',left(q::text,8),'reason','credit');
  update private.iq_photo_pairs set status='withdrawn' where id=q;
  update private.iq_photo_mail_delivery set last_try=now()-interval '11 minutes' where ref=q::text;
  perform private.iq_photo_mail_tick();
  assert (select count(*)=5 from net.mock_request);

  -- A failed enqueue cannot block a submission and the retry budget remains bounded.
  perform set_config('local.mock_offline','yes',true);
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into p;
  perform set_config('local.mock_offline','no',true);
  assert (select attempts=1 from private.iq_photo_mail_delivery where ref=p::text);
  update private.iq_photo_mail_delivery set last_try=now()-interval '15 minutes' where ref=p::text;
  perform private.iq_photo_mail_tick();
  select ticket into last_ticket from net.mock_request order by id desc limit 1;
  update private.iq_photo_mail_delivery set last_try=now()-interval '4 minutes' where ref=p::text;
  assert public.iq_photo_mail('claim',work||jsonb_build_object('ticket',last_ticket))='{"error":404}';
  update private.iq_photo_mail_delivery set last_try=now()-interval '31 minutes' where ref=p::text;
  perform private.iq_photo_mail_tick();
  update private.iq_photo_mail_delivery set last_try=now()-interval '31 minutes' where ref=p::text;
  perform private.iq_photo_mail_tick();
  assert (select attempts=3 from private.iq_photo_mail_delivery where ref=p::text);
  assert (select count(*)=7 from net.mock_request);
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into q;
  update private.iq_photo_mail_delivery set last_try=now()-interval '1 hour',first_try=now()-interval '24 hours' where ref=q::text;
  perform private.iq_photo_mail_tick();
  assert (select attempts=1 from private.iq_photo_mail_delivery where ref=q::text);

  -- A disabled dispatcher issues no valid claims or additional requests.
  insert into private.iq_photo_pairs(owner_name,title,story) values('PRIVATE','PRIVATE','PRIVATE') returning id into q;
  select ticket into last_ticket from net.mock_request order by id desc limit 1;
  update private.iq_photo_mail_config set enabled=false;
  assert public.iq_photo_mail('claim',work||jsonb_build_object('ticket',last_ticket))='{"error":404}';
  select count(*) into request_count from net.mock_request;
  perform private.iq_photo_mail_tick();
  assert (select count(*)=request_count from net.mock_request);
end $$;
rollback;
