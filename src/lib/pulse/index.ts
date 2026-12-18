export const zones = ['poluotok', 'riva', 'borik', 'visnjik', 'gazenica'] as const;
export type ZoneId = typeof zones[number];
export const levels = ['quiet', 'moderate', 'lively'] as const;
export type Level = typeof levels[number];
export type Report = { zone_id: string; vote_level: string; created_at: string };
export const WINDOW = 60 * 60_000;
export const COOLDOWN = 30 * 60_000;

export function zoneFrom(value: string | null) {
  return zones.find(zone => zone === value);
}

function recent(at: number, now: number) {
  return Number.isFinite(at) && at <= now && now - at < WINDOW;
}

/** Only a set of agreeing reports receives a label. Counts represent reports, not distinct people. */
export function summarise(rows: Report[], now: number) {
  return zones.map(id => {
    const counts = { quiet: 0, moderate: 0, lively: 0 };
    let latest = 0;
    for (const row of rows) {
      if (row.zone_id !== id) continue;
      const at = Date.parse(row.created_at);
      const level = levels.find(value => value === row.vote_level);
      if (!level || !recent(at, now)) continue;
      counts[level]++;
      latest = Math.max(latest, at);
    }
    const total = counts.quiet + counts.moderate + counts.lively;
    const agreement = total > 1 ? levels.find(level => counts[level] === total) : undefined;
    return { id, counts, total, latest, agreement };
  });
}
export type ZonePulse = ReturnType<typeof summarise>[number];

export function nextChange(rows: Report[], now: number) {
  // Wake even without a network response. A hidden tab re-evaluates on visibilitychange.
  const earliest = rows.reduce((time, row) => {
    const at = Date.parse(row.created_at);
    return recent(at, now) ? Math.min(time, at + WINDOW) : time;
  }, now + 30_000);
  return Math.max(1, earliest - now);
}

export const localKey = (id: ZoneId) => 'citypulse_vote_' + id;

export function remaining(sentAt: number, now: number) {
  return sentAt > 0 && sentAt <= now ? Math.max(0, sentAt + COOLDOWN - now) : 0;
}

export function invite(name: string, message: string, id: ZoneId) {
  return { title: name, text: name + ' · ' + message, path: '/puls?zona=' + id };
}
