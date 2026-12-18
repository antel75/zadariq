const methods = new Map([
  ...['gallery','studio','image','mine','download'].map(op => [op, 'GET']),
  ...['login','submit','logout','withdraw','review','preview','moderate','downloaded','feature','printProfile'].map(op => [op, 'POST']),
]);
const cookieName = '__Secure-iq_studio';
const validToken = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{22,256}$/.test(value);
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const photoId = value => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const validFormat = value => ['desktop','mobile'].includes(value);
const editorHolds = new Set(['privacy','credit','quality','rights','links','other']);
const validReceipt = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const isText = (value, limit) => typeof value === 'string' && value.length <= limit && !value.includes('\0');
const validTitle = value => isText(value,70) && /[^\s\p{Cf}]/u.test(value) && !/[\p{Cc}\u2028\u2029]/u.test(value);
const fields = (data, names) => data && typeof data === 'object' && !Array.isArray(data) &&
  Object.keys(data).length === names.length && names.every(key => Object.hasOwn(data,key));
function check(ok, status = 400) {
  if (!ok) throw Object.assign(new Error(), { status });
}
function setSession(res, token = '') {
  res.setHeader('Set-Cookie', cookieName + '=' + token +
    '; HttpOnly; Secure; SameSite=Strict; Path=/api/photos; Max-Age=' + (token ? 604800 : 0));
}
function allowedOrigin(origin) {
  return ['https://www.zadariq.city','https://zadariq.city'].includes(origin) ||
    (!process.env.VERCEL_ENV && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
}
function portfolio(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
// The private address book never supplies public contact details implicitly.
const channels = ['whatsapp','email','webshop'];
function printLink(value) {
  if (!isText(value,300) || /[\s\\\p{Cc}]|%(?![a-f0-9]{2})|%0[ad]/iu.test(value) ||
      !/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?(?:[/?#]|$)/i.test(value)) return null;
  const href = portfolio(value);
  return href && href.length <= 300 && new URL(href).hostname.length <= 253 ? href : null;
}
function contactFor(channel,value) {
  if (!isText(value,300) || !value) return null;
  if (channel==='webshop') return printLink(value);
  if (channel==='whatsapp') return /^\+[1-9][0-9]{7,14}$/.test(value) ? value : null;
  if (channel==='email' && value.length<=254 && value.indexOf('@')<=64 &&
      /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(value)) return value;
  return null;
}
function printProfile(value, status) {
  check(fields(value,channels),status);
  return Object.fromEntries(channels.map(channel=>{
    const contact=value[channel]==='' ? '' : contactFor(channel,value[channel]);
    check(contact!==null,status);
    return [channel,contact];
  }));
}
function printOffer(value) {
  if (!fields(value,['channel','contact'])) return null;
  const contact=contactFor(value.channel,value.contact);
  return contact ? {channel:value.channel,contact} : null;
}

// Each selected format must be a signed canvas export at its native resolution.
export function jpeg(value, format, upstream = false) {
  const err = upstream ? 502 : 400;
  check(typeof value === 'string', err);
  const input = upstream ? value.replace(/[\r\n]/g, '') : value;
  check(input.length <= 1_800_000, upstream ? 502 : 413);
  const bytes = Buffer.from(input, 'base64');
  check(bytes.toString('base64') === input && bytes.length > 20 &&
    bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9, err);
  let frame = false;
  for (let i = 2; i + 4 < bytes.length;) {
    check(bytes[i] === 255, err);
    const marker = bytes[i + 1], size = bytes.readUInt16BE(i + 2);
    check(size >= 2 && i + size + 2 < bytes.length - 2, err);
    if (marker === 0xc0 || marker === 0xc2) {
      check(!frame && size >= 11, err);
      const h = bytes.readUInt16BE(i + 5), w = bytes.readUInt16BE(i + 7);
      const [width, height] = format === 'mobile' ? [1440,3200] : [3840,2160];
      check(w === width && h === height, err);
      frame = true;
    }
    if (marker === 0xda) {
      check(frame && size >= 8, err);
      return bytes;
    }
    i += size + 2;
  }
  throw Object.assign(new Error(), {status:err});
}

function urls(id, action, hasMobile, hasDesktop) {
  check(validId(id), 502);
  const prefix = '/api/photos?action=' + action + '&id=' + id + '&format=';
  return {mobile:hasMobile ? prefix + 'mobile' : null, desktop:hasDesktop ? prefix + 'desktop' : null};
}
function studio(data) {
  check(typeof data?.author === 'string' && typeof data.username === 'string' && Array.isArray(data.photos), 502);
  const profile=printProfile(data.printProfile ?? {whatsapp:'',email:'',webshop:''},502);
  return {author:data.author, username:data.username, printProfile:profile, photos:data.photos.map(({id,title,status,hasMobile,hasDesktop,publishedAt,downloads}) => {
    check(validId(id) && typeof title === 'string' && ['pending','published','withdrawn'].includes(status),502);
    const mobile = downloads?.mobile ?? 0, desktop = downloads?.desktop ?? 0;
    check([mobile,desktop].every(n=>Number.isSafeInteger(n) && n>=0),502);
    return {id,title,status,publishedAt,downloads:{mobile,desktop},
      ...(status === 'withdrawn' ? {desktop:null,mobile:null} : urls(id,'mine',hasMobile,hasDesktop))};
  })};
}
function gallery(data, review) {
  check(Array.isArray(data), 502);
  return data.map(({id,title,story,author,portfolio:link,printOffer:offer,featuredMonth,publishedAt,status,hasMobile,hasDesktop,editorHold}) => {
    check(validId(id) && (validTitle(title) || (review && status === 'pending' && title === '')) && typeof author === 'string' &&
      (hasMobile === true || hasDesktop === true) &&
      (review ? ['pending','published'].includes(status) : status === 'published' && Date.parse(publishedAt)<=Date.now()),502);
    const featured = status==='published' && Date.parse(publishedAt)<=Date.now() &&
      typeof featuredMonth==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(featuredMonth);
    return {id,title,story:typeof story === 'string' ? story : '',author,portfolio:portfolio(link),printOffer:printOffer(offer),
      featuredMonth:featured ? featuredMonth : null,publishedAt,
      ...(review && status==='pending' && editorHolds.has(editorHold) ? {editorHold} : {}),
      ...(review ? {mobile:null,desktop:null,status,hasMobile,hasDesktop} : urls(id,'image',hasMobile,hasDesktop))};
  });
}
async function rpc(op, p, auth) {
  const base = process.env.VITE_SUPABASE_URL?.replace(/\/$/,'');
  const apikey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  check(base === 'https://yxfaovaigwdbziewnppx.supabase.co' && apikey, 503);
  const response = await fetch(base + '/rest/v1/rpc/iq_photos', {
    method:'POST', headers:{'Content-Type':'application/json', apikey, ...(auth ? {Authorization:auth} : {})},
    redirect:'error', signal:AbortSignal.timeout(16000), body:JSON.stringify({op,p}),
  });
  check(response.ok,502);
  const data = await response.json();
  if (data?.error) {
    check(false,[400,401,403,404,409,413,422,429].includes(data.error) ? data.error : 502);
  }
  return data;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex');
  function json(data, status = 200) {
    res.statusCode = status;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.end(JSON.stringify(data));
  }
  let op;
  try {
    const query = new URL(req.url,'https://www.zadariq.city').searchParams;
    op = query.get('action');
    check(methods.has(op),404);
    if (req.method !== methods.get(op)) {
      res.setHeader('Allow',methods.get(op));
      return json({error:405},405);
    }
    const imageRequest = op === 'image' || op === 'mine' || op === 'download';
    check([...query].length === (imageRequest ? 3 : 1));
    let p = imageRequest ? {id:query.get('id'),format:query.get('format')} : {};
    if (req.method === 'POST') {
      check(allowedOrigin(req.headers.origin),403);
      check(/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']),415);
      check(!(Number(req.headers['content-length']) > (op === 'submit' ? 3_650_000 : 4096)),413);
      try {
        const body = req.body;
        p = typeof body === 'string' || Buffer.isBuffer(body) ? JSON.parse(body.toString()) : body;
      } catch { return json({error:400},400); }
    }
    if (op === 'login') {
      check(fields(p,['code','password']) && isText(p.code,100) && p.code.length >= 3 && /^[a-zA-Z0-9._-]+$/.test(p.code) &&
        isText(p.password,256) && [...p.password].length >= 10 && [...p.password].length <= 128);
    } else if (imageRequest || op === 'preview') {
      check(fields(p,['id','format']) && validId(p.id) && validFormat(p.format));
      if (op === 'download') check(photoId(p.id));
    } else if (op === 'downloaded') {
      check(fields(p,['receipt']) && validReceipt(p.receipt));
    } else if (op === 'feature') {
      check(fields(p,['id','selected']) && photoId(p.id) && typeof p.selected === 'boolean');
    } else if (op === 'moderate') {
      // Only an editor publishing an untitled submission may supply a title.
      // The RPC checks the stored title under lock before accepting the change.
      if (fields(p,['id','status','title'])) {
        check(p.status === 'published' && validId(p.id) && validTitle(p.title));
        p = {...p,title:p.title.trim()};
      } else {
        check(fields(p,['id','status']) && validId(p.id) && ['published','withdrawn'].includes(p.status));
      }
    } else if (op === 'withdraw') {
      check(fields(p,['id']) && validId(p.id));
    } else if (op === 'printProfile') {
      check(fields(p,['printProfile']));
      p = {printProfile:printProfile(p.printProfile,400)};
    } else if (op === 'submit') {
      const required = ['title','story','portfolio','mobile','desktop','consent','consentVersion'];
      check((fields(p,required) || fields(p,[...required,'printUrl']) || fields(p,[...required,'printOffer'])) &&
        p.consent === true && p.consentVersion === 'personal-v3' &&
        (p.title === '' || validTitle(p.title)) && isText(p.story,220) &&
        isText(p.portfolio,300) && (!p.portfolio || portfolio(p.portfolio)));
      if (Object.hasOwn(p,'printOffer') && p.printOffer !== null) {
        const offer=printOffer(p.printOffer);
        check(offer);
        p = {...p,printOffer:offer};
      } else if (Object.hasOwn(p,'printUrl') && p.printUrl !== '') {
        const href = printLink(p.printUrl);
        check(href);
        p = {...p,printUrl:href};
      }
      p = {...p,title:p.title.trim(),story:p.story.trim()};
    } else check(fields(p,[]));

    let auth;
    if (['review','preview','moderate','feature'].includes(op)) {
      auth = req.headers.authorization;
      check(typeof auth === 'string' && /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth),401);
    }
    if (['studio','mine','logout','withdraw','submit','printProfile'].includes(op)) {
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s.startsWith(cookieName+'='));
      const token = cookies.length === 1 && cookies[0].slice(cookieName.length+1);
      if (op === 'logout') setSession(res);
      if (!validToken(token)) {
        if (op === 'studio') return json(null);
        if (op === 'logout') return json(true);
        return json({error:401},401);
      }
      p = {...p,token};
    }
    if (op === 'submit') {
      check(p.mobile !== null || p.desktop !== null);
      if (p.mobile !== null) jpeg(p.mobile,'mobile');
      if (p.desktop !== null) jpeg(p.desktop,'desktop');
    }
    const data = await rpc(op,p,auth);
    if (op === 'login') {
      check(validToken(data?.token),502);
      const result = studio(data.studio);
      setSession(res,data.token);
      return json(result);
    }
    if (op === 'studio') {
      if (data === null) setSession(res);
      return json(data === null ? null : studio(data));
    }
    if (op === 'printProfile') return json(printProfile(data,502));
    if (op === 'gallery' || op === 'review') return json(gallery(data, op === 'review'));
    if (imageRequest || op === 'preview') {
      const bytes = jpeg(op === 'download' ? data?.image : data,p.format,true);
      if (op === 'preview') return json(bytes.toString('base64'));
      if (op === 'download' && validReceipt(data.receipt)) res.setHeader('X-Photo-Receipt',data.receipt);
      res.statusCode = 200;
      res.setHeader('Content-Type','image/jpeg');
      return res.end(bytes);
    }
    check(data === true,502);
    return json(true);
  } catch (error) {
    const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599 ? error.status : 502;
    if (status === 401 && op === 'studio') {
      setSession(res);
      return json(null);
    }
    return json({error:status},status);
  }
}
