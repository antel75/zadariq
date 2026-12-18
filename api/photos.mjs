const methods = new Map([
  ...['gallery','studio','image','mine'].map(op => [op, 'GET']),
  ...['login','submit','logout','withdraw','review','preview','moderate'].map(op => [op, 'POST']),
]);
const cookieName = '__Secure-iq_studio';
const validToken = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{22,256}$/.test(value);
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validFormat = value => ['desktop','mobile'].includes(value);
const isText = (value, limit) => typeof value === 'string' && value.length <= limit && !value.includes('\0');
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

// Each selected format must be a signed canvas export at its native resolution.
function jpeg(value, format, upstream = false) {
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
  return {author:data.author, username:data.username, photos:data.photos.map(({id,title,status,hasMobile,hasDesktop,publishedAt}) => {
    check(validId(id) && typeof title === 'string' && ['pending','published','withdrawn'].includes(status),502);
    return {id,title,status,publishedAt,...(status === 'withdrawn' ? {desktop:null,mobile:null} : urls(id,'mine',hasMobile,hasDesktop))};
  })};
}
function gallery(data, review) {
  check(Array.isArray(data), 502);
  return data.map(({id,title,story,author,portfolio:link,publishedAt,status,hasMobile,hasDesktop}) => {
    check(validId(id) && typeof title === 'string' && typeof author === 'string' &&
      (hasMobile === true || hasDesktop === true) &&
      (review ? ['pending','published'].includes(status) : status === 'published' && Date.parse(publishedAt)<=Date.now()),502);
    return {id,title,story:typeof story === 'string' ? story : '',author,portfolio:portfolio(link),publishedAt,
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
    const imageRequest = op === 'image' || op === 'mine';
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
        isText(p.password,256) && [...p.password].length >= 14 && [...p.password].length <= 128);
    } else if (imageRequest || op === 'preview') {
      check(fields(p,['id','format']) && validId(p.id) && validFormat(p.format));
    } else if (op === 'moderate') {
      check(fields(p,['id','status']) && validId(p.id) && ['published','withdrawn'].includes(p.status));
    } else if (op === 'withdraw') {
      check(fields(p,['id']) && validId(p.id));
    } else if (op === 'submit') {
      check(fields(p,['title','story','portfolio','mobile','desktop','consent']) && p.consent === true &&
        isText(p.title,70) && p.title.trim() && !/[\r\n]/.test(p.title) && isText(p.story,220) &&
        isText(p.portfolio,300) && (!p.portfolio || portfolio(p.portfolio)));
      p = {...p,title:p.title.trim(),story:p.story.trim()};
    } else check(fields(p,[]));

    let auth;
    if (['review','preview','moderate'].includes(op)) {
      auth = req.headers.authorization;
      check(typeof auth === 'string' && /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth),401);
    }
    if (['studio','mine','logout','withdraw','submit'].includes(op)) {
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
    if (op === 'gallery' || op === 'review') return json(gallery(data, op === 'review'));
    if (imageRequest || op === 'preview') {
      const bytes = jpeg(data,p.format,true);
      if (op === 'preview') return json(bytes.toString('base64'));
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
