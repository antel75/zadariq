import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/photos.mjs';

const origin = 'https://www.zadariq.city';
const token = 'a'.repeat(64), cookie = '__Secure-iq_studio=' + token;
const authorization = 'Bearer x.y.z';
const id = '1cca5ac8-ad28-4358-98e7-a74e105476df';
const receipt = 'b'.repeat(64);
const printUrl='https://shop.example.com/print/42?size=30%20cm#paper';
const printProfile={whatsapp:'+12025550123',email:'studio+print@example.org',webshop:'https://shop.example.org/all'};
const emptyProfile={whatsapp:'',email:'',webshop:''};
const invalidOffers=[
  {channel:'whatsapp', contact:'123456789'}, {channel:'whatsapp',contact:'+0123456789'},
  {channel:'whatsapp',contact:'+1234567'}, {channel:'whatsapp',contact:'+1234567890123456'},
  {channel:'whatsapp',contact:'+12345678\n'}, {channel:'email',contact:'nobody..here@example.org'},
  {channel:'email',contact:'a'.repeat(65)+'@example.org'}, {channel:'email',contact:'nobody@-example.org'},
  {channel:'email',contact:'a@example.org\r\nBcc:b@example.org'}, {channel:'email',contact:'a%0Ab@example.org'},
  {channel:'email',contact:'a@example.org?cc=b@example.org'}, {channel:'email',contact:'a@example.org\n'},
  {channel:'webshop',contact:'http://example.org/'}, {channel:'webshop',contact:'https://user:pass@example.org/'},
  {channel:'webshop',contact:'https://example.org/%0a'},
];
const downloads={mobile:3,desktop:2};
const studio = {username:'test',author:'Test',printProfile,photos:[{id,title:'More',status:'published',hasMobile:true,hasDesktop:false,downloads:{...downloads,receipt}}]};
const card = {id,hasMobile:true,hasDesktop:true,title:'More',story:'',author:'Test',status:'published',publishedAt:'2026-01-01'};
process.env.VITE_SUPABASE_URL = 'https://yxfaovaigwdbziewnppx.supabase.co';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-key';

async function run(action, body, extra={}) {
  const headers = {origin,'content-type':'application/json; charset=utf-8',...extra};
  const res = {headers:{},setHeader(k,v){this.headers[k]=v},end(raw){
    this.data = Buffer.isBuffer(raw) ? raw : JSON.parse(raw);
  }};
  await handler({method: body === undefined ? 'GET' : 'POST',url:'/api/photos?action='+action,headers,body},res);
  assert.match(res.headers['Cache-Control'],/no-store/);
  return res;
}
function rpc(t,reply) {
  const calls = [];
  t.mock.method(globalThis,'fetch',async(url, init)=>{
    assert.equal(url,process.env.VITE_SUPABASE_URL+'/rest/v1/rpc/iq_photos');
    assert.equal(init.method,'POST');
    assert.equal(init.headers.apikey,'test-key');
    const data = JSON.parse(init.body);
    calls.push({...data,auth:init.headers.Authorization});
    return Response.json(reply(data));
  });
  return calls;
}

// A uniform 96x54 JPEG and its portrait counterpart.
const smallMobile = '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYyLjI4LjEwMAD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABKAAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAaAAwAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//2Q==';
const smallDesktop = '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYyLjI4LjEwMAD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABKAAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgANgBgAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9k=';

// The handler inspects SOF and endpoints. Use tiny test scans with explicit header dimensions.
function sized(value,w,h) {
  const bytes=Buffer.from(value,'base64');
  const i=bytes.indexOf(Buffer.from([0xff,0xc0]));
  bytes.writeUInt16BE(h,i+5);
  bytes.writeUInt16BE(w,i+7);
  return bytes.toString('base64');
}
const desktop=sized(smallDesktop,3840,2160);
const mobile=sized(smallMobile,1440,3200);

