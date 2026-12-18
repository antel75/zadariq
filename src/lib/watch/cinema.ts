import { zagrebDate } from '@/lib/radar/calendar';
import { cityTime } from '@/lib/cityCalendar';
import type { WatchPick } from './types';

type CinemaEntry = Omit<WatchPick, 'showing' | 'until' | 'checkedOn' | 'format'> & {
  dates: string[];
  time: string;
};

// A selection from the venue's programme, never a weekly recurrence rule.
// Each date here has the same hall, format and time for that title.
const dates = ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'];
const checkedOn = '2026-12-18';
const cineStar = 'https://cinestarcinemas.hr/zadar-city-galleria/';
const zona = 'https://www.kino-zona.com/filmovi/';

const selection: CinemaEntry[] = [
  {
    id: 'cs-fockeri', title: 'Dozvola za nove Fockere', year: 2026,
    platform: 'CineStar Zadar', url: cineStar + 'dozvola-za-nove-fockere/6559',
    minutes: 106, genre: 'Komedija', mood: 'lagano',
    hook: 'Znaš onaj ručak na kojem baš svi imaju mišljenje o tvojoj vezi?',
    why: 'Ben Stiller opet mora impresionirati Roberta De Nira. Povedi nekoga tko se još sjeća prvog susreta s tvojima.',
    skip: 'Ako se na tuđu neugodu radije sakriješ iza jastuka.',
    dates, time: '18:00', note: 'City Galleria · Dvorana 4 · Titlovi · Iznad 12 godina',
  },
  {
    id: 'cs-osvetnici', title: 'Osvetnici – Uspon Doktora Dooma', year: 2026,
    platform: 'CineStar Zadar', url: cineStar + 'osvetnici-uspon-doktora-dooma/6517',
    minutes: 150, genre: 'SF spektakl', mood: 'napeto',
    hook: 'Tri svemira, jedna dvorana i onaj prijatelj koji zna tko je tko.',
    why: 'Ako ste se godinama dogovarali za svaki novi Marvel, evo povoda da opet sjednete u isti red.',
    skip: 'Ako ti se večeras ne raspetljavaju paralelni svemiri.',
    dates, time: '20:15', note: 'City Galleria · Dvorana 4 · Titlovi · Iznad 12 godina · Treperava svjetla',
  },
  {
    id: 'cs-angry-birds-3', title: 'Angry Birds film 3', year: 2026,
    platform: 'CineStar Zadar', url: cineStar + 'angry-birds-film-3/6578',
    minutes: 98, genre: 'Animirani film', mood: 'zajedno',
    hook: 'Što je teže, spasiti svijet ili prvi put postati tata?',
    why: 'Djeca prate avanturu bez čitanja titlova, a roditelji se mogu prepoznati u jednoj vrlo umornoj ptici.',
    skip: 'Ako tražite miran crtić za uspavljivanje.',
    dates: dates.slice(1), time: '16:00', note: 'City Galleria · Dvorana 4 · Sinkronizirano · Pretpremijera',
  },
  {
    id: 'kz-hajka', title: 'Hajka', year: 2026,
    platform: 'Kino Zona', url: zona + 'hajka',
    minutes: 98, genre: 'Kriminalistička komedija', mood: 'lagano',
    hook: 'Marta zna što s medvjedom. Malo je teže kad se u istragu uključi bivši muž.',
    why: 'Božić u Gorskom kotaru, lokalni lovci i sumnjiva posla. Probajte pogoditi rasplet prije nego što se upale svjetla.',
    skip: 'Ako ti je za Božić draža romantika od istrage.',
    dates: ['2026-12-22'], time: '20:00', note: 'Providurova palača · Polivalentna dvorana',
  },
  {
    id: 'kz-dina-3', title: 'Dina – treći dio', year: 2026,
    platform: 'Kino Zona', url: zona + 'dina-treci-dio',
    minutes: 150, genre: 'Znanstvena fantastika', mood: 'drugacije',
    hook: 'Od prošlog poglavlja prošlo je sedamnaest godina. Što je vlast učinila Paulu?',
    why: 'Završi trilogiju u palači na Poluotoku. Na putu kući imat ćete o čemu raspravljati ako još navijate za Paula.',
    skip: 'Ako nisi gledao prva dva dijela i želiš krenuti od početka.',
    dates: ['2026-12-23'], time: '20:30', note: 'Providurova palača · Polivalentna dvorana',
  },
];

// Reject missing or ambiguous clock times at the DST boundary.
function screening(day: string, time: string) {
  const slots = ['+01:00', '+02:00'].map(offset => day + 'T' + time + ':00' + offset).filter(stamp => {
    const instant = new Date(stamp);
    if (!Number.isFinite(instant.getTime())) return false;
    const local = cityTime(instant);
    return local.day === day && local.hm === time;
  });
  return slots.length === 1 ? slots[0] : null;
}

export function cinemaPicks(now: Date, allDates = false): WatchPick[] {
  if (!Number.isFinite(now.getTime()) || zagrebDate(now) < checkedOn) return [];
  const picks: WatchPick[] = [];
  for (const { dates, time, ...film } of selection) {
    for (const until of dates) {
      const showing = screening(until, time);
      if (!showing || Date.parse(showing) <= now.getTime()) continue;
      picks.push({ ...film, id: film.id + '-' + until, format: 'cinema', checkedOn, until, showing });
      if (!allDates) break;
    }
  }
  return picks.sort((a, b) => Date.parse(a.showing) - Date.parse(b.showing));
}
