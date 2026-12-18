-- Isolated local PostgreSQL only. No real key, private media or external services.
begin;
do $$
declare
  auth jsonb:=jsonb_build_object('token',encode(extensions.gen_random_bytes(32),'hex'));
  other_auth jsonb:=jsonb_build_object('token',encode(extensions.gen_random_bytes(32),'hex'));
  m bytea:=decode('ffd8ffc0000b080c8005a001011100ffda0008010100003f0000000000ffd9','hex');
  d bytea:=decode('ffd8ffc0000b0808700f0001011100ffda0008010100003f0000000000ffd9','hex');
  first_id uuid; second_id uuid; held_id uuid; draft_id uuid;
  first_req jsonb; second_req jsonb; held_req jsonb; draft_req jsonb;
  q jsonb; card jsonb; r jsonb; arg jsonb; bad text;
  week timestamp:=date_trunc('week',now() at time zone 'Europe/Zagreb');
  first_slot timestamp:=week;
  expected timestamptz;
begin
  if not current_setting('plpgsql.check_asserts')::boolean or
    exists(select from private.iq_photo_editor_key) or exists(select from private.iq_photographers)
    or coalesce(current_setting('local.test_admin',true),'')<>'' then raise exception 'use an empty local test DB'; end if;
  assert has_function_privilege('anon','public.iq_photo_editor(text,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.iq_photo_editor(text,jsonb)','execute');
  assert not has_table_privilege('anon','private.iq_photo_editor_key','select,insert,update,delete');
  assert not has_table_privilege('authenticated','private.iq_photo_editor_key','select,insert,update,delete');
  assert (select relrowsecurity from pg_class where oid='private.iq_photo_editor_key'::regclass);
  assert public.iq_photo_editor('queue',auth)='{"error":401}'::jsonb;
  insert into private.iq_photo_editor_key(key_hash) values(encode(extensions.digest(convert_to(auth->>'token','UTF8'),'sha256'),'hex'));
  assert public.iq_photo_editor('queue',other_auth)='{"error":401}'::jsonb;
  assert public.iq_photo_editor('queue',jsonb_build_object('token',(select key_hash from private.iq_photo_editor_key)))='{"error":401}'::jsonb;
  assert public.iq_photo_editor('queue',null)='{"error":401}'::jsonb;
  assert public.iq_photo_editor('queue',auth||'{"id":"other"}')='{"error":400}'::jsonb;
  foreach bad in array array['withdraw','moderate','feature','login','reject','submit','studio','image','printProfile','review'] loop
    assert public.iq_photo_editor(bad,auth)='{"error":400}'::jsonb;
  end loop;
  assert (select last_check is null from private.iq_photo_editor_key);
  q:=public.iq_photo_editor('queue',auth);
  assert q=jsonb_build_object('pending','[]'::jsonb,'held',0,'nextMonday',to_char(week+interval '7 days','YYYY-MM-DD'),'nextReady',false);
  assert (select last_check is not null from private.iq_photo_editor_key);

  insert into private.iq_photographers(username,author,valid_until,print_profile)
    values ('private-test-id','Test Autor',now(),'{"email":"private@example.org","whatsapp":"","webshop":""}');
  insert into private.iq_photo_pairs(owner_name,title,story,portfolio,print_offer,mobile,desktop,consent_version)
    values ('private-test-id','Luka','Priča','https://example.org/','{"channel":"email","contact":"shop@example.org"}',m,d,'personal-v3')
    returning id into first_id;
  insert into private.iq_photo_pairs(owner_name,title,story,mobile,consent_version)
    values ('private-test-id','','',m,'personal-v3') returning id into second_id;
  insert into private.iq_photo_pairs(owner_name,title,story,desktop,consent_version)
    values ('private-test-id','Riva','',d,'personal-v3') returning id into held_id;
  insert into private.iq_photo_pairs(owner_name,title,story,mobile,consent_version)
    values ('private-test-id','Staro','',m,'personal-v2') returning id into draft_id;
  q:=public.iq_photo_editor('queue',auth);
  assert jsonb_array_length(q->'pending')=4;
  assert position('private-test-id' in q::text)=0 and position('private@example.org' in q::text)=0;
  for card in select * from jsonb_array_elements(q->'pending') loop
    assert card->>'revision' ~ '^[0-9a-f]{64}$';
    arg:=auth||jsonb_build_object('id',card->'id','revision',card->'revision');
    if card->>'id'=first_id::text then
      first_req:=arg;
      assert card-'revision'=jsonb_build_object('id',first_id,'author','Test Autor','title','Luka','story','Priča',
        'portfolio','https://example.org/','printOffer','{"channel":"email","contact":"shop@example.org"}'::jsonb,
        'consentVersion','personal-v3','hasMobile',true,'hasDesktop',true);
    elsif card->>'id'=second_id::text then second_req:=arg;
    elsif card->>'id'=held_id::text then held_req:=arg;
    else draft_req:=arg;
    end if;
  end loop;
  assert public.iq_photo_editor('approve',auth)='{"error":400}'::jsonb;
  assert public.iq_photo_editor('approve',first_req||other_auth)='{"error":401}'::jsonb;
  assert public.iq_photo_editor('approve',first_req||'{"publishedAt":"2028-01-03"}')='{"error":400}'::jsonb;
  assert public.iq_photo_editor('approve',first_req||'{"title":"Zamjena"}')='{"error":409}'::jsonb;
  assert public.iq_photo_editor('preview',first_req||'{"format":"other"}')='{"error":400}'::jsonb;
  assert public.iq_photo_editor('preview',first_req||'{"format":"mobile"}')=to_jsonb(encode(m,'base64'));
  assert public.iq_photo_editor('preview',first_req||'{"format":"desktop"}')=to_jsonb(encode(d,'base64'));
  assert public.iq_photo_editor('preview',second_req||'{"format":"desktop"}')='{"error":404}'::jsonb;
  assert public.iq_photo_editor('approve',draft_req)='{"error":422}'::jsonb;
  assert public.iq_photo_editor('approve',second_req)='{"error":422}'::jsonb;
  foreach bad in array array['',' ',U&'\200b',E'A\nB',repeat('x',71)] loop
    assert public.iq_photo_editor('approve',second_req||jsonb_build_object('title',bad))='{"error":422}'::jsonb;
  end loop;

  -- None of the three operations may continue after a change to the work or its attribution.
  update private.iq_photographers set author='Drugi potpis' where username='private-test-id';
  assert public.iq_photo_editor('approve',first_req)='{"error":409}'::jsonb;
  update private.iq_photographers set author='Test Autor' where username='private-test-id';
  update private.iq_photo_pairs set story='Izmjena' where id=first_id;
  assert public.iq_photo_editor('preview',first_req||'{"format":"mobile"}')='{"error":409}'::jsonb;
  update private.iq_photo_pairs set story='Priča',print_offer=null where id=first_id;
  assert public.iq_photo_editor('approve',first_req)='{"error":409}'::jsonb;
  update private.iq_photo_pairs set print_offer='{"channel":"email","contact":"shop@example.org"}',desktop=m where id=first_id;
  assert public.iq_photo_editor('hold',first_req||'{"reason":"links"}')='{"error":409}'::jsonb;
  select auth||jsonb_build_object('id',first_id,'revision',e->'revision') into arg
    from jsonb_array_elements(public.iq_photo_editor('queue',auth)->'pending') e where e->>'id'=first_id::text;
  assert public.iq_photo_editor('approve',arg)='{"error":422}'::jsonb;
  update private.iq_photo_pairs set desktop=d where id=first_id;
  assert public.iq_photo_editor('hold',held_req||'{"reason":"reject"}')='{"error":400}'::jsonb;
  assert public.iq_photo_editor('hold',held_req||'{"reason":"privacy"}')=jsonb_build_object('id',held_id,'held',true);
  assert public.iq_photo_editor('approve',held_req)='{"error":404}'::jsonb;
  assert public.iq_photo_editor('preview',held_req||'{"format":"desktop"}')='{"error":404}'::jsonb;
  assert (select status='pending' and editor_hold='privacy' and desktop=d from private.iq_photo_pairs where id=held_id);
  q:=public.iq_photo_editor('queue',auth);
  assert jsonb_array_length(q->'pending')=3 and q->>'held'='1';
  assert position(held_id::text in q::text)=0;

  if week=timestamp '2026-12-14 00:00' then first_slot:=week+interval '7 days'; end if;
  expected:=greatest(now(),first_slot at time zone 'Europe/Zagreb');
  r:=public.iq_photo_editor('approve',first_req);
  assert r=jsonb_build_object('id',first_id,'title','Luka','publishedAt',expected);
  assert public.iq_photo_editor('approve',first_req)='{"error":404}'::jsonb;
  r:=public.iq_photo_editor('approve',second_req||'{"title":" Jutro "}');
  expected:=(first_slot+interval '7 days') at time zone 'Europe/Zagreb';
  assert r=jsonb_build_object('id',second_id,'title','Jutro','publishedAt',expected);
  q:=public.iq_photo_editor('queue',auth);
  assert q->>'nextReady'='true' and jsonb_array_length(q->'pending')=1 and q->>'held'='1';
  assert public.iq_photos('image',second_req||'{"format":"mobile"}')='{"error":404}'::jsonb;
  -- A held work stays in the manual queue and takes the next available slot.
  perform set_config('local.test_admin','yes',true);
  assert public.iq_photos('review','{}') @> jsonb_build_array(jsonb_build_object('id',held_id,'editorHold','privacy'));
  assert position('editorHold' in public.iq_photos('gallery','{}')::text)=0;
  assert public.iq_photos('moderate',jsonb_build_object('id',held_id,'status','published'))='true'::jsonb;
  assert position('editorHold' in public.iq_photos('review','{}')::text)=0;
  assert (select published_at at time zone 'Europe/Zagreb'=first_slot+interval '14 days' from private.iq_photo_pairs where id=held_id);
  assert public.iq_photo_editor('queue',auth)->>'held'='0';
  update private.iq_photo_pairs set status='withdrawn',mobile=null where id=draft_id;
  assert public.iq_photo_editor('approve',draft_req)='{"error":404}'::jsonb;
  assert public.iq_photo_editor('queue',auth)->'pending'='[]'::jsonb;
end $$;
rollback;