test('author login accepts 10 through 128 Unicode characters for an invitation or username',async t=>{
  const calls = rpc(t,()=>({token,studio}));
  for (const code of ['test','invite-test-only']) {
    for (const length of [9,10,128,129]) {
      const response=await run('login',{code,password:'🌊'.repeat(length)});
      assert.equal(response.statusCode,length===10||length===128 ? 200 : 400);
    }
  }
  assert.equal(calls.length,4);
});

test('login keeps credentials in the secure cookie only, expiry and logout clear it',async t=>{
  const calls = rpc(t,({op}) => op === 'login' ? {token,studio} : op === 'studio' ? null : true);
  const login = await run('login',{code:'test',password:'just-a-test-1234'},{authorization});
  assert.equal(login.statusCode,200);
  assert.equal(calls[0].auth,undefined);
  assert.ok(!JSON.stringify(login.data).includes(token));
  assert.equal(login.headers['Set-Cookie'],cookie+'; HttpOnly; Secure; SameSite=Strict; Path=/api/photos; Max-Age=604800');
  assert.match(login.data.photos[0].mobile,/action=mine/);
  assert.equal(login.data.photos[0].desktop,null);
  assert.deepEqual(login.data.photos[0].downloads,downloads);
  assert.deepEqual(login.data.printProfile,printProfile);
  const expired = await run('studio',undefined,{cookie});
  assert.equal(expired.data,null);
  assert.match(expired.headers['Set-Cookie'],/Max-Age=0/);
  assert.deepEqual(calls[1].p,{token});
  assert.match((await run('logout',{},{cookie})).headers['Set-Cookie'],/Max-Age=0/);
});

test('rejects injected tokens, missing privileges, bad verbs, cross-site and non-JSON writes',async t=>{
  const calls = rpc(t,()=>false);
  assert.equal((await run('login')).statusCode,405);
  assert.equal((await run('review',{})).statusCode,401);
  assert.equal((await run('mine&id='+id+'&format=desktop')).statusCode,401);
  assert.equal((await run('withdraw',{id,token},{cookie})).statusCode,400);
  assert.equal((await run('gallery&token='+token)).statusCode,400);
  assert.equal((await run('logout',{},{cookie,origin:'https://example.com'})).statusCode,403);
  assert.equal((await run('logout',{},{cookie,'content-type':'text/plain'})).statusCode,415);
  assert.equal(calls.length,0);
});

test('public receives only published gallery metadata and never inherits author or editor rights',async t=>{
  const calls = rpc(t,({op})=>op === 'gallery' ? [{...card,token,downloads,receipt,printProfile}] : op === 'mine' ? desktop : {error:404});
  const headers = {cookie,authorization};
  const gallery = await run('gallery',undefined,headers);
  assert.equal(gallery.data[0].desktop,'/api/photos?action=image&id='+id+'&format=desktop');
  assert.equal(gallery.data[0].token,undefined);
  assert.equal(gallery.data[0].downloads,undefined);
  assert.equal(gallery.data[0].receipt,undefined);
  assert.equal(gallery.data[0].printOffer,null);
  assert.equal(gallery.data[0].printProfile,undefined);
  const photo = await run('image&id='+id+'&format=desktop',undefined,headers);
  assert.equal(photo.statusCode,404);
  assert.deepEqual(calls[1],{op:'image',p:{id,format:'desktop'},auth:undefined});
  const mine = await run('mine&id='+id+'&format=desktop',undefined,headers);
  assert.equal(mine.headers['Content-Type'],'image/jpeg');
  assert.deepEqual(mine.data,Buffer.from(desktop,'base64'));
  assert.equal(calls[2].p.token,token);
});

