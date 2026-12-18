-- Only for an isolated PostgreSQL test DB with a mock admin via local.test_admin.
-- Run after scripts/lovable/photos.sql. No external accounts or private credentials.
begin;
do $$
declare
  sample text:='local-weekly-test';
  s jsonb;
  ids uuid[];
  m text:=encode(decode('ffd8ffc0000b080c8005a001011100ffda0008010100003f0000000000ffd9','hex'),'base64');
  d text:=encode(decode('ffd8ffc0000b0808700f0001011100ffda0008010100003f0000000000ffd9','hex'),'base64');
  first jsonb; second jsonb;
  print_link text:='https://shop.example.com/print/42?size=30%20cm#paper';
  empty_profile jsonb:='{"whatsapp":"","email":"","webshop":""}';
  profile jsonb:='{"whatsapp":"+12025550123","email":"studio+print@example.org","webshop":"https://shop.example.org/all"}';
  session_arg jsonb; contact_arg jsonb; candidate jsonb; row_id uuid;
  bad_link text; proof jsonb; response jsonb; photo jsonb;
  pick_first jsonb; pick_second jsonb;
  local_month date:=date_trunc('month',now() at time zone 'Europe/Zagreb')::date;
begin
  assert coalesce(current_setting('local.test_admin',true),'')='';
  assert not exists(select from private.iq_photographers);
  insert into private.iq_photographers(username,author,invite,valid_until)
    values('local','Test',encode(extensions.digest(sample,'sha256'),'hex'),now()+interval '10 min');
  assert public.iq_photos('login',jsonb_build_object('code',sample,'password',repeat('x',9)))='{"error":401}'::jsonb;
  assert public.iq_photos('login',jsonb_build_object('code',sample,'password',repeat('x',129)))='{"error":401}'::jsonb;
  response:=public.iq_photos('login',jsonb_build_object('code',sample,'password',repeat('x',10)));
  assert response#>'{studio,printProfile}'=empty_profile;
  session_arg:=jsonb_build_object('token',response->>'token');
  contact_arg:=jsonb_build_object('printProfile',profile);
  assert public.iq_photos('printProfile',contact_arg)='{"error":401}'::jsonb;
  assert public.iq_photos('printProfile',session_arg||contact_arg||'{"username":"other"}')='{"error":400}'::jsonb;
  assert public.iq_photos('printProfile',session_arg||'{"printProfile":{"email":""}}')='{"error":400}'::jsonb;
  assert public.iq_photos('printProfile',session_arg||contact_arg)=profile;
  assert public.iq_photos('studio',session_arg)->'printProfile'=profile;
  assert public.iq_photos('login',jsonb_build_object('code','local','password',repeat('x',9)))='{"error":401}'::jsonb;
  assert (select failures=0 from private.iq_photographers where username='local');
  response:=public.iq_photos('login',jsonb_build_object('code','local','password',repeat('x',10)));
  assert response#>'{studio,printProfile}'=profile;
  assert public.iq_photos('printProfile',session_arg||contact_arg)='{"error":401}'::jsonb;
  session_arg:=jsonb_build_object('token',response->>'token');
  s:=session_arg||jsonb_build_object('consent',true,'consentVersion','personal-v3','title','Test');
  for candidate in select * from jsonb_array_elements('[
    {"channel":"whatsapp","contact":"12025550123"},{"channel":"whatsapp","contact":"+0123456789"},
    {"channel":"whatsapp","contact":"+1234567"},{"channel":"whatsapp","contact":"+1234567890123456"},
    {"channel":"email","contact":"a@example.org\r\nBcc:second@example.org"},{"channel":"email","contact":"a%0Ab@example.org"},
    {"channel":"email","contact":"a@example.org?cc=b@example.org"},{"channel":"email","contact":"test..test@example.org"},
    {"channel":"webshop","contact":"https://user:pass@example.org/"},{"channel":"webshop","contact":"http://example.org"},
    {"channel":"webshop","contact":"https://example.org/%0D"},
    {"channel":"bad","contact":"arbitrary"},{"channel":"email","contact":null}
  ]') loop
    assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printOffer',candidate))='{"error":400}'::jsonb;
    assert public.iq_photos('printProfile',session_arg||jsonb_build_object('printProfile',
      profile||jsonb_build_object(candidate->>'channel',candidate->'contact')))='{"error":400}'::jsonb;
  end loop;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printOffer',null,'printUrl',print_link))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printOffer','{"channel":"email","contact":""}'::jsonb))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s)='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',d))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',(s-'consentVersion')||jsonb_build_object('mobile',m))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'consentVersion','personal-v2'))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'consent',false))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'title',null))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'title',repeat('a',71)))='{"error":400}'::jsonb;
  foreach bad_link in array array['http://example.com','https://user:pass@example.com/',
    'https://@example.com','https://a..example.com','https://example.com/%zx','https://example.com/with space',
    'https://example.com/abc\xyz','https://-example.com/','https://example.com/'||repeat('x',281),'javascript:123'] loop
    assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printUrl',bad_link))='{"error":400}'::jsonb,bad_link;
  end loop;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printUrl',null))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printUrl',false))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'title','','printUrl',print_link))='true'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('desktop',d,'mobile',null,'printUrl',''))='true'::jsonb;
  assert (select count(*)=2 from private.iq_photo_pairs where consent_version='personal-v3' and consent_at=now());
  select array_agg(id order by mobile is null) into ids from private.iq_photo_pairs;
  -- The second photo models a previously submitted, already named work.
  update private.iq_photo_pairs set consent_version='personal-v2' where id=ids[2];
  first:=jsonb_build_object('id',ids[1],'status','published','format','mobile');
  second:=jsonb_build_object('id',ids[2],'status','published','format','desktop');
  pick_first:=jsonb_build_object('id',ids[1],'selected',true);
  pick_second:=jsonb_build_object('id',ids[2],'selected',true);
  assert public.iq_photos('download',first)='{"error":404}'::jsonb;
  assert public.iq_photos('feature',pick_first)='{"error":403}'::jsonb;
  assert public.iq_photos('moderate',first||'{"title":"Test"}'::jsonb)='{"error":403}'::jsonb;
  assert public.iq_photos('gallery','{}')='[]'::jsonb;
  perform set_config('local.test_admin','yes',true);
  assert public.iq_photos('feature',pick_first)='{"error":404}'::jsonb;
  assert public.iq_photos('feature',pick_first||'{"selected":"true"}')='{"error":400}'::jsonb;
  assert public.iq_photos('feature',pick_first||'{"month":"2111-01"}')='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first)='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',null))='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',''))='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',U&' \00a0\200b '))='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',E'X\nY'))='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',repeat('a',71)))='{"error":400}'::jsonb;
  assert public.iq_photos('moderate',second||jsonb_build_object('title','Zamjena'))='{"error":409}'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title',' Kiša na rivi '))='true'::jsonb;
  assert public.iq_photos('moderate',first||jsonb_build_object('title','Zamjena'))='{"error":404}'::jsonb;
  assert public.iq_photos('moderate',second)='true'::jsonb;
  assert (select title='Test' and consent_version='personal-v2' from private.iq_photo_pairs where id=ids[2]);
  assert jsonb_array_length(public.iq_photos('review','{}'))=2;
  assert public.iq_photos('review','{}')#>'{1,printOffer}'=jsonb_build_object('channel','webshop','contact',print_link);
  assert public.iq_photos('review','{}')#>'{0,printOffer}'='null'::jsonb;
  assert not (public.iq_photos('review','{}')->0 ? 'printProfile');
  assert not (public.iq_photos('review','{}')->0 ? 'downloads');
  assert public.iq_photos('feature',pick_second)='{"error":404}'::jsonb;
  assert (select published_at at time zone 'Europe/Zagreb' from private.iq_photo_pairs where id=ids[2])
    = (select date_trunc('week',published_at at time zone 'Europe/Zagreb')+interval '7 days' from private.iq_photo_pairs where id=ids[1]);
  perform set_config('local.test_admin','no',true);
  if date_trunc('week',now() at time zone 'Europe/Zagreb')=timestamp '2026-12-14 00:00' then
    assert public.iq_photos('gallery','{}')='[]'::jsonb;
    assert public.iq_photos('image',first)='{"error":404}'::jsonb;
    update private.iq_photo_pairs set published_at=now() where id=ids[1];
  end if;
  assert jsonb_array_length(public.iq_photos('gallery','{}'))=1;
  assert public.iq_photos('gallery','{}')#>>'{0,hasDesktop}'='false';
  assert public.iq_photos('gallery','{}')#>>'{0,title}'='Kiša na rivi';
  assert public.iq_photos('gallery','{}')#>'{0,printOffer}'=jsonb_build_object('channel','webshop','contact',print_link);
  assert not (public.iq_photos('gallery','{}')->0 ? 'printProfile');
  assert not (public.iq_photos('gallery','{}')->0 ? 'downloads');
  assert public.iq_photos('image',second)='{"error":404}'::jsonb;
  assert public.iq_photos('mine',s||second)=to_jsonb(d);
  assert public.iq_photos('image',first)=to_jsonb(m);
  assert public.iq_photos('download',second)='{"error":404}'::jsonb;
  assert public.iq_photos('download',first||'{"format":"desktop"}')='{"error":404}'::jsonb;
  assert public.iq_photos('download',first||'{"format":"bad"}')='{"error":400}'::jsonb;
  assert public.iq_photos('downloaded','{}')='{"error":400}'::jsonb;
  assert public.iq_photos('downloaded',jsonb_build_object('receipt',repeat('0',64)))='{"error":404}'::jsonb;
  response:=public.iq_photos('download',first);
  assert response->>'image'=m and response->>'receipt' ~ '^[0-9a-f]{64}$';
  proof:=response-'image';
  assert (select position((proof->>'receipt') in download_receipts::text)=0 from private.iq_photo_pairs where id=ids[1]);
  assert (select downloads_mobile=0 from private.iq_photo_pairs where id=ids[1]);
  assert public.iq_photos('downloaded',proof||'{"format":"desktop"}')='{"error":400}'::jsonb;
  assert public.iq_photos('downloaded',proof)='true'::jsonb;
  assert public.iq_photos('downloaded',proof)='{"error":404}'::jsonb;
  assert (select downloads_mobile=1 and downloads_desktop=0 and download_receipts='{}' from private.iq_photo_pairs where id=ids[1]);
  proof:=public.iq_photos('download',first)-'image';
  update private.iq_photo_pairs set download_receipts=jsonb_set(download_receipts,
    array[encode(extensions.digest(proof->>'receipt','sha256'),'hex'),'expires'],'0') where id=ids[1];
  assert public.iq_photos('downloaded',proof)='{"error":404}'::jsonb;
  -- Expired proofs are pruned and overflow still receives the image.
  for i in 1..128 loop
    proof:=public.iq_photos('download',first)-'image';
    assert proof->>'receipt' ~ '^[0-9a-f]{64}$';
  end loop;
  assert public.iq_photos('download',first)=jsonb_build_object('image',m,'receipt',null);
  update private.iq_photo_pairs set published_at=now() where id=ids[2];
  response:=public.iq_photos('download',second);
  assert response->>'image'=d and public.iq_photos('downloaded',response-'image')='true'::jsonb;
  insert into private.iq_photographers(username,author,session_hash,expires,valid_until)
    values('other','Other',encode(extensions.digest('other-test','sha256'),'hex'),now()+interval '2 days',now());
  assert public.iq_photos('studio','{"token":"other-test"}')->'photos'='[]'::jsonb;
  assert public.iq_photos('studio','{"token":"other-test"}')->'printProfile'=empty_profile;
  assert jsonb_array_length(public.iq_photos('studio',s)->'photos')=2;
  for photo in select * from jsonb_array_elements(public.iq_photos('studio',s)->'photos') loop
    if photo->>'id'=ids[1]::text then assert photo->'downloads'='{"mobile":1,"desktop":0}'::jsonb;
    else assert photo->'downloads'='{"mobile":0,"desktop":1}'::jsonb; end if;
  end loop;
  perform set_config('local.test_admin','yes',true);
  update private.iq_photographers set author='ZadarIQ' where username='local';
  assert public.iq_photos('feature',pick_first)='{"error":404}'::jsonb;
  update private.iq_photographers set author='Test' where username='local';
  update private.iq_photo_pairs set featured_month=local_month-interval '1 month' where id=ids[1];
  assert not exists(select from jsonb_array_elements(public.iq_photos('gallery','{}')) r where r->>'featuredMonth' is not null);
  assert public.iq_photos('feature',pick_first)='true'::jsonb;
  assert (select r->>'featuredMonth'=to_char(local_month,'YYYY-MM') from jsonb_array_elements(public.iq_photos('gallery','{}')) r where r->>'id'=ids[1]::text);
  assert public.iq_photos('feature',pick_second)='true'::jsonb;
  assert public.iq_photos('feature',pick_first||'{"selected":false}')='{"error":409}'::jsonb;
  assert (select count(*)=1 from jsonb_array_elements(public.iq_photos('gallery','{}')) r where r->>'featuredMonth' is not null);
  assert (select r->>'featuredMonth'=to_char(local_month,'YYYY-MM') from jsonb_array_elements(public.iq_photos('review','{}')) r where r->>'id'=ids[2]::text);
  assert public.iq_photos('feature',pick_second||'{"selected":false}')='true'::jsonb;
  assert not exists(select from private.iq_photo_pairs where featured_month=local_month);
  assert public.iq_photos('feature',pick_first)='true'::jsonb;
  perform set_config('local.test_admin','no',true);
  assert public.iq_photos('withdraw',s||first)='true'::jsonb;
  assert public.iq_photos('downloaded',proof)='{"error":404}'::jsonb;
  assert public.iq_photos('download',first)='{"error":404}'::jsonb;
  assert (select downloads_mobile=1 and download_receipts='{}' and featured_month is null from private.iq_photo_pairs where id=ids[1]);
  perform set_config('local.test_admin','yes',true);
  assert public.iq_photos('feature',pick_first)='{"error":404}'::jsonb;
  perform set_config('local.test_admin','no',true);
  assert public.iq_photos('withdraw',s||second)='true'::jsonb;
  assert public.iq_photos('mine',s||second)='{"error":404}'::jsonb;
  -- The only publishable contact is the frozen selection, even after profile erasure.
  for candidate in select * from jsonb_array_elements('[
    null,{"channel":"whatsapp","contact":"+12025550124"},{"channel":"email","contact":"a+shop@example.org"},
    {"channel":"webshop","contact":"https://shop.example.org/product/42"}
  ]') loop
    assert public.iq_photos('printProfile',session_arg||contact_arg)=profile;
    assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'printOffer',candidate))='true'::jsonb;
    select id into strict row_id from private.iq_photo_pairs where status='pending';
    perform set_config('local.test_admin','yes',true);
    assert public.iq_photos('review','{}')#>'{0,printOffer}'=candidate;
    assert public.iq_photos('moderate',jsonb_build_object('id',row_id,'status','published'))='true'::jsonb;
    perform set_config('local.test_admin','no',true);
    update private.iq_photo_pairs set published_at=now() where id=row_id;
    assert public.iq_photos('printProfile',session_arg||jsonb_build_object('printProfile',empty_profile))=empty_profile;
    assert public.iq_photos('studio',session_arg)->'printProfile'=empty_profile;
    assert public.iq_photos('gallery','{}')#>'{0,printOffer}'=candidate;
    assert public.iq_photos('withdraw',session_arg||jsonb_build_object('id',row_id))='true'::jsonb;
    assert (select print_offer is null from private.iq_photo_pairs where id=row_id);
  end loop;
end $$;
rollback;
