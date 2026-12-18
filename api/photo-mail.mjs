const project = 'https://yxfaovaigwdbziewnppx.supabase.co';
const admin = 'https://www.zadariq.city/admin?tab=photos';
const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const fields = (data, ...names) => data && typeof data === 'object' && !Array.isArray(data) &&
  Object.keys(data).length === names.length && names.every(k => Object.hasOwn(data,k));
const reasons = {
  privacy:'Provjeri privatnost osoba na fotografiji.',
  credit:'Provjeri je li potpis autora vidljiv na svakom kadru.',
  quality:'Provjeri kvalitetu fotografije i odabrane kadrove.',
  rights:'Provjeri dopuštenje za objavu fotografije.',
  links:'Provjeri poveznice i kontakt za ispis.',
  other:'Potrebna je dodatna urednička provjera.',
};

function configured() {
  const { VERCEL_ENV, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY:apikey,
    PHOTO_MAIL_TOKEN:token, PHOTO_RESEND_API_KEY:key, PHOTO_MAIL_TO:to } = process.env;
  if (VERCEL_ENV !== 'production' || VITE_SUPABASE_URL?.replace(/\/$/,'') !== project ||
      !hex(token) || ![apikey,key].every(s => s && /^[!-~]+$/.test(s)) ||
      !to || to.length>254 || to.indexOf('@')>64 ||
      !/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(to)) return;
  return {apikey,token,key,to};
}

function validClaim(data) {
  if (!fields(data,'kind','ref','reason','delivery') ||
      typeof data.delivery !== 'string' || !uuid.test(data.delivery) || typeof data.ref !== 'string') return false;
  const {kind,ref,reason}=data;
  if (kind === 'hold') return /^[a-f0-9]{8}$/.test(ref) && typeof reason === 'string' && Object.hasOwn(reasons,reason);
  if (reason !== null) return false;
  if (kind === 'test') return ref === 'test';
  if (kind === 'submitted') return /^[a-f0-9]{8}$/.test(ref);
  if (!['monday','offline'].includes(kind) || !/^\d{4}-\d{2}-\d{2}$/.test(ref)) return false;
  const date = new Date(ref+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === ref &&
    (kind !== 'monday' || date.getUTCDay() === 1);
}

// Only fixed copy, enum translations, eight hex digits or a verified date enter the message.
function message({kind,ref,reason}) {
  const [year,month,day]=ref.split('-');
  const date=Number(day)+'. '+Number(month)+'. '+year+'.';
  const [title,body] = {
    test:['Provjera e-pošte Foto urednika','Ante, ovo je provjera slanja s domene zadariq.city. Nema potrebe za odgovorom.'],
    submitted:['Nova fotografija na pregledu','Prijava '+ref+' čeka pregled Foto urednika.'],
    hold:['Fotografija čeka tvoju odluku','Prijava '+ref+' ostaje na čekanju. '+reasons[reason]],
    offline:['Provjeri rad Foto urednika','Na dan '+date+' barem jedna prijava čeka pregled, a provjera reda kasni više od 16 sati.'],
    monday:['Nedostaje pozadina za ponedjeljak','Za ponedjeljak '+date+' još nema zakazane pozadine tjedna.'],
  }[kind];
  return {
    subject:'ZadarIQ · '+title,
    text:body+'\n\nOtvori fotografije u administraciji\n'+admin,
    html:`<!doctype html><html lang="hr"><body style="margin:0;background:#f6f5f0;color:#173330;font:16px/1.6 Arial,sans-serif">
<div style="max-width:520px;margin:32px auto;background:#fff;border-top:5px solid #ffcf38;padding:32px">
<div style="color:#136558;font-size:15px"><b>ZadarIQ</b> &nbsp;·&nbsp; Foto urednik</div>
<h1 style="font-size:24px;line-height:1.25;margin:24px 0 12px">${title}</h1>
<p style="margin:0 0 24px">${body}</p>
<a href="${admin}" style="display:inline-block;background:#14564c;color:#fff;padding:12px 20px;border-radius:24px;text-decoration:none">Otvori fotografije</a>
</div></body></html>`,
  };
}

async function rpc({apikey,token},op,ticket,receipt={}) {
  const response = await fetch(project+'/rest/v1/rpc/iq_photo_mail',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
    headers:{'Content-Type':'application/json',apikey},
    body:JSON.stringify({op,p:{token,ticket,...receipt}}),
  });
  if (!response.ok) throw Error();
  return response.json();
}

async function send({key,to},claim) {
  const response = await fetch('https://api.resend.com/emails',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{'Content-Type':'application/json', Authorization:'Bearer '+key,
      'Idempotency-Key':'zadariq-photo-'+claim.delivery},
    body:JSON.stringify({from:'ZadarIQ <noreply@zadariq.city>',to:[to],...message(claim)}),
  });
  if (!response.ok) return false;
  const result = await response.json();
  return typeof result?.id === 'string' && !!result.id.trim() && !result.error;
}

// Only the database may choose an event. No caller-supplied recipient, body or delivery ID.
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const finish = code => {
    res.statusCode = code;
    res.end(JSON.stringify(code===200 ? true : {error:code}));
  };
  const upstreamError = data => finish([400,401,404,409].includes(data?.error) ? data.error : 502);
  if (req.method !== 'POST') return finish(405);
  const headers=req.headers;
  if (headers.host !== 'www.zadariq.city' || headers['x-forwarded-proto'] !== 'https' ||
      Object.hasOwn(headers,'cookie') || Object.hasOwn(headers,'origin')) return finish(401);
  if (req.url !== '/api/photo-mail' ||
      !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers['content-type'])) return finish(400);
  const length=headers['content-length'];
  if (length !== undefined && (!/^\d+$/.test(length) || Number(length)>1024)) return finish(413);
  let ticket;
  try {
    const raw=req.body;
    const parsed=typeof raw !== 'string' && !Buffer.isBuffer(raw);
    if (Buffer.byteLength(parsed ? JSON.stringify(raw) : raw)>1024) return finish(413);
    const data=parsed ? raw : JSON.parse(raw.toString());
    if (!fields(data,'ticket') || !hex(data.ticket)) return finish(400);
    ticket=data.ticket;
  } catch { return finish(400); }
  const config=configured();
  if (!config) return finish(503);
  try {
    const claim=await rpc(config,'claim',ticket);
    if (!validClaim(claim)) return upstreamError(claim);
    // Retry scheduling belongs to the outbox. A fresh ticket reuses the same delivery ID.
    const accepted=await send(config,claim).catch(()=>false);
    const ack=await rpc(config,'ack',ticket,{delivery:claim.delivery,accepted});
    if (ack!==true) return upstreamError(ack);
    return finish(accepted ? 200 : 502);
  } catch { return finish(502); }
}