test('print profile is session-bound, private, replaceable and clearable',async t=>{
  const calls=rpc(t,({op,p})=>op==='studio'?studio:p.printProfile);
  assert.equal((await run('printProfile',{printProfile},{authorization})).statusCode,401);
  assert.equal((await run('printProfile',{printProfile,token},{cookie})).statusCode,400);
  assert.equal((await run('printProfile',{printProfile,username:'other'},{cookie})).statusCode,400);
  assert.equal((await run('printProfile',{printProfile},{cookie,origin:'https://example.org'})).statusCode,403);
  for(const bad of [null,{},[],{...printProfile,extra:1},{...printProfile,email:null},
    ...invalidOffers.map(({channel,contact})=>({...printProfile,[channel]:contact}))]) {
    assert.equal((await run('printProfile',{printProfile:bad},{cookie})).statusCode,400);
  }
  assert.equal(calls.length,0);
  assert.deepEqual((await run('printProfile',{printProfile},{cookie,authorization})).data,printProfile);
  assert.deepEqual(calls[0],{op:'printProfile',p:{printProfile,token},auth:undefined});
  assert.deepEqual((await run('studio',undefined,{cookie})).data.printProfile,printProfile);
  assert.deepEqual((await run('printProfile',{printProfile:emptyProfile},{cookie})).data,emptyProfile);
});

test('a single print contact is strictly opt-in per photo, separate from private defaults and portfolio',async t=>{
  let offer;
  const calls = rpc(t,({op})=>op==='submit' ? true : [{...card,printOffer:offer,printProfile,printUrl,portfolio:'https://example.com/'}]);
  const data = {title:'More',story:'',portfolio:'https://example.com/',mobile,desktop,consent:true,consentVersion:'personal-v3'};
  for (const bad of [false,null,{},'javascript:123','http://example.org','https:example.org','https://user:pass@example.org',
    'https://@example.org','https://example.org/%zx','https://a..example.org/','https://ex.org/\\ab',
    'https://-example.org/','https://example.org/with space','https://example.org/'+'x'.repeat(281)]) {
    assert.equal((await run('submit',{...data,printUrl:bad},{cookie})).statusCode,400);
  }
  for(const bad of [false,'',{}, {channel:'other',contact:'x'}, {channel:'email',contact:''},
    {channel:'email',contact:printProfile.email,extra:1},...invalidOffers]){
    assert.equal((await run('submit',{...data,printOffer:bad},{cookie})).statusCode,400);
  }
  assert.equal((await run('submit',{...data,printOffer:null,printUrl},{cookie})).statusCode,400);
  assert.equal((await run('submit',{...data,printProfile},{cookie})).statusCode,400);
  assert.equal(calls.length,0);
  for(const url of ['',printUrl]){
    assert.equal((await run('submit',{...data,printUrl:url},{cookie})).statusCode,200);
    assert.equal(calls.at(-1).p.printUrl,url);
  }
  for(offer of [null,...Object.entries(printProfile).map(([channel,contact])=>({channel,contact}))]){
    assert.equal((await run('submit',{...data,printOffer:offer},{cookie})).statusCode,200);
    assert.deepEqual(calls.at(-1).p.printOffer,offer);
    for (const row of [(await run('gallery')).data[0],(await run('review',{},{authorization})).data[0]]) {
      assert.deepEqual(row.printOffer,offer);
      assert.equal(row.printProfile,undefined);
      assert.equal(row.printUrl,undefined);
    }
  }
  for(offer of [undefined,{channel:'email',contact:printProfile.email,printProfile},...invalidOffers]){
    assert.equal((await run('gallery')).data[0].printOffer,null);
  }
});

