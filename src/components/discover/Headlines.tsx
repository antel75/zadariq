import { useQuery } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowUpRight, ArrowRight, BusFront, ChevronRight, CalendarHeart, Sun, Trophy, Ship, CloudSun, X, Clapperboard, Sparkles, HeartPulse, MapPin,
} from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ShareAction } from '@/components/ShareAction';
import { useLocalWarnings, useWeather } from '@/hooks/useWeather';
import { checkedEvents } from '@/data/events';
import { zagrebDate } from '@/lib/radar/calendar';
import { adventHeadlines } from '@/lib/headlines/advent';
import { editorialHeadlines } from '@/lib/headlines/editorial';
import { loadSailings, sailingHeadlines } from '@/lib/headlines/sailings';
import { loadSports, sportHeadlines } from '@/lib/headlines/sport';
import { sunHeadlines } from '@/lib/headlines/sun';
import { weatherHeadlines } from '@/lib/headlines/weather';
import { watchHeadlines } from '@/lib/watch/guide';
import { freeEvent, nightHeadlines, selectHeadlines } from '@/lib/headlines/select';
import type { Headline } from '@/lib/headlines/types';
import './Headlines.css';

const topics = {
  discovery: [Sparkles, 'Vrijedi otkriti', 'Pogledaj detalje'],
  service: [HeartPulse, 'Dobro je znati', 'Saznaj više'],
  sea: [Ship, 'Plovidba', 'Red plovidbe'],
  weather: [CloudSun, 'Vrijeme', 'Prognoza po satima'],
  sport: [Trophy, 'Sport', 'Gradski vodič'],
  event: [CalendarHeart, 'Događanja', 'Otvori događanje'],
  sun: [Sun, 'Sunce nad Zadrom', 'Izlazak i zalazak'],
  city: [BusFront, 'Po gradu', 'Pogledaj polaske'],
  watch: [Clapperboard, 'Za večeras', 'Pogledaj preporuku'],
} as const;
const date = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', weekday: 'long', month: 'long', day: 'numeric' });
const time = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit' });

function useSelection() {
  const { data: forecast, loading } = useWeather();
  const warnings = useLocalWarnings('hr');
  // Use the actual instant of each render as well as the clock tick. A result
  // can arrive after the tick, especially when returning to a sleeping tab.
  const now = new Date();
  const day = zagrebDate(now);
  const ships = useQuery({
    queryKey: ['sailings', day], queryFn: ({ signal }) => loadSailings(signal),
    refetchInterval: 300_000, staleTime: 120_000, retry: 1,
  });
  const sport = useQuery({
    queryKey: ['derbies', day], queryFn: ({ signal }) => loadSports(signal),
    refetchInterval: 120_000, staleTime: 60_000, retry: 1,
  });
  const advent = adventHeadlines(now);
  const { top, all } = selectHeadlines([
    ...editorialHeadlines(now),
    ...sailingHeadlines(ships.data, now), ...weatherHeadlines({ forecast, ...warnings }, now),
    ...sportHeadlines(sport.data, now), ...sunHeadlines(now), ...nightHeadlines(now), ...watchHeadlines(now),
    ...(advent.length ? advent : freeEvent(checkedEvents, now)),
  ], now);
  return { top, all, now, loading: ships.isLoading || sport.isLoading || loading || warnings.loading };
}

function category(item: Headline) {
  if (item.id.startsWith('advent-')) return item.priority === 67 ? 'Advent na izletu' : 'Advent';
  return topics[item.topic][1];
}

function Heading({ item, count, open }: { item: Headline; count: number; open: (id: string) => void }) {
  const [Icon] = topics[item.topic];
  return <button type="button" className="iq-brief-row" data-topic={item.topic}
    data-important={item.priority >= 90 || undefined} onClick={() => open(item.id)}>
    <span className="iq-brief-icon"><Icon size={20} aria-hidden /></span>
    <span>
      <span className="iq-brief-subject">{category(item)}
        {count > 1 && <span>+{count - 1}</span>}
      </span>
      <strong>{item.title}</strong>
    </span>
    <ChevronRight className="iq-brief-arrow" size={17} aria-hidden />
  </button>;
}

