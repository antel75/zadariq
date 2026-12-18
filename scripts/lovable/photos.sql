begin;
create table if not exists private.iq_photographers(
 username text primary key, author text not null, invite text unique, valid_until timestamptz not null,
 password_hash text, session_hash text unique, expires timestamptz, last_try timestamptz, failures integer not null default 0
);
create table if not exists private.iq_photo_pairs(
 id uuid primary key default gen_random_uuid(), owner_name text not null references private.iq_photographers(username),
 title text not null, story text not null, portfolio text, mobile bytea, desktop bytea,
 status text not null default 'pending' check(status in ('pending','withdrawn','published')),
 consent_at timestamptz not null default now(), consent_version text not null default 'personal-v1',
 published_at timestamptz
);
alter table private.iq_photographers enable row level security;
alter table private.iq_photo_pairs enable row level security;
revoke all on private.iq_photographers,private.iq_photo_pairs from anon,authenticated,public;
create or replace function public.iq_photos(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a private.iq_photographers; k text; secret text; token text; result jsonb; admin_ok boolean:=false;
 main_image bytea; second_image bytea; pid uuid;
begin
 if op in ('review','moderate','preview') then
   admin_ok:=coalesce(private.has_role(auth.uid(),'admin'::public.app_role),false);
   if not admin_ok then return '{"error":403}'; end if;
 end if;
 if op='login' then
   k:=btrim(p->>'code'); secret:=p->>'password';
   if k is null or secret is null or length(secret) not between 14 and 128 or length(k)>100 or length(k)<3 then return '{"error":401}'; end if;
   select * into a from private.iq_photographers where
    (username=lower(k) and password_hash is not null) or
    (invite=encode(extensions.digest(k,'sha256'),'hex') and valid_until>now() and password_hash is null)
    for update;
   if not found then return '{"error":401}'; end if;
   if a.failures>=6 and a.last_try>now()-interval '5 min' then return '{"error":429}'; end if;
   secret:=encode(extensions.digest(secret,'sha256'),'hex');
   if a.password_hash is not null and a.password_hash<>extensions.crypt(secret,a.password_hash) then
     update private.iq_photographers set failures=case when last_try>now()-interval '5 min' then failures+1 else 1 end,last_try=now() where username=a.username;
     return '{"error":401}';
   end if;
   token:=encode(extensions.gen_random_bytes(32),'hex');
   update private.iq_photographers set invite=null,password_hash=coalesce(password_hash,extensions.crypt(secret,extensions.gen_salt('bf',11))),
    failures=0,session_hash=encode(extensions.digest(token,'sha256'),'hex'),expires=now()+interval '7 days' where username=a.username;
 elsif op in ('studio','logout','withdraw','submit','mine') then
   select * into a from private.iq_photographers where session_hash=encode(extensions.digest(p->>'token','sha256'),'hex') and expires>now() for update;
   if not found then
     if op='studio' then return 'null'::jsonb; end if;
     if op='logout' then return 'true'; end if;
     return '{"error":401}';
   end if;
 end if;
 if op in ('login','studio') then
   select jsonb_build_object('username',a.username,'author',a.author,'photos',coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'status',status) order by consent_at desc),'[]')) into result
    from private.iq_photo_pairs where owner_name=a.username;
   if op='login' then return jsonb_build_object('token',token,'studio',result); end if;
   return result;
 elsif op='logout' then
   update private.iq_photographers set session_hash=null,expires=null where username=a.username;
   return 'true';
 elsif op in ('gallery','review') then
   select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'story',s.story,'portfolio',s.portfolio,'status',s.status,'author',u.author,'publishedAt',s.published_at) order by s.published_at desc nulls first,s.consent_at desc),'[]') into result
   from private.iq_photo_pairs s join private.iq_photographers u on u.username=s.owner_name
   where s.status='published' or (admin_ok and s.status='pending');
   return result;
 elsif op='submit' then
   if p->'consent' is distinct from 'true'::jsonb or coalesce(length(btrim(p->>'title')),0) not between 1 and 70
    or length(p->>'story')>220 or length(p->>'portfolio')>300
    or (coalesce(p->>'portfolio','')<>'' and (p->>'portfolio') !~ '^https://[a-zA-Z0-9.-]+(/[^[:space:]]*)?$')
    or coalesce(length(p->>'mobile'),0) not between 8 and 1800000 or coalesce(length(p->>'desktop'),0) not between 8 and 1800000 then return '{"error":400}'; end if;
   if (select count(*) from private.iq_photo_pairs where owner_name=a.username and (status<>'withdrawn' or consent_at>now()-interval '24 hours'))>=20 then return '{"error":429}'; end if;
   main_image:=decode(p->>'mobile','base64'); second_image:=decode(p->>'desktop','base64');
   if left(encode(substr(main_image,1,3),'hex'),6)<>'ffd8ff' or encode(substr(second_image,1,3),'hex')<>'ffd8ff'
    or encode(substr(main_image,length(main_image)-1),'hex')<>'ffd9' or encode(substr(second_image,length(second_image)-1),'hex')<>'ffd9' then return '{"error":400}'; end if;
   insert into private.iq_photo_pairs(owner_name,title,story,portfolio,mobile,desktop)
   values(a.username,btrim(p->>'title'),coalesce(p->>'story',''),nullif(p->>'portfolio',''),main_image,second_image);
   return 'true';
 end if;
 if op not in ('image','mine','preview','moderate','withdraw') or op is null then return '{"error":400}'; end if;
 pid:=(p->>'id')::uuid;
 if op in ('image','mine','preview') then
   select to_jsonb(replace(encode(case p->>'format' when 'mobile' then mobile when 'desktop' then desktop end,'base64'),chr(10),'')) into result
   from private.iq_photo_pairs where id=pid and status<>'withdrawn' and (status='published' or admin_ok or owner_name=a.username);
   return coalesce(result,'{"error":404}'::jsonb);
 elsif op='moderate' and admin_ok and p->>'status'='published' then
   update private.iq_photo_pairs set status='published',published_at=now() where id=pid and status='pending';
 elsif op='withdraw' or (op='moderate' and admin_ok and p->>'status'='withdrawn') then
   update private.iq_photo_pairs set status='withdrawn',mobile=null,desktop=null where id=pid and (admin_ok or owner_name=a.username) and status<>'withdrawn';
 else return '{"error":400}';
 end if;
 if not found then return '{"error":404}'; end if;
 return 'true';
end $$;
revoke all on function public.iq_photos(text,jsonb) from public;
grant execute on function public.iq_photos(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;
