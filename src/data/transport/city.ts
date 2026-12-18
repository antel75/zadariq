import pdfs from './city-pdfs.json';

// Public departure facts transcribed from Liburnija's outbound (KOLODVOR) columns.
// Checked 2026-12-18. Temporary changes and conditional school services are separate.
type Line = {
  name: string;
  weekday: string;
  saturday?: string;
  sunday?: string;
};

const weekend = '05:45 06:40 07:50 08:50 09:50 10:50 11:50 12:50 13:40 14:20 15:20 16:20 17:20 18:20 19:20 20:20 21:20 22:20';
const gaženica = '06:00 06:50 07:15 07:35 08:15 09:15 10:15 11:15 11:50 13:15 13:50 14:30 15:15 16:20 17:40 19:05 20:30 21:30 22:45';

export const cityLines: Record<keyof typeof pdfs, Line> = {
  '1A': {
    name: 'Belafuža (Petrići)',
    weekday: '06:15 06:45 07:15 07:45 08:20 09:00 09:40 10:20 11:00 11:40 12:20 13:00 13:40 14:20 15:00 15:40 16:20 17:00 17:40 18:20 19:00 19:45 20:15 21:15 22:15',
    sunday: '06:15 07:15 08:20 09:40 11:00 12:20 13:40 15:00 16:20 17:40 19:00 20:20 21:40',
  },
  '1B': {
    name: 'Dračevac',
    // 13:15 is for school days only. Never suggest it without a school calendar.
    weekday: '05:15 05:45 06:45 07:15 07:45 08:20 09:00 09:40 10:20 11:00 11:40 12:20 12:55 13:40 14:20 15:00 15:40 16:20 17:00 17:40 18:20 19:15 19:45 20:20 20:45 21:45 22:45',
    sunday: '06:45 07:45 09:00 10:20 11:40 13:00 14:20 15:40 17:00 18:20 19:40 21:00 22:20',
  },
  '2': {
    name: 'Poluotok (centar)',
    weekday: '05:45 06:45 07:20 07:45 08:15 08:45 09:15 09:45 10:15 10:45 11:15 11:45 12:15 12:45 13:15 13:45 14:15 14:45 15:15 15:45 16:15 16:45 17:15 17:45 18:15 18:45 19:15 19:45 20:15 20:45 21:15 21:45 22:15',
    sunday: '06:45 07:45 08:45 09:45 10:45 11:45 12:45 13:45 14:45 15:45 16:45 17:45 18:45 19:45 20:45 21:45',
  },
  '3': {
    name: 'Bili brig (Vukovarska)',
    weekday: '05:00 05:45 06:40 07:50 08:50 09:50 10:50 11:50 12:50 13:50 14:50 15:50 16:50 17:50 18:50 19:50 21:20 22:20',
    sunday: weekend,
  },
  '4': {
    name: 'Crno',
    weekday: '06:15 08:15 10:15 12:15 13:15 14:15 15:15 16:15 18:15 19:15 20:15 21:50',
    sunday: '06:15 08:15 10:15 12:15 14:15 16:15 18:15 20:15 22:15',
  },
  '5A': {
    name: 'Puntamika (Borik)',
    weekday: '07:00 07:40 08:20 09:00 09:40 10:20 11:40 12:20 13:00 13:40 14:20 15:00 15:40 16:20 17:40 18:20 19:00 19:40 20:20',
  },
  '5B': {
    name: 'Puntamika (Žmirići)',
    weekday: '07:00 08:20 09:40 10:20 11:40 13:00 14:20 15:40 16:20 17:40 18:20 19:40 20:20',
  },
  '6': {
    name: 'Plovanija (Bili brig)',
    weekday: '08:20 09:20 10:20 11:20 12:20 13:20 14:20 15:20 16:20 17:20 18:20 19:20 20:20',
  },
  '7': {
    name: 'Bokanjac (Novo naselje)',
    weekday: '05:00 05:45 06:40 07:00 07:50 08:20 08:50 09:20 09:50 10:20 10:50 11:20 11:50 12:20 12:50 13:20 13:50 14:20 14:50 15:20 15:50 16:20 16:50 17:20 17:50 18:20 18:50 19:20 19:50 20:20 21:20 22:20',
    sunday: weekend,
  },
  '8A': {
    name: 'Diklo – Puntamika',
    weekday: '05:00 05:45 06:40 07:20 07:50 08:20 08:50 09:20 09:50 10:20 10:50 11:20 11:50 12:20 12:50 13:20 13:50 14:20 14:50 15:20 15:50 16:20 16:50 17:20 17:50 18:20 18:50 19:20 19:50 20:20 21:20 22:20',
    sunday: weekend,
  },
  '8B': {
    name: 'Gradsko groblje',
    weekday: '07:40 08:40 09:40 10:40 11:40 12:40 13:40 14:40 15:40 16:40 17:40 18:40 19:40 21:10',
    sunday: '07:40 08:40 09:40 10:40 13:10 14:10 15:10 16:10 17:10 18:10 19:10 20:10 21:10',
  },
  '9A': {
    name: 'Gaženica (trajektna luka)',
    weekday: '05:40 ' + gaženica,
    saturday: gaženica,
    // Sunday PDF has repeated entries at 09:15 and 11:15.
    sunday: '06:00 06:50 07:15 07:35 09:15 11:15 13:15 13:50 14:30 15:15 16:20 17:40 19:05 20:30 21:30 22:45',
  },
  '9B': { name: 'Gaženica (industrijska zona)', weekday: '05:40 06:45 13:50', sunday: '06:45 13:50' },
  '10': {
    name: 'Bibinje',
    weekday: '05:40 06:45 07:45 08:45 10:45 11:45 12:45 13:45 14:20 14:45 15:45 17:45 18:45 19:45 20:30 21:30 22:20',
    sunday: '07:15 09:15 11:15 13:15 15:15 17:15 19:15 21:15',
  },
  '11A': {
    name: 'Crvene kuće (Supernova)',
    weekday: '07:10 07:45 08:45 10:45 11:45 12:45 13:50 14:45 15:45 16:45 18:45 19:50 20:50',
    saturday: '07:45 08:45 10:45 11:45 12:45 13:50 15:50 17:50 19:15',
  },
  '11B': {
    name: 'Supernova',
    weekday: '07:10 07:45 08:45 09:45 10:45 11:45 12:45 13:50 14:45 15:45 16:45 17:45 18:45 19:50 20:50',
    sunday: '07:45 08:45 09:45 10:45 11:45 12:45 13:50 15:50 17:50 19:15',
  },
};

export type LineId = keyof typeof cityLines;
export const busKeys = (Object.keys(cityLines) as LineId[]).sort((a, b) => a.localeCompare(b, 'hr', { numeric: true }));

export function departuresFor(line: LineId, weekday: number) {
  const entry = cityLines[line];
  const times = weekday === 6 ? entry.saturday ?? entry.sunday : weekday === 7 ? entry.sunday : entry.weekday;
  return times ? times.split(' ') : [];
}

export const cityPdfs: Record<LineId, string> = pdfs;
