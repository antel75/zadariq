import records from '../../data/izdvojeno.json' with { type: 'json' };
import { avdLocations } from '../../data/avd.ts';
import { zagrebDate } from '../radar/calendar.ts';
import type { Headline } from './types.ts';

export type EditorialPick = {
  id: string;
  topic: 'discovery' | 'service';
  title: string;
  detail: string;
  source: string;
  url: string;
  checkedAt: string;
  expiresAt: string;
  schedule?: [string, string][];
  map?: [number, number];
  path?: string;
};

export const editorialPicks = records as EditorialPick[];

export function editorialHeadlines(now: Date, items = editorialPicks): Headline[] {
  const day = zagrebDate(now);
  return items.flatMap(pick => {
    const { checkedAt, expiresAt, schedule, map, path, ...data } = pick;
    const checked = Date.parse(checkedAt);
    const expiry = Date.parse(expiresAt);
    if (!(checked <= +now && +now < expiry)) return [];
    const lines = schedule?.filter(([date]) => date >= day).map(([, line]) => line);
    if (schedule && !lines?.length) return [];
    const isAvd = path === '/emergency#avd';
    return [{
      ...data, checkedAt: checked, expiresAt: expiry, priority: pick.topic === 'discovery' ? 89 : 87,
      lines: isAvd ? avdLocations.hr : lines,
      path: path || '', map, action: isAvd ? 'Lokacije i hitni brojevi' : undefined,
    }];
  });
}
