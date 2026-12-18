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
-- Private defaults are never used as a fallback for a work's public print offer.
alter table private.iq_photographers
 add column if not exists print_profile jsonb not null default '{"whatsapp":"","email":"","webshop":""}'::jsonb;
-- No visitor identifiers. Only the photographer sees aggregate counts.
alter table private.iq_photo_pairs
 add column if not exists editor_hold text check(editor_hold in ('privacy','credit','quality','rights','links','other')),
 add column if not exists print_offer jsonb,
 add column if not exists featured_month date,
 add column if not exists downloads_mobile bigint not null default 0,
 add column if not exists downloads_desktop bigint not null default 0,
 add column if not exists download_receipts jsonb not null default '{}'::jsonb;
create unique index if not exists iq_photo_featured_month
 on private.iq_photo_pairs(featured_month) where featured_month is not null;
-- The public RPC can be called without Vercel. Check the dimensions there too.
create or replace function private.iq_frame_ok(img bytea, w integer, h integer) returns boolean
language plpgsql immutable strict set search_path='' as $$
declare at_byte int:=2; marker int; size int; seen boolean:=false; data bytea:=substring(img from 1 for 65536);
begin
 if length(img) not between 24 and 1350000 or encode(substr(img,1,3),'hex')<>'ffd8ff'
   or encode(substr(img,length(img)-1),'hex')<>'ffd9' then return false; end if;
 while at_byte+4<length(data) loop
   if get_byte(data,at_byte)<>255 then return false; end if;
   marker:=get_byte(data,at_byte+1);
   size:=get_byte(data,at_byte+2)*256+get_byte(data,at_byte+3);
   if size<2 or at_byte+size+2>=length(data)-2 then return false; end if;
   if marker in (192,194) then
     if seen or size<11 then return false; end if;
     if get_byte(data,at_byte+5)*256+get_byte(data,at_byte+6)<>h
       or get_byte(data,at_byte+7)*256+get_byte(data,at_byte+8)<>w then return false; end if;
     seen:=true;
   elsif marker=218 then return seen and size>=8;
   end if;
   at_byte:=at_byte+size+2;
 end loop;
 return false;
