const publicOrigin = 'https://www.zadariq.city';

// Share only public resources. Never copy a preview token, login fragment or GPS position.
export function publicShareUrl(path: string) {
  const target = new URL('/', publicOrigin);
  try {
    const source = new URL(path, publicOrigin);
    if (source.origin !== publicOrigin || /^\/(?:admin|owner|reset-password|email-confirmed|\.lovable|autori\/prijava)(?:\/|$)/i.test(source.pathname)) return target.href;
    target.pathname = source.pathname;
    const year = source.searchParams.get('godina');
    if (/^\/autori\/?$/.test(source.pathname) && year && /^\d{4}$/.test(year)) target.searchParams.set('godina', year);
    const allowed = ['layer','date','dan','event','category','mjesto','id','tjedan','sat','zona','stanice','ean','plan','sluzbeno','lokal','izlet','region','lokacija','view','mjesec','naslov'];
    for (const key of allowed) {
      const value = source.searchParams.get(key);
      if (value && /^[a-zA-Z0-9._:,-]{1,125}$/.test(value)) target.searchParams.set(key, value);
    }
    if (/^#[a-zA-Z0-9_-]+$/.test(source.hash)) target.hash = source.hash;
  } catch { return target.href; }
  return target.href;
}
