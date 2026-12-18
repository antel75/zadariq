import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/photo-editor.mjs';

const project='https://yxfaovaigwdbziewnppx.supabase.co';
process.env.VITE_SUPABASE_URL=project;
process.env.VITE_SUPABASE_PUBLISHABLE_KEY='test-key';
const token='9'.repeat(64), revision='4'.repeat(64), id='30782c7a-18c1-442b-8eb2-2701f0c3203a';
const queue={pending:[],held:0,nextMonday:'2026-12-21',nextReady:false};

async function run(op,p={},extra={},headers={}) {
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(raw){
    this.data=Buffer.isBuffer(raw)?raw:JSON.parse(raw);
  }};
  await handler({method:'POST',url:'/api/photo-editor',
    headers:{authorization:'Bearer '+token,'content-type':'application/json; charset=utf-8',...headers},
    body:{op,p},...extra},res);
  assert.match(res.headers['Cache-Control'],/no-store/);
  assert.ok(!JSON.stringify(res.data).includes(token));
  return res;
}
test('Rejects browser sessions, invalid requests and unsupported actions before connecting',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',()=>{throw Error()});
  for(const headers of [{authorization:null},{authorization:'Bearer JWT'},{origin:'https://example.org'},{cookie:'s=x'}])
    assert.equal((await run('queue',{}, {},headers)).statusCode,401);
  assert.equal((await run('queue',{}, {method:'GET'})).statusCode,405);
  assert.equal((await run('queue',{}, {url:'/api/photo-editor?op=queue'})).statusCode,400);
  for(const [op,p] of [['approve',{id}],['moderate',{id,revision}],['hold',{id,revision,reason:'reject'}],
    ['approve',{id,revision,title:'\u200b'}],['queue',{token}],['preview',{id,revision,format:'original'}],
    ['approve',{id,revision,publishedAt:'now'}]]) assert.equal((await run(op,p)).statusCode,400);
  assert.equal(fetch.mock.callCount(),0);
});
test('Pins the project and strips secrets, unexpected records and upstream errors',async t=>{
  let reply=queue;
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.equal(url,project+'/rest/v1/rpc/iq_photo_editor');
    assert.equal(init.redirect,'error');
    assert.deepEqual(JSON.parse(init.body),{op:'queue',p:{token}});
    assert.equal(init.headers.apikey,'test-key');
    assert.equal(init.headers.authorization,undefined);
    return {ok:true,json:async()=>reply};
  });
  assert.deepEqual((await run('queue')).data,queue);
  reply={...queue,pending:[{id,revision,private:'forbidden'}]};
  assert.equal((await run('queue')).statusCode,502);
  reply={error:401,token};
  assert.deepEqual((await run('queue')).data,{error:401});
});
test('Forwards only the requested review, preserves conflicts and validates image dimensions',async t=>{
  const bytes=Buffer.from('ffd8ffc0000b080c8005a001011100ffda0008010100003f0000000000ffd9','hex');
  let reply=bytes.toString('base64');
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.deepEqual(JSON.parse(init.body).p.revision,revision);
    return {ok:true,json:async()=>reply};
  });
  const image=await run('preview',{id,revision,format:'mobile'});
  assert.equal(image.headers['Content-Type'],'image/jpeg');
  assert.deepEqual(image.data,bytes);
  assert.equal((await run('preview',{id,revision,format:'desktop'})).statusCode,502);
  reply={error:409};
  assert.equal((await run('approve',{id,revision})).statusCode,409);
  reply={id,title:'More',publishedAt:'2026-12-21T00:00:00+01:00'};
  assert.deepEqual((await run('approve',{id,revision,title:'More'})).data,reply);
  reply={id,held:true};
  assert.deepEqual((await run('hold',{id,revision,reason:'rights'})).data,reply);
});
