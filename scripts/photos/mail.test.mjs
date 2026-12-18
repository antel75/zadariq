import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from '../../api/photo-mail.mjs';

const project='https://yxfaovaigwdbziewnppx.supabase.co';
const rpc=project+'/rest/v1/rpc/iq_photo_mail';
const resend='https://api.resend.com/emails';
const ticket='a'.repeat(64), token='b'.repeat(64);
const to='local+demo@example.org';
const env={
  VERCEL_ENV:'production', VITE_SUPABASE_URL:project, VITE_SUPABASE_PUBLISHABLE_KEY:'test-public',
  PHOTO_MAIL_TOKEN:token, PHOTO_RESEND_API_KEY:'test-private', PHOTO_MAIL_TO:to,
};
const claim={kind:'test',reason:null,ref:'test',delivery:'b635a72c-c049-4e8b-b6ca-05fd0c73f8cb'};
const privateFields=[ticket,token,to,claim.delivery,env.PHOTO_RESEND_API_KEY,env.VITE_SUPABASE_PUBLISHABLE_KEY];

function setup(t, options={}) {
  const calls=[];
  Object.assign(process.env,env);
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    const body=JSON.parse(init.body);
    calls.push({url,body,init});
    const step=url===resend ? 'send' : body.op;
    if (options.fail===step) throw new Error('redacted');
    if (options.invalid===step) return new Response('not json');
    if (options.reject===step) return Response.json({error:'redacted'},{status:403});
    return Response.json(Object.hasOwn(options,step) ? options[step] :
      {claim,send:{id:'test-accepted'},ack:true}[step]);
  });
  return calls;
}

async function run({headers={},body={ticket},method='POST',url='/api/photo-mail'}={}) {
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(raw){this.value=JSON.parse(raw)}};
  await handler({method,url,body,headers:{
    host:'www.zadariq.city','x-forwarded-proto':'https','content-type':'application/json; charset=utf-8',...headers,
  }},res);
  assert.equal(res.headers['Cache-Control'],'private, no-store');
  assert.equal(res.headers['Vercel-CDN-Cache-Control'],'no-store');
  assert.ok(!privateFields.some(v=>JSON.stringify([res.value,res.headers]).includes(v)));
  assert.deepEqual(res.value,res.statusCode===200 ? true : {error:res.statusCode});
  return res.statusCode;
}

test('Rejects browser requests, alternate hosts, malformed tickets and oversized bodies before fetch',async t=>{
  const calls=setup(t);
  assert.equal(await run({method:'GET'}),405);
  assert.equal(await run({url:'/api/photo-mail?ticket=wrong'}),400);
  assert.equal(await run({headers:{'content-type':'text/plain'}}),400);
  for (const headers of [{origin:'https://example.org'},{cookie:''},{host:'example.org'},{'x-forwarded-proto':'http'}])
    assert.equal(await run({headers}),401);
  for (const body of [null,[],{},'not JSON',{ticket:ticket.toUpperCase()},{ticket:ticket.slice(1)},
    {ticket:[ticket]},{ticket,op:'ack'},{ticket,to:'other@example.org'},{ticket,html:'demo'},{ticket,kind:'test'}])
    assert.equal(await run({body}),400);
  assert.equal(await run({headers:{'content-length':'1025'}}),413);
  assert.equal(await run({body:' '.repeat(1024)+JSON.stringify({ticket})}),413);
  assert.equal(await run({body:{ticket:'č'.repeat(513)}}),413);
  assert.equal(calls.length,0);
});

test('Requires production, the correct project and exactly one fixed recipient',async t=>{
  const calls=setup(t);
  for(const key of Object.keys(env)){
    delete process.env[key];
    assert.equal(await run(),503);
    process.env[key]=env[key];
  }
  for(const bad of [{VERCEL_ENV:'preview'},{VITE_SUPABASE_URL:project+'.example.org'},
    {PHOTO_MAIL_TOKEN:token.toUpperCase()},{PHOTO_RESEND_API_KEY:'invalid\nkey'},
    {PHOTO_MAIL_TO:'x@example.org,y@example.org'},{PHOTO_MAIL_TO:'x@example.org\r\nBcc: other@example.org'}]){
    Object.assign(process.env,env,bad);
    assert.equal(await run(),503);
  }
  assert.equal(calls.length,0);
});

