export type WatchPick = {
  id: string;
  title: string;
  format: 'film' | 'series' | 'cinema';
  platform: string;
  url: string;
  minutes: number;
  year: number;
  genre: string;
  mood: 'lagano' | 'napeto' | 'zajedno' | 'drugacije';
  hook: string;
  why: string;
  skip: string;
  checkedOn: string;
  until: string;
  showing?: string;
  feature?: { day: string; title: string };
  note?: string;
};
