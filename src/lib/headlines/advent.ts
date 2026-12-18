import { checkedEvents } from '@/data/events';
import { eventPath, type CityEvent } from '@/lib/events/calendar';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import type { Headline } from './types';

// The first viable idea for each date wins. Times, places, availability and
// links come from the same reviewed record that opens in the calendar.
type Idea = [id: string, title: string, note?: string];
const daily: Idea[] = [
  ['pips-chips-videoclips-20261218', 'Pipsi na zadarskoj pijaci', 'Nađite se kod pozornice Božićnog gramofona.'],
  ['ragazzi-miach-20261218', 'Zadarski Ragazzi i Miach na istoj pozornici'],
  ['subota-dobrih-djela-u-poratu-20261219', 'Od svake pizze u Poratu 2 € idu Domu sv. Frane', 'Uz gitaru pjeva Ena Nimčević.'],
  ['luky-20261219', 'Luky stiže na Poluotok', 'Ove je godine nakon 13 godina diskografske stanke objavio EP „Grad pored luke”.'],
  ['kviz-sam-u-kuci-20261220', 'Tko iz ekipe zna „Sam u kući” napamet?', 'Na Forumu je filmski kviz. Prije dolaska provjeri mjesta u prijavnici.'],
  ['glazbeni-kviz-uz-dj-antu-dujica-20261221', 'Prepoznaješ plesne hitove iz prvih taktova?', 'DJ Ante Dujić vodi glazbeni kviz na tržnici.'],
  ['lucija-grabovac-christmas-atmosphere-20261222', 'Božićne pjesme na trgu uz Zadranku Luciju Grabovac'],
  ['klapa-munita-20261223', 'Klapa Munita na trgu uoči Badnjaka'],
  ['grupa-vista-20261224', 'Badnja kava uz svirku grupe Vista'],
  ['klapa-niko-20261225', 'Nakon božićnog ručka na Poluotok uz klapu Niko'],
  ['bozicna-biciklijada-zadar-vir-2026', 'Biciklom do Vira, a za povratak imaš prijevoz', 'Prijave na startu od 10:15. Organizator najavljuje ručak i povratak s biciklima u 14:30.'],
  ['miroslav-skoro-20261226', 'Na Stipanje Miroslav Škoro pjeva na Forumu'],
  ['zadar-christmas-run-20261227', 'Navijaj na Muraju za kraj božićne utrke', 'Pet kilometara od Borika do Muraja. Satnica se odnosi na start.'],
  ['sibenik-luky-2026', 'Propustio si Lukyja u Zadru? Evo ga u Šibeniku'],
  ['sibenik-vesna-pisarovic-2026', 'Vesna Pisarović pjeva u šibenskom parku'],
  ['sibenik-opca-opasnost-2026', 'Opća opasnost u šibenskom parku'],
  ['bluvinil-20261230', 'Zagrijavanje za doček uz BluVinil na pijaci'],
  ['djecji-docek-nove-godine-20261231', 'Dječji doček bez čekanja ponoći', 'Na pijaci se spremaju dječja diskoteka i nastupi malih talenata.'],
  ['nina-badric-crodance-20261231', 'Doček uz Ninu Badrić i povratak u devedesete', 'Na Big CroDance Partyju najavljeni su i ET, Senna M i Alka Vuica.'],
  ['023-band-20270101', 'Prva večer nove godine uz 023 Band na pijaci'],
  ['letu-stuke-20270102', 'Letu Štuke za kraj zadarskog Adventa'],
];

const trips: Idea[] = [
  ['knin-aerodrom-20261219', 'U Knin na led pa na koncert Aerodroma', 'Ulaz na klizalište je besplatan. Prije puta provjeri termine klizanja.'],
  ['sibenik-tbf-2026', 'TBF u šibenskom parku pod lampicama'],
  ['sibenik-pavel-u-podne-2026', 'Pavel u podne, pa na ručak u Šibenik'],
  ['knin-vatra-20261226', 'Na led pa na Vatru u Kninu', 'Ulaz na klizalište je besplatan. Satnica je za koncert Vatre.'],
  ['bozic-uz-crvenu-jabuku-2026', 'Božić uz Crvenu jabuku na Viru', 'U programu su i klapa Puntadura te Virske mažoretkinje.'],
  ['sibenik-luky-2026', 'Luky u šibenskom parku'],
  ['sibenik-jurica-paden-i-aerodrom-2027', 'Jurica Pađen i Aerodrom u podne u Šibeniku'],
  ['sibenik-godfathers-ac-dc-tribute-2027', 'Godfathers sviraju AC/DC u Šibeniku'],
];

function source(e: CityEvent) {
  const host = new URL(e.website_url).hostname;
  return ({
    'zadar.travel': 'TZ grada Zadra',
    'adventurasibenik.hr': 'Adventura Šibenik',
    'advent.knin.hr': 'Advent u Kninu',
    'www.runzadar.com': 'Run Zadar',
    'www.vir.hr': 'Općina Vir',
    'zadarskilist.novilist.hr': 'Zadarski list',
  })[host] ?? host;
}

export function adventHeadlines(now: Date): Headline[] {
  const today = zagrebDate(now);
  if (today < '2026-12-18' || today > '2027-01-02') return [];
  const tomorrow = addDays(today, 1);
  // Only for this specific winter edition. All its events are in CET.
  const midnight = Date.parse(tomorrow + 'T00:00+01:00');
  const byId = new Map(checkedEvents.map(e => [e.id, e]));
  function choose(picks: Idea[], priority: number, date?: string, skip?: string): Headline | undefined {
    for (const [id, title, note] of picks) {
      const e = byId.get(id);
      if (!e?.advent || e.soldOut || !e.checkedOn || e.checkedOn > today ||
          !e.website_url?.startsWith('https://') || !e.time || !e.venue || skip === 'advent-' + id) continue;
      const day = e.event_date_from;
      if (date ? day !== date : day !== today && day !== tomorrow) continue;
      const travel = e.region !== 'zadar';
      const start = Date.parse(day + 'T' + e.time + '+01:00');
      const cutoff = start - (travel ? 90 : 0) * 60_000;
      if (!Number.isFinite(cutoff) || cutoff <= now.getTime()) continue;
      const place = e.region === 'sibenik' ? 'Šibenik' : travel ? e.location : 'Zadar';
      const when = day === today ? 'Danas' : 'Sutra';
      const label = Number(day.slice(-2)) + '. ' + Number(day.slice(5, 7)) + '.';
      return {
        id: 'advent-' + id, topic: 'event', title,
        detail: [`${when}, ${label} u ${e.time} · ${e.venue}, ${place}.`, note].filter(Boolean).join(' '),
        priority, expiresAt: Math.min(cutoff, midnight),
        source: source(e), url: e.website_url, path: eventPath(e),
      };
    }
  }
  const lead = choose(daily, 74, today) ?? choose(daily, 69, tomorrow);
  const extra = choose(trips, 67, undefined, lead?.id);
  return [lead, extra].filter((h): h is Headline => !!h);
}
