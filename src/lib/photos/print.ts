import { photoPath } from './collection';

export type PrintChannel = 'whatsapp' | 'email' | 'webshop';
export type PrintOffer = { channel: PrintChannel; contact: string };
export type PrintProfile = Record<PrintChannel, string>;

const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export function normalizePrintContact(channel: PrintChannel, raw: string): string | null {
  if (typeof raw !== 'string' || /[\p{Cc}\u2028\u2029]/u.test(raw)) return null;
  const value = raw.trim();
  if (!value) return null;
  if (channel === 'whatsapp') {
    const digits = value.replace(/[ ()-]/g, '').replace(/^\+/, '');
    return /^[1-9][0-9]{7,14}$/.test(digits) ? '+' + digits : null;
  }
  if (channel === 'email') {
    const [local, host, extra] = value.split('@');
    if (!host || extra !== undefined || value.length > 254 || local.length > 64 ||
      !/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/i.test(local) || !domain.test(host)) return null;
    return local + '@' + host.toLowerCase();
  }
  if (channel !== 'webshop' || !/^https:\/\/[^/@?#\\]+(?:[/?#]|$)/i.test(value)
    || /[\s\\]|%(?![a-f0-9]{2})|%(?:0a|0d)/i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.href.length > 300 ||
      url.hostname.length > 253 || !domain.test(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}

function cleanTitle(title: string) {
  return title.replace(/[\p{Cc}\p{Cs}\u2028\u2029]+/gu, ' ').trim();
}

export function printMessage(title: string, url?: string) {
  const name = cleanTitle(title);
  return [
    'Dobar dan,',
    'zanima me ispis ' + (name ? 'fotografije „' + name + '”' : 'ove fotografije') +
      ' sa ZadarIQ-a.' + (url ? '\n' + url : ''),
    'Možete li mi, molim vas, javiti koje dimenzije nudite i koliko košta ispis u svakoj od njih?',
    'Hvala i lijep pozdrav!',
  ].join('\n\n');
}

// Only an explicit offer on a published work can open a contact channel.
// Never append a studio URL, invitation fragment or private profile to the message.
export function printInquiry(shot: { id: string; title: string; printOffer?: PrintOffer | null }) {
  if (!shot.printOffer) return null;
  const { channel, contact } = shot.printOffer;
  const destination = normalizePrintContact(channel, contact);
  if (!destination) return null;
  const message = printMessage(shot.title, 'https://www.zadariq.city' + photoPath(shot.id));
  let href = destination;
  if (channel === 'whatsapp') {
    href = 'https://wa.me/' + destination.slice(1) + '?text=' + encodeURIComponent(message);
  } else if (channel === 'email') {
    const subject = 'Upit za ispis fotografije „' + cleanTitle(shot.title) + '”';
    href = 'mailto:' + destination.replace(/\+/g, '%2B') + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(message.replace(/\n/g, '\r\n'));
  }
  return { channel, href, message };
}