end $$;
revoke all on function private.iq_frame_ok(bytea,integer,integer) from public,anon,authenticated;
create or replace function public.iq_photos(op text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a private.iq_photographers; k text; secret text; token text; result jsonb; admin_ok boolean:=false;
 main_image bytea; second_image bytea; pid uuid;
 slot timestamp;
 this_month date:=date_trunc('month',now() at time zone 'Europe/Zagreb')::date;
 prior_month date;
 submitted_title text; stored_title text;
 offer jsonb; contacts jsonb; phone text; mail text; print_link text;
 receipt text; receipt_key text; receipt_format text; pending_receipts jsonb; current_tick bigint;
 -- Include non-breaking and zero-width spaces even under a C database locale.
 padding constant text:=U&' \00a0\00ad\061c\1680\180e\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200a\200b\200c\200d\200e\200f\202a\202b\202c\202d\202e\202f\205f\2060\2066\2067\2068\2069\3000\feff';
begin
 if op in ('review','moderate','preview','feature') then
   admin_ok:=coalesce(private.has_role(auth.uid(),'admin'::public.app_role),false);
   if not admin_ok then return '{"error":403}'; end if;
 end if;
 if op='login' then
   k:=btrim(p->>'code'); secret:=p->>'password';
   if k is null or secret is null or length(secret) not between 10 and 128 or length(k)>100 or length(k)<3 then return '{"error":401}'; end if;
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
 elsif op in ('studio','logout','withdraw','submit','mine','printProfile') then
   select * into a from private.iq_photographers where session_hash=encode(extensions.digest(p->>'token','sha256'),'hex') and expires>now() for update;
   if not found then
     if op='studio' then return 'null'::jsonb; end if;
     if op='logout' then return 'true'; end if;
     return '{"error":401}';
   end if;
 end if;
 if op in ('printProfile','submit') then
   if op='printProfile' then
     contacts:=p->'printProfile';
     if jsonb_typeof(contacts) is distinct from 'object' then return '{"error":400}'; end if;
     if p-'printProfile'-'token'<>'{}'::jsonb
       or contacts-'whatsapp'-'email'-'webshop'<>'{}'::jsonb
       or jsonb_typeof(contacts->'whatsapp') is distinct from 'string'
       or jsonb_typeof(contacts->'email') is distinct from 'string'
       or jsonb_typeof(contacts->'webshop') is distinct from 'string' then return '{"error":400}'; end if;
   else
     -- Accept a legacy URL only when no explicit offer is present.
     if p ? 'printProfile' then return '{"error":400}'; end if;
     if p ? 'printUrl' then
       if p ? 'printOffer' or jsonb_typeof(p->'printUrl')<>'string' then return '{"error":400}'; end if;
       if p->>'printUrl'<>'' then offer:=jsonb_build_object('channel','webshop','contact',p->>'printUrl'); end if;
     else offer:=nullif(p->'printOffer','null'::jsonb);
     end if;
     if offer is not null then
       if jsonb_typeof(offer)<>'object' then return '{"error":400}'; end if;
       if offer-'channel'-'contact'<>'{}'::jsonb
         or coalesce(offer->>'channel','') not in ('whatsapp','email','webshop')
         or jsonb_typeof(offer->'contact') is distinct from 'string' or offer->>'contact'=''
         then return '{"error":400}'; end if;
       contacts:=jsonb_build_object(offer->>'channel',offer->>'contact');
     end if;
   end if;
   phone:=nullif(contacts->>'whatsapp','');
   mail:=nullif(contacts->>'email','');
   print_link:=nullif(contacts->>'webshop','');
   if phone collate "C" !~ '^\+[1-9][0-9]{7,14}$'
     or length(mail)>254 or length(split_part(mail,'@',1))>64
     or mail collate "C" !~* '^[a-z0-9_+-]+(\.[a-z0-9_+-]+)*@([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?$'
     or length(print_link)>300 or length(substring(substr(print_link,9) from '^[^/?#]+'))>253
     or print_link collate "C" ~ '[^!-~]|\\|%(?![a-fA-F0-9]{2})|%0[aAdD]'
     or print_link collate "C" !~* '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?([/?#]|$)'
   then return '{"error":400}'; end if;
   if op='printProfile' then
     update private.iq_photographers set print_profile=contacts where username=a.username;
     return contacts;
   end if;
 end if;
 if op='submit' or (op='moderate' and p ? 'title') then
   submitted_title:=btrim(p->>'title',padding);
   if jsonb_typeof(p->'title') is distinct from 'string' or length(p->>'title')>70
     or (p->>'title') ~ '[[:cntrl:]]' or (p->>'title') ~ U&'[\0080-\009f\2028\2029]'
     or (submitted_title='' and (op='moderate' or p->>'title'<>''))
     or (op='moderate' and p->>'status' is distinct from 'published') then return '{"error":400}'; end if;
 end if;
 if op in ('login','studio') then
   select jsonb_build_object('username',a.username,'author',a.author,'printProfile',a.print_profile,
    'photos',coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'status',status,
    'publishedAt',published_at,'hasMobile',mobile is not null,'hasDesktop',desktop is not null,
    'downloads',jsonb_build_object('mobile',downloads_mobile,'desktop',downloads_desktop)) order by consent_at desc),'[]')) into result
    from private.iq_photo_pairs where owner_name=a.username;
   if op='login' then return jsonb_build_object('token',token,'studio',result); end if;
   return result;
 elsif op='logout' then
   update private.iq_photographers set session_hash=null,expires=null where username=a.username;
   return 'true';
 elsif op in ('gallery','review') then
   select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'story',s.story,'portfolio',s.portfolio,'printOffer',s.print_offer,'status',s.status,'author',u.author,'publishedAt',s.published_at,
    'featuredMonth',case when s.featured_month=this_month and s.status='published' and s.published_at<=now() then to_char(this_month,'YYYY-MM') end,
    'hasMobile',s.mobile is not null,'hasDesktop',s.desktop is not null)||case when admin_ok and s.status='pending' and s.editor_hold is not null then jsonb_build_object('editorHold',s.editor_hold) else '{}'::jsonb end order by s.published_at desc nulls first,s.consent_at desc),'[]') into result
   from private.iq_photo_pairs s join private.iq_photographers u on u.username=s.owner_name
   where (s.status='published' and s.published_at<=now()) or (admin_ok and s.status in ('pending','published'));
   return result;
 elsif op='feature' then
   if jsonb_typeof(p->'selected') is distinct from 'boolean' or p-'id'-'selected'<>'{}'::jsonb
     or coalesce(p->>'id','') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"error":400}'; end if;
   pid:=(p->>'id')::uuid;
   -- One editorial choice per Zagreb calendar month, independent of download totals.
   perform pg_advisory_xact_lock(74038833);
   select s.featured_month into prior_month from private.iq_photo_pairs s
     join private.iq_photographers u on u.username=s.owner_name
     where s.id=pid and s.status='published' and s.published_at<=now()
       and (s.mobile is not null or s.desktop is not null)
       and lower(btrim(u.author))<>'zadariq' for update of s;
   if not found then return '{"error":404}'; end if;
   if p->'selected'='true'::jsonb then
     update private.iq_photo_pairs set featured_month=null where featured_month=this_month and id<>pid;
     update private.iq_photo_pairs set featured_month=this_month where id=pid;
   elsif prior_month=this_month then
     update private.iq_photo_pairs set featured_month=null where id=pid;
   else return '{"error":409}';
   end if;
   return 'true';
 elsif op='submit' then
   if p->'consent' is distinct from 'true'::jsonb or p->>'consentVersion' is distinct from 'personal-v3'
    or length(p->>'story')>220 or length(p->>'portfolio')>300
    or (coalesce(p->>'portfolio','')<>'' and (p->>'portfolio') !~ '^https://[a-zA-Z0-9.-]+(/[^[:space:]]*)?$')
    or (p->>'mobile' is null and p->>'desktop' is null)
    or length(p->>'mobile') not between 8 and 1800000 or length(p->>'desktop') not between 8 and 1800000 then return '{"error":400}'; end if;
   if (select count(*) from private.iq_photo_pairs where owner_name=a.username and (status<>'withdrawn' or consent_at>now()-interval '24 hours'))>=20 then return '{"error":429}'; end if;
   main_image:=decode(p->>'mobile','base64'); second_image:=decode(p->>'desktop','base64');
   if not private.iq_frame_ok(main_image,1440,3200) or not private.iq_frame_ok(second_image,3840,2160) then return '{"error":400}'; end if;
   insert into private.iq_photo_pairs(owner_name,title,story,portfolio,print_offer,mobile,desktop,consent_version)
   values(a.username,submitted_title,coalesce(p->>'story',''),nullif(p->>'portfolio',''),offer,main_image,second_image,'personal-v3');
   return 'true';
 elsif op='downloaded' then
   -- The opaque proof embeds the public photo UUID and 128 random bits.
   -- Lock its row before testing and consuming the hash so retries cannot count twice.
   receipt:=p->>'receipt';
   if jsonb_typeof(p->'receipt') is distinct from 'string' or p-'receipt'<>'{}'::jsonb
     or receipt !~ '^[0-9a-f]{64}$' then return '{"error":400}'; end if;
   pid:=left(receipt,32)::uuid;
   receipt_key:=encode(extensions.digest(receipt,'sha256'),'hex');
   select download_receipts->receipt_key into result from private.iq_photo_pairs
     where id=pid and status='published' and published_at<=now() and download_receipts ? receipt_key for update;
   if not found or (result->>'expires')::bigint<=extract(epoch from clock_timestamp()) then return '{"error":404}'; end if;
   receipt_format:=result->>'format';
   update private.iq_photo_pairs set download_receipts=download_receipts-receipt_key,
     downloads_mobile=downloads_mobile+(receipt_format='mobile')::integer,
     downloads_desktop=downloads_desktop+(receipt_format='desktop')::integer
     where id=pid and ((receipt_format='mobile' and mobile is not null) or (receipt_format='desktop' and desktop is not null));
   if not found then return '{"error":404}'; end if;
   return 'true';
 elsif op='download' then
   receipt_format:=p->>'format';
   if receipt_format is null or receipt_format not in ('mobile','desktop')
     or coalesce(p->>'id','') !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return '{"error":400}'; end if;
   pid:=(p->>'id')::uuid;
   select case receipt_format when 'mobile' then mobile else desktop end,download_receipts
     into main_image,pending_receipts from private.iq_photo_pairs
     where id=pid and status='published' and published_at<=now() for update;
   if not found or main_image is null then return '{"error":404}'; end if;
   -- At most 128 unconfirmed downloads per photo, each valid for five minutes.
   -- Discard stale hashes on issuance. If full, still deliver the JPEG without tracking.
   current_tick:=floor(extract(epoch from clock_timestamp()))::bigint;
   select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into pending_receipts
     from jsonb_each(pending_receipts) where (value->>'expires')::bigint>current_tick;
   if (select count(*) from jsonb_object_keys(pending_receipts))<128 then
     receipt:=replace(pid::text,'-','')||encode(extensions.gen_random_bytes(16),'hex');
     receipt_key:=encode(extensions.digest(receipt,'sha256'),'hex');
     update private.iq_photo_pairs set download_receipts=pending_receipts||
       jsonb_build_object(receipt_key,jsonb_build_object('format',receipt_format,'expires',current_tick+300)) where id=pid;
   end if;
   return jsonb_build_object('image',replace(encode(main_image,'base64'),chr(10),''),'receipt',receipt);
 end if;
 if op not in ('image','mine','preview','moderate','withdraw') or op is null then return '{"error":400}'; end if;
 pid:=(p->>'id')::uuid;
 if op in ('image','mine','preview') then
   select to_jsonb(replace(encode(case p->>'format' when 'mobile' then mobile when 'desktop' then desktop end,'base64'),chr(10),'')) into result
   from private.iq_photo_pairs where id=pid and status<>'withdrawn'
    and ((status='published' and published_at<=now()) or admin_ok or owner_name=a.username);
   return coalesce(result,'{"error":404}'::jsonb);
 elsif op='moderate' and admin_ok and p->>'status'='published' then
   -- One release per Zagreb calendar week, even when two editors approve concurrently.
   perform pg_advisory_xact_lock(74038832);
   select title into stored_title from private.iq_photo_pairs where id=pid and status='pending' for update;
   if not found then return '{"error":404}'; end if;
   -- An empty title delegates naming to the editor. Never replace the author's own title.
   if stored_title='' and submitted_title is null then return '{"error":400}'; end if;
   if stored_title<>'' and submitted_title is not null then return '{"error":409}'; end if;
   slot:=date_trunc('week',now() at time zone 'Europe/Zagreb');
   -- The two signed launch photographs are already on the CDN for this week.
   if slot=timestamp '2026-12-14 00:00' then slot:=slot+interval '7 days'; end if;
   while exists(select 1 from private.iq_photo_pairs where status='published'
       and date_trunc('week',published_at at time zone 'Europe/Zagreb')=slot) loop
     slot:=slot+interval '7 days';
   end loop;
   update private.iq_photo_pairs set title=coalesce(submitted_title,stored_title),
     status='published',published_at=greatest(now(),slot at time zone 'Europe/Zagreb')
   where id=pid and status='pending' and (mobile is not null or desktop is not null)
     and (mobile is null or private.iq_frame_ok(mobile,1440,3200))
     and (desktop is null or private.iq_frame_ok(desktop,3840,2160));
 elsif op='withdraw' or (op='moderate' and admin_ok and p->>'status'='withdrawn') then
   update private.iq_photo_pairs set status='withdrawn',mobile=null,desktop=null,download_receipts='{}',featured_month=null,print_offer=null
     where id=pid and (admin_ok or owner_name=a.username) and status<>'withdrawn';
 else return '{"error":400}';
 end if;
 if not found then return '{"error":404}'; end if;
 return 'true';
end $$;
revoke all on function public.iq_photos(text,jsonb) from public;
grant execute on function public.iq_photos(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;
