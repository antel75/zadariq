import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/photos.mjs';

const origin = 'https://www.zadariq.city';
const token = 'a'.repeat(64), cookie = '__Secure-iq_studio=' + token;
const authorization = 'Bearer x.y.z';
const id = '1cca5ac8-ad28-4358-98e7-a74e105476df';
const studio = {username:'test',author:'Test',photos:[{id,title:'More',status:'pending',hasMobile:true,hasDesktop:false}]};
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

test('login keeps credentials in the secure cookie only, expiry and logout clear it',async t=>{
  const calls = rpc(t,({op}) => op === 'login' ? {token,studio} : op === 'studio' ? null : true);
  const login = await run('login',{code:'test',password:'just-a-test-1234'},{authorization});
  assert.equal(login.statusCode,200);
  assert.equal(calls[0].auth,undefined);
  assert.ok(!JSON.stringify(login.data).includes(token));
  assert.equal(login.headers['Set-Cookie'],cookie+'; HttpOnly; Secure; SameSite=Strict; Path=/api/photos; Max-Age=604800');
  assert.match(login.data.photos[0].mobile,/action=mine/);
  assert.equal(login.data.photos[0].desktop,null);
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
  const calls = rpc(t,({op})=>op === 'gallery' ? [{...card,token}] : op === 'mine' ? desktop : {error:404});
  const headers = {cookie,authorization};
  const gallery = await run('gallery',undefined,headers);
  assert.equal(gallery.data[0].desktop,'/api/photos?action=image&id='+id+'&format=desktop');
  assert.equal(gallery.data[0].token,undefined);
  const photo = await run('image&id='+id+'&format=desktop',undefined,headers);
  assert.equal(photo.statusCode,404);
  assert.deepEqual(calls[1],{op:'image',p:{id,format:'desktop'},auth:undefined});
  const mine = await run('mine&id='+id+'&format=desktop',undefined,headers);
  assert.equal(mine.headers['Content-Type'],'image/jpeg');
  assert.deepEqual(mine.data,Buffer.from(desktop,'base64'));
  assert.equal(calls[2].p.token,token);
});

test('validates consent, title, portfolio and both canvas JPEGs before submission',async t=>{
  const calls = rpc(t,()=>true);
  const data = {title:'More',story:'',portfolio:'',mobile,desktop,consent:true};
  for (const bad of [{mobile:null,desktop:null},{mobile:smallMobile},{desktop:smallDesktop},{consent:false},{title:' '},{title:'a'.repeat(71)},{portfolio:'javascript:123'},{mobile:'bad'},{desktop:mobile}]) {
    assert.equal((await run('submit',{...data,...bad},{cookie})).statusCode,400);
  }
  assert.equal((await run('submit',data,{cookie})).statusCode,200);
  assert.deepEqual(calls,[{op:'submit',p:{...data,token},auth:undefined}]);
  for (const omit of ['desktop','mobile']) {
    assert.equal((await run('submit',{...data,[omit]:null},{cookie})).statusCode,200);
    assert.equal(calls.at(-1).p[omit],null);
  }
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
});
