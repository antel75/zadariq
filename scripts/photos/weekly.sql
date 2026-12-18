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
begin
  assert current_setting('local.test_admin',true) is null;
  assert not exists(select from private.iq_photographers);
  insert into private.iq_photographers(username,author,invite,valid_until)
    values('local','Test',encode(extensions.digest(sample,'sha256'),'hex'),now()+interval '10 min');
  s:=jsonb_build_object('token',public.iq_photos('login',jsonb_build_object('code',sample,'password','local-test-1234'))->>'token',
    'consent',true,'title','Test');
  assert public.iq_photos('submit',s)='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',d))='{"error":400}'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('mobile',m,'desktop',null))='true'::jsonb;
  assert public.iq_photos('submit',s||jsonb_build_object('desktop',d,'mobile',null))='true'::jsonb;
  select array_agg(id order by mobile is null) into ids from private.iq_photo_pairs;
  first:=jsonb_build_object('id',ids[1],'status','published','format','mobile');
  second:=jsonb_build_object('id',ids[2],'status','published','format','desktop');
  assert public.iq_photos('moderate',first)='{"error":403}'::jsonb;
  perform set_config('local.test_admin','yes',true);
  assert public.iq_photos('moderate',first)='true'::jsonb;
  assert public.iq_photos('moderate',second)='true'::jsonb;
  assert jsonb_array_length(public.iq_photos('review','{}'))=2;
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
  assert public.iq_photos('image',second)='{"error":404}'::jsonb;
  assert public.iq_photos('mine',s||second)=to_jsonb(d);
  assert public.iq_photos('image',first)=to_jsonb(m);
  assert public.iq_photos('withdraw',s||second)='true'::jsonb;
  assert public.iq_photos('mine',s||second)='{"error":404}'::jsonb;
end $$;
rollback;
