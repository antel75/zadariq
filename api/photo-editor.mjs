import { jpeg } from './photos.mjs';

const project = 'https://yxfaovaigwdbziewnppx.supabase.co';
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const hex = /^[0-9a-f]{64}$/;
const reasons = new Set(['privacy','credit','quality','rights','links','other']);
const record = v => v && typeof v === 'object' && !Array.isArray(v);
const keys = (v, ...allowed) => record(v) && Object.keys(v).length === allowed.length &&
  allowed.every(k => Object.hasOwn(v,k));
function valid(op, p) {
  if (op === 'queue') return keys(p);
  if (!record(p) || typeof p.id !== 'string' || !uuid.test(p.id) ||
      typeof p.revision !== 'string' || !hex.test(p.revision)) return false;
  const has = key => keys(p,'id','revision',key);
  if (op === 'preview') return has('format') && ['desktop','mobile'].includes(p.format);
  if (op === 'hold') return has('reason') && reasons.has(p.reason);
  return op === 'approve' && (keys(p,'id','revision') || (has('title') && typeof p.title === 'string' &&
    p.title.length <= 70 && /[^\s\p{Cf}]/u.test(p.title) && !/[\p{Cc}\u2028\u2029]/u.test(p.title)));
}

// No browser sessions, arbitrary RPCs, redirects or user-selected destinations.
export default async function handler(req, res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  const json = (code, data={error:code}) => {
    res.statusCode = code;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.end(JSON.stringify(data));
  };
  if (req.method !== 'POST') return json(405);
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1];
  if (!token || req.headers.origin || req.headers.cookie) return json(401);
  if (req.url.includes('?') || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return json(400);
  const apikey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!apikey || process.env.VITE_SUPABASE_URL?.replace(/\/$/,'') !== project) return json(503);
  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!keys(body,'op','p') || Buffer.byteLength(JSON.stringify(body)) > 4096 ||
        !valid(body.op,body.p)) return json(400);
  } catch { return json(400); }
  try {
    const {op,p} = body;
    const upstream = await fetch(project + '/rest/v1/rpc/iq_photo_editor', {
      method:'POST', headers:{'Content-Type':'application/json',apikey},
      redirect:'error', signal:AbortSignal.timeout(16000), body:JSON.stringify({op,p:{...p,token}}),
    });
    if (!upstream.ok) return json(502);
    const data = await upstream.json();
    if (data?.error) return json([400,401,404,409,422,429].includes(data.error) ? data.error : 502);
    if (op === 'preview') {
      const bytes = jpeg(data,p.format,true);
      res.setHeader('Content-Type','image/jpeg');
      res.statusCode = 200;
      return res.end(bytes);
    }
    if (op === 'queue') {
      if (!keys(data,'pending','held','nextMonday','nextReady') || !Array.isArray(data.pending) ||
          !data.pending.every(row => keys(row,'id','revision','author','title','story','portfolio','printOffer',
            'consentVersion','hasMobile','hasDesktop') && uuid.test(row.id) && hex.test(row.revision))) return json(502);
    } else if (data?.id !== p.id || (op === 'hold' ? !keys(data,'id','held') || data.held !== true :
      !keys(data,'id','title','publishedAt') || !Number.isFinite(Date.parse(data.publishedAt)))) return json(502);
    return json(200,data);
  } catch { return json(502); }
}