test('Only a valid claim permits sending and acknowledgement, rejected tickets never send',async t=>{
  const options={};
  const calls=setup(t,options);
  for(const error of [400,401,404,409]){
    options.claim={error};
    assert.equal(await run(),error);
  }
  for(const edit of [{kind:'other'},{ref:'wrong'},{reason:'rights'},{delivery:'id'},{delivery:[claim.delivery]},
    {title:'private'},{kind:'hold',ref:'12345678',reason:'toString'},{kind:'hold',ref:'12345678',reason:null},
    {kind:'submitted',ref:'1234abcd',reason:'quality'},{kind:'submitted',ref:'<b>test</b>'},
    {kind:'offline',ref:'2026-02-31'},{kind:'monday',ref:'2026-12-22'}]){
    options.claim={...claim,...edit};
    assert.equal(await run(),502);
  }
  assert.ok(calls.every(c=>c.url===rpc && c.body.op==='claim'));
});

test('Sends only fixed Croatian templates with no private fields and a stable delivery key',async t=>{
  const options={};
  const calls=setup(t,options);
  for (const event of [claim,{...claim,kind:'submitted',ref:'1234abcd'},
    {...claim,kind:'offline',ref:'2026-12-19'},{...claim,kind:'monday',ref:'2026-12-21'},
    ...['credit','quality','links','privacy','rights','other'].map(reason=>({...claim,kind:'hold',ref:'1234abcd',reason}))]){
    options.claim=event;
    assert.equal(await run({body:Buffer.from(JSON.stringify({ticket}))}),200);
    assert.equal(calls.length,3);
    const [first,mail,last]=calls.splice(0);
    for (const call of [first,mail,last]){
      assert.equal(call.init.method,'POST');
      assert.equal(call.init.redirect,'error');
      assert.ok(call.init.signal instanceof AbortSignal);
    }
    for (const call of [first,last]){
      assert.equal(call.url,rpc);
      assert.ok(call.init.headers.apikey===env.VITE_SUPABASE_PUBLISHABLE_KEY);
      assert.equal(call.init.headers.Authorization,undefined);
      assert.ok(call.body.p.ticket===ticket && call.body.p.token===token);
    }
    assert.equal(first.body.op,'claim');
    assert.deepEqual(Object.keys(first.body.p).sort(),['ticket','token']);
    assert.equal(last.body.op,'ack');
    assert.deepEqual(Object.keys(last.body.p).sort(),['accepted','delivery','ticket','token']);
    assert.ok(last.body.p.delivery===claim.delivery && last.body.p.accepted===true);
    assert.equal(mail.url,resend);
    assert.ok(mail.init.headers.Authorization==='Bearer '+env.PHOTO_RESEND_API_KEY);
    assert.ok(mail.init.headers['Idempotency-Key'].includes(claim.delivery));
    assert.ok(mail.body.to.length===1 && mail.body.to[0]===to);
    assert.equal(mail.body.from,'ZadarIQ <noreply@zadariq.city>');
    assert.deepEqual(Object.keys(mail.body).sort(),['from','html','subject','text','to']);
    for(const text of [mail.body.html,mail.body.text]){
      assert.ok(text.includes('https://www.zadariq.city/admin?tab=photos'));
      assert.ok(!privateFields.some(v=>text.includes(v)));
      if(event.kind==='test'){
        assert.equal(mail.body.subject,'ZadarIQ · Provjera e-pošte Foto urednika');
        assert.ok(text.includes('Ante, ovo je provjera slanja s domene zadariq.city. Nema potrebe za odgovorom.'));
      }
      if(event.kind==='hold' || event.kind==='submitted') assert.ok(text.includes(event.ref));
    }
  }
});

test('Negative acknowledgements for unconfirmed sends and no resending within a request',async t=>{
  const options={};
  const calls=setup(t,options);
  for(const issue of [{reject:'send'},{invalid:'send'},{fail:'send'},{send:{}},{send:{error:'redacted'}}]){
    Object.assign(options,issue);
    assert.equal(await run(),502);
    assert.equal(calls.length,3);
    const [,mail,ack]=calls.splice(0);
    assert.equal(mail.url,resend);
    assert.equal(ack.body.op,'ack');
    assert.ok(ack.body.p.delivery===claim.delivery && ack.body.p.accepted===false);
    for(const key of Object.keys(issue)) delete options[key];
  }
  options.fail='ack';
  assert.equal(await run(),502);
  assert.ok(calls.at(-1).body.p.accepted===true);
  assert.equal(calls.length,3);
  delete options.fail;
  const nextTicket='c'.repeat(64);
  assert.equal(await run({body:{ticket:nextTicket}}),200);
  assert.ok(calls[4].init.headers['Idempotency-Key']===calls[1].init.headers['Idempotency-Key']);
  assert.ok(calls[5].body.p.ticket===nextTicket);
});