test('download returns JPEG and optional one-use proof in a header only; previews remain untracked',async t=>{
  let proof=receipt;
  const calls=rpc(t,({op})=>op==='download' ? {image:mobile,receipt:proof} : mobile);
  const query='&id='+id+'&format=mobile';
  const download=await run('download'+query,undefined,{authorization,cookie});
  assert.equal(download.headers['X-Photo-Receipt'],receipt);
  assert.equal(download.headers['Content-Type'],'image/jpeg');
  assert.deepEqual(download.data,Buffer.from(mobile,'base64'));
  assert.deepEqual(calls[0],{op:'download',p:{id,format:'mobile'},auth:undefined});
  for(proof of [null,'malformed']){
    const result=await run('download'+query);
    assert.equal(result.headers['X-Photo-Receipt'],undefined);
    assert.deepEqual(result.data,download.data);
  }
  const preview=await run('image'+query);
  assert.equal(preview.headers['X-Photo-Receipt'],undefined);
  assert.deepEqual(preview.data,download.data);
  assert.equal((await run('download&id=protiv-vjetra&format=mobile')).statusCode,400);
  assert.equal((await run('download'+query+'&receipt='+receipt)).statusCode,400);
});

test('receipt redemption never takes a client count, format, identity or a token in the URL',async t=>{
  const calls=rpc(t,({op})=>op==='studio'?studio:true);
  assert.equal((await run('downloaded&receipt='+receipt,{})).statusCode,400);
  assert.equal((await run('downloaded',{receipt},{origin:'https://example.org'})).statusCode,403);
  for(const bad of [{receipt,format:'mobile'},{receipt,id},{receipt,count:5},{receipt,token},{receipt:'xyz'},{}]){
    assert.equal((await run('downloaded',bad)).statusCode,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await run('downloaded',{receipt},{authorization,cookie})).data,true);
  assert.deepEqual(calls[0],{op:'downloaded',p:{receipt},auth:undefined});
  assert.equal((await run('studio')).data,null);
  assert.deepEqual((await run('studio',undefined,{cookie})).data.photos[0].downloads,downloads);
});

test('a malformed upstream image never gets an acknowledgement header; stale proofs fail cleanly',async t=>{
  rpc(t,({op})=>op==='download' ? {image:desktop,receipt} : {error:404,receipt});
  const invalid=await run('download&id='+id+'&format=mobile');
  assert.equal(invalid.statusCode,502);
  assert.equal(invalid.headers['X-Photo-Receipt'],undefined);
  const expired=await run('downloaded',{receipt});
  assert.equal(expired.statusCode,404);
  assert.deepEqual(expired.data,{error:404});
});

test('editor chooses one current-month public photo without sending a month or reading private counts',async t=>{
  const featuredMonth='2026-12';
  const calls=rpc(t,({op})=>op==='feature' ? true : [{...card,featuredMonth,downloads}]);
  const body={id,selected:true};
  assert.equal((await run('feature',body,{cookie})).statusCode,401);
  for(const bad of [{id},{id,selected:1},{id,selected:'false'},{...body,month:'2030-10'},{...body,id:'protiv-vjetra'}]){
    assert.equal((await run('feature',bad,{authorization})).statusCode,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await run('feature',body,{authorization,cookie})).data,true);
  assert.deepEqual(calls[0],{op:'feature',p:body,auth:authorization});
  assert.equal((await run('feature',{id,selected:false},{authorization})).data,true);
  assert.equal((await run('gallery')).data[0].featuredMonth,featuredMonth);
  const review = await run('review',{},{authorization});
  assert.equal(review.data[0].featuredMonth,featuredMonth);
  assert.equal(review.data[0].downloads,undefined);
});

test('validates consent, title, portfolio and both canvas JPEGs before submission',async t=>{
  const calls = rpc(t,()=>true);
  const data = {title:'More',story:'',portfolio:'',mobile,desktop,consent:true,consentVersion:'personal-v3'};
  for (const bad of [{mobile:null,desktop:null},{mobile:smallMobile},{desktop:smallDesktop},{consent:false},
    {consentVersion:'personal-v2'},{consentVersion:null},{title:' '},{title:'a'.repeat(71)},{title:'\u200b'},
    {title:null},{title:'A\nB'},{portfolio:'javascript:123'},{mobile:'bad'},{desktop:mobile}]) {
    assert.equal((await run('submit',{...data,...bad},{cookie})).statusCode,400);
  }
  const legacy={...data};
  delete legacy.consentVersion;
  assert.equal((await run('submit',legacy,{cookie})).statusCode,400);
  assert.equal((await run('submit',data,{cookie})).statusCode,200);
  assert.deepEqual(calls,[{op:'submit',p:{...data,token},auth:undefined}]);
  assert.equal((await run('submit',{...data,title:''},{cookie})).statusCode,200);
  assert.equal(calls.at(-1).p.title,'');
  for (const omit of ['desktop','mobile']) {
    assert.equal((await run('submit',{...data,[omit]:null},{cookie})).statusCode,200);
    assert.equal(calls.at(-1).p[omit],null);
  }
});

