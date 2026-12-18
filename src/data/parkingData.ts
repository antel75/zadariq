import { cityTime, publicHoliday, weekday } from '@/lib/cityCalendar';

// Parking data scraped from oil.hr — Zadar parking zones and pricing

export interface ParkingZone {
  id: string;
  name: string;
  smsCode: string;
  winter: { eurPerHour: number; eurPerDay: number | null };
  summer: { eurPerHour: number; eurPerDay: number | null };
  peakSummer: { eurPerHour: number; eurPerDay: number | null }; // 15.6-31.8
  note?: string;
}

export interface ParkingNotice {
  id: string;
  titleKey: string;
  descKey: string;
  validFrom?: string;
  validUntil?: string;
}

export const parkingZones: ParkingZone[] = [
  {
    id: 'zona-0',
    name: 'Zona 0',
    smsCode: '708239',
    winter: { eurPerHour: 0.80, eurPerDay: null },
    summer: { eurPerHour: 0.80, eurPerDay: null },
    peakSummer: { eurPerHour: 1.60, eurPerDay: null },
    note: 'MAX 1h — rezervirano za stanare poluotoka',
  },
  {
    id: 'zona-1',
    name: 'Zona 1',
    smsCode: '708231',
    winter: { eurPerHour: 0.80, eurPerDay: 6.40 },
    summer: { eurPerHour: 0.80, eurPerDay: 11.20 },
    peakSummer: { eurPerHour: 1.60, eurPerDay: 22.40 },
  },
  {
    id: 'zona-2',
    name: 'Zona 2',
    smsCode: '708232',
    winter: { eurPerHour: 0.50, eurPerDay: 4.00 },
    summer: { eurPerHour: 0.50, eurPerDay: 7.00 },
    peakSummer: { eurPerHour: 1.30, eurPerDay: 18.20 },
  },
  {
    id: 'zona-3',
    name: 'Zona 3',
    smsCode: '708233',
    winter: { eurPerHour: 0.40, eurPerDay: 3.20 },
    summer: { eurPerHour: 0.40, eurPerDay: 5.60 },
    peakSummer: { eurPerHour: 0.40, eurPerDay: 5.60 },
  },
  {
    id: 'zona-4',
    name: 'Zona 4',
    smsCode: '708234',
    winter: { eurPerHour: 0.30, eurPerDay: 2.40 },
    summer: { eurPerHour: 0.30, eurPerDay: 4.20 },
    peakSummer: { eurPerHour: 0.30, eurPerDay: 4.20 },
  },
  {
    id: 'kolodvor',
    name: 'Kolodvor',
    smsCode: '702301',
    winter: { eurPerHour: 0.50, eurPerDay: null },
    summer: { eurPerHour: 0.50, eurPerDay: null },
    peakSummer: { eurPerHour: 0.50, eurPerDay: null },
    note: '1. sat besplatan',
  },
  {
    id: 'petrcane',
    name: 'Petrčane',
    smsCode: '708230',
    winter: { eurPerHour: 0, eurPerDay: 0 },
    summer: { eurPerHour: 0, eurPerDay: 0 },
    peakSummer: { eurPerHour: 0.30, eurPerDay: 4.20 },
  },
];

export type ParkingRegime = 'winter' | 'summer' | 'peakSummer';
export type ParkingStatus = 'free' | 'paid';

export function parkingRegime(day: string): ParkingRegime {
  const date = day.slice(5);
  if (date >= '06-15' && date <= '08-31') return 'peakSummer';
  return date >= '05-01' && date <= '09-30' ? 'summer' : 'winter';
}

export function getCurrentRegime(date = new Date()) {
  return parkingRegime(cityTime(date).day);
}

/** Published charging period. Availability of a space is not known. */
export function parkingAt(zone: string, day: string, hm: string, extraHoliday = false) {
  const regime = parkingRegime(day);
  const dow = weekday(day);
  const holiday = extraHoliday || !!publicHoliday(day);
  let from = '08:00';
  let until = '22:00';
  if (zone === 'zona-0') {
    from = '00:00';
    until = '24:00';
  } else if (zone !== 'kolodvor' && regime !== 'peakSummer') {
    if (zone === 'petrcane' || dow === 7 || holiday) {
      return { paid: false, hours: null, from: null, until: null };
    }
    if (regime === 'winter') until = dow === 6 ? '14:00' : '16:00';
  }
  return { paid: hm >= from && hm < until, hours: from + '–' + until, from, until };
}

export function getParkingStatus(date = new Date(), isHoliday = false): ParkingStatus {
  const { day, hm } = cityTime(date);
  return parkingAt('zona-1', day, hm, isHoliday).paid ? 'paid' : 'free';
}

export function getParkingHoursLabel(date = new Date(), isHoliday = false) {
  const { day, hm } = cityTime(date);
  return parkingAt('zona-1', day, hm, isHoliday).hours ||
    (isHoliday || publicHoliday(day) ? 'Besplatno (blagdan)' : 'Besplatno nedjeljom');
}

export function getRegimeLabel(regime: ParkingRegime): Record<string, string> {
  switch (regime) {
    case 'winter': return { hr: 'Zimski režim', en: 'Winter regime', de: 'Winterregelung', it: 'Regime invernale' };
    case 'summer': return { hr: 'Ljetni režim', en: 'Summer regime', de: 'Sommerregelung', it: 'Regime estivo' };
    case 'peakSummer': return { hr: 'Ljetni režim (vrh)', en: 'Peak summer', de: 'Hochsommer', it: 'Alta stagione' };
  }
}