function Story({ item, now }: { item: Headline; now: Date }) {
  const [Icon, , linkText] = topics[item.topic];
  const editorial = item.topic === 'discovery' || item.topic === 'service';
  const stamp = item.checkedAt && zagrebDate(new Date(item.checkedAt)) === zagrebDate(now)
    ? 'Danas u ' + time.format(item.checkedAt)
    : item.checkedAt ? date.format(item.checkedAt) + ' u ' + time.format(item.checkedAt) : null;
  return <section className="iq-brief-story" data-topic={item.topic}>
    <div className="iq-brief-story-meta"><Icon size={17} aria-hidden />{category(item)}
      {stamp && <small>Provjereno · {stamp}</small>}
    </div>
    <h3>{item.title}</h3>
    <p>{item.detail}</p>
    {item.lines && <ul className="iq-brief-lines">{item.lines.map(line => <li key={line}>{line}</li>)}</ul>}
    <a className="iq-brief-source" href={item.url} target="_blank" rel="noopener noreferrer">
      {item.source} <ArrowUpRight size={15} aria-hidden />
    </a>
    <div className="iq-brief-options">
      {item.map ? <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.map.join(','))}
        target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden /> Otvori na karti</a>
        : item.path && <Link to={item.path}>{item.action || linkText} <ArrowRight size={15} aria-hidden /></Link>}
      <ShareAction path={item.path === '/emergency#avd' ? item.path : '/?naslov=' + item.id} title={item.title}
        text={[editorial ? 'ZadarIQ' : date.format(now) + ' · ZadarIQ', item.title, item.detail, ...(item.lines || [])].join('\n')} />
    </div>
  </section>;
}

export default function Headlines() {
  const { top, all, now, loading } = useSelection();
  const [params, setParams] = useSearchParams();
  const id = params.get('naslov');
  const selected = all.find(item => item.id === id);
  const showAll = id === 'svi';
  const items = showAll ? all : selected ? [selected, ...all.filter(item =>
    item.id !== id && item.topic === selected.topic)] : [];
  function open(value?: string) {
    const updated = new URLSearchParams(params);
    if (value) updated.set('naslov', value);
    else updated.delete('naslov');
    setParams(updated, { replace: true });
  }
  const row = (item: Headline) => <Heading key={item.id} item={item}
    count={all.filter(h => h.topic === item.topic).length} open={open} />;
  const urgent = top[0]?.priority >= 90;
  return <>
    {urgent && <div className="iq-brief-mobile">{row(top[0])}</div>}
    {!!top.length && <section aria-labelledby="iq-brief-title" className="iq-brief" data-urgent={urgent || undefined}>
      <div className="iq-brief-top">
        <h2 id="iq-brief-title">Zadar danas<span>.</span></h2>
        <button type="button" onClick={() => open('svi')}>Sve ({all.length}) <ArrowRight size={15} aria-hidden /></button>
      </div>
      <div className="iq-brief-list">{top.map(row)}</div>
    </section>}
    {!!id && <Dialog open onOpenChange={state => { if (!state) open(); }}>
      <DialogContent className="iq-panel iq-brief-dialog">
        <div>
          <DialogTitle className="iq-panel-title">Zadar danas</DialogTitle>
          <DialogDescription>{date.format(now)}</DialogDescription>
        </div>
        <DialogClose aria-label="Zatvori" className="iq-exit iq-round"><X size={20} /></DialogClose>
        {items.length > 0 ? items.map(item => <Story key={item.id} item={item} now={now} />)
          : <p role="status">{loading ? 'Provjeravam izvore…' : showAll
            ? 'Trenutačno nema izdvojenih naslova.' : 'Ovaj naslov više nije aktualan ili ga trenutačno ne možemo potvrditi.'}</p>}
        {!showAll && all.length > items.length &&
          <button type="button" className="iq-btn iq-outline" onClick={() => open('svi')}>Svi današnji naslovi <ArrowRight size={16} /></button>}
        <Link className="iq-brief-more" to="/danas">Cijeli dnevni pregled <ArrowRight size={15} /></Link>
      </DialogContent>
    </Dialog>}
  </>;
}
