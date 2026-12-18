/** Instants are epoch milliseconds. checkedAt is optional for calendar calculations. */
export type Headline = {
  id: string;
  topic: 'sea' | 'weather' | 'sun' | 'city' | 'event' | 'sport' | 'watch' | 'discovery' | 'service';
  lines?: string[];
  map?: [number, number];
  action?: string;
  title: string;
  detail: string;
  source: string;
  url: string;
  path: string;
  priority: number;
  expiresAt: number;
  checkedAt?: number;
};
