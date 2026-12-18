// Match only carrier notices that name today's local service. A timetable or
// a nationwide notice title alone says nothing about a specific departure.
const localDay = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Zagreb', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const zagrebDay = date => localDay.format(date);
export const kriloUrl = 'https://krilo.hr/hr/news';
export const trafficUrl = 'https://www.jadrolinija.hr/hr/obavijesti/stanje-u-prometu/';
const dated = /\b(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\b/;

function dayIn(value) {
  const found = value.match(dated);
  return found && [found[3], found[2].padStart(2, '0'), found[1].padStart(2, '0')].join('-');
}

function plain(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&[nm]dash;|&#821[12];|[—–]/g, '-').replace(/\s+/g, ' ').trim();
}

export function kriloCancellations(html, day) {
  if (!/<h1\b[^>]*>\s*Novosti\s*<\/h1>/i.test(html)) throw Error('Krilo layout');
  const results = new Map();
  for (const [, slug, content] of html.matchAll(/<a\b[^>]*href="\/hr\/news\/(captain-cancel-\d{10,16})"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = plain(content.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? content);
    const match = title.match(/^Krilo[\p{L}\d ]* - (Zadar|Pula) - (Zadar|Pula): Otkazan polazak ([01]\d:\d\d|2[0-3]:\d\d) \d{1,2}\.\d{1,2}\.\d{4}\.?$/u);
    if (!match || match[1] === match[2] || dayIn(title) !== day || +match[3].slice(-2) >= 60) continue;
    const [, from, to, time] = match;
    results.set(from + time, { carrier: 'Krilo', slug, from, to, time });
  }
  return [...results.values()];
}

export function dailyBulletin(html, day) {
  if (!/<title>Stanje u prometu \| Jadrolinija<\/title>/i.test(html)) throw Error('Jadrolinija layout');
  for (const [, slug, card] of html.matchAll(/<a\s+href="https:\/\/www\.jadrolinija\.hr\/hr\/novost\/(linije-u-prekidu[a-z0-9-]{0,80})"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = card.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1];
    if (title && dayIn(plain(title)) === day) return slug;
  }
}

export function jadrolinijaChanges(html, day, slug) {
  const heading = plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
  const article = html.match(/<div class="wysiwyg">([\s\S]*?)<\/div>/i)?.[1];
  if (!article || !/^Linije u prekidu/i.test(heading) || dayIn(heading) !== day) throw Error('Unknown bulletin');
  const tomorrow = new Date(Date.parse(day + 'T12:00Z') + 86400000).toISOString().slice(0, 10);
  const results = [];
  let local = false;
  for (const raw of article.split(/<\/(?:p|li)>|<br\s*\/?>/i)) {
    const text = plain(raw);
    if (/okružje/i.test(text)) {
      local = /^Zadarsko okružje\s*:?$/i.test(text);
      continue;
    }
    if (!local || !/\b(Zadar|Gaženica)\b/i.test(text) || text.length > 420) continue;
    // Keep an affected leg separate from an interruption of the whole line.
    const interruption = text.match(/^-?\s*(Trajektn?a|Katamaranska|Brodska) linija (\d{3,4}) ([\p{L}\d /()\-]+?) u prekidu\.?\s*(.*)$/iu);
    if (!interruption) continue;
    const [, , line, route, rest] = interruption;
    if (!/\b(Zadar|Gaženica)\b/i.test(route) || !route.includes('-') || route.length > 125 ||
        /\b(nije|ne|biti|više|polask|samo|od|do|zbog|privremeno|dijelu|linij|osim|povrat|ponovno|danas|sutra)/i.test(route)) continue;
    const row = { carrier: 'Jadrolinija', slug, line, route: route.replace(/\s*-\s*/g, ' – ') };
    if (rest) {
      const change = rest.match(/^Linija će se održati [^\d.]{0,85}(\d{1,2}\.\d{1,2}\.\d{4}\.?) sa? polaskom u ((?:[01]\d|2[0-3]):[0-5]\d) sati iz luke Zadar\/Gaženica\.?$/i);
      if (!change || dayIn(change[1]) !== tomorrow) continue;
      row.replacement = { day: tomorrow, time: change[2] };
    }
    results.push(row);
  }
  return results;
}