test('only an editor approving a photo may submit its missing title',async t=>{
  const calls = rpc(t,({op})=>op==='review' ? [{...card,status:'pending',title:'',publishedAt:null}] : true);
  const body={id,status:'published',title:'  Kiša na rivi  '};
  for (const title of [null, 1, '', '  ', '\u200b', 'A\rB', 'a'.repeat(71)]) {
    assert.equal((await run('moderate',{...body,title},{authorization})).statusCode,400);
  }
  assert.equal((await run('moderate',{...body,status:'withdrawn'},{authorization})).statusCode,400);
  assert.equal((await run('moderate',body,{cookie})).statusCode,401);
  assert.equal(calls.length,0);
  assert.equal((await run('review',{},{authorization})).data[0].title,'');
  assert.equal((await run('moderate',body,{authorization,cookie})).statusCode,200);
  assert.deepEqual(calls.at(-1),{op:'moderate',p:{...body,title:'Kiša na rivi'},auth:authorization});
  assert.equal((await run('moderate',{id,status:'withdrawn'},{authorization})).statusCode,200);
});

test('only pending editor reviews receive an allowlisted hold, never the public gallery or author studio',async t=>{
  const reasons=['privacy','credit','quality','rights','links','other'];
  const pending={...card,status:'pending',publishedAt:null};
  const published={...card,editorHold:'privacy'};
  const invalid=[null,undefined,'unknown','constructor','privacy ',['privacy'],{reason:'privacy'}];
  rpc(t,({op})=>op==='review'
    ? [...reasons,...invalid].map(editorHold=>({...pending,editorHold})).concat(published)
    : op==='studio' ? {...studio,photos:[{...studio.photos[0],editorHold:'credit'}]} : [published]);
  const review=await run('review',{},{authorization});
  assert.equal(review.statusCode,200);
  assert.deepEqual(review.data.slice(0,reasons.length).map(row=>row.editorHold),reasons);
  for (const row of review.data.slice(reasons.length)) assert.equal(Object.hasOwn(row,'editorHold'),false);
  assert.equal(Object.hasOwn((await run('gallery')).data[0],'editorHold'),false);
  assert.equal(Object.hasOwn((await run('studio',undefined,{cookie})).data.photos[0],'editorHold'),false);
});

test('editor actions use bearer only and hide upstream errors',async t=>{
  const calls = rpc(t,({op})=>op === 'preview' ? mobile : op === 'review' ? [card] : {error:403,token});
  assert.equal((await run('review',{},{authorization,cookie})).data[0].status,'published');
  assert.equal((await run('preview',{id,format:'mobile'},{authorization,cookie})).data,mobile);
  const denied = await run('moderate',{id,status:'published'},{authorization,cookie});
  assert.deepEqual(denied.data,{error:403});
  assert.ok(calls.every(call=>call.auth === authorization && !call.p.token));
});

test('never advertises a missing format or publishes a queued gift early',async t=>{
  let next={...card,hasDesktop:false};
  rpc(t,()=>[next]);
  const result=await run('gallery');
  assert.equal(result.data[0].desktop,null);
  assert.match(result.data[0].mobile,/format=mobile/);
  next={...next,publishedAt:'2999-01-01'};
  assert.equal((await run('gallery')).statusCode,502);
  next={...card,title:''};
  assert.equal((await run('gallery')).statusCode,502);
});
