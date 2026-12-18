import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Bus, Clock3, MoonStar, Search, Ship, TriangleAlert, Waypoints } from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { useLanguage } from '@/contexts/LanguageContext';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { displayDay } from '@/components/outings/calendar';
import { useTransportSchedules } from '@/hooks/useTransportSchedules';
import { trafficDay } from '@/lib/cityCalendar';
import { cityLabels } from '@/lib/transport/labels';
import { busReviewed, ferryReviewed, getTimeRemaining, nightBus } from '@/lib/transport/schedule';
import { busKeys, cityLines, cityPdfs } from '@/data/transport/city';
import sources from '@/data/transport/sources.json';
import routes from '@/data/transport/sailing.json';
import suburbs from '@/data/transport/suburbs.json';
import review from '@/data/transport/review.json';
import './Prijevoz.css';

const modes = [
  { id: 'ferry', title: 'sea', icon: Ship },
  { id: 'city_bus', title: 'bus', icon: Bus },
  { id: 'intercity_bus', title: 'outer', icon: Waypoints },
] as const;
const normalise = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

function Outside({ href, children }: { href: string; children: React.ReactNode }) {
  return <a target="_blank" rel="noopener noreferrer" href={href}>{children}<ArrowUpRight size={16} aria-hidden /></a>;
}

export default function Transport() {
  const { language, t } = useLanguage();
  const l = cityLabels(language);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const { today, tomorrow, hm, todayRows, tomorrowRows, now, todayHoliday, tomorrowHoliday } = useTransportSchedules();
  const day = params.get('dan') === tomorrow ? tomorrow : today;
  const isToday = day === today;
  const holiday = isToday ? todayHoliday : tomorrowHoliday;
  const { id: mode, icon: Icon } = modes.find(item => item.id === params.get('category')) ?? modes[0];
  const sea = mode === 'ferry';
  const city = mode === 'city_bus';
  const outer = mode === 'intercity_bus';
  const key = busKeys.find(id => id === params.get('id')) ?? '2';
  const selection = sea ? '431 · Gaženica → Preko' : city ? key + ' · ' + cityLines[key].name : l('outer');
  const rows = isToday ? todayRows : tomorrowRows;
  const active = rows.filter(r => sea ? r.source === 'preko' : city && r.source === 'city' && r.line_name === key);
  const future = active.filter(row => !isToday || row.departure_time > hm);
  const next = future[0];
  const date = displayDay(day, language, { weekday: 'long', month: 'short', day: 'numeric' });
  const checked = sea ? review.ferryCheckedOn : review.busCheckedOn;
  const reviewed = sea ? ferryReviewed(day) : busReviewed(day);
  const extra = rows.filter(row => row.source === 'db' && (row.type === mode || (sea && row.type === 'catamaran')) &&
    (!isToday || row.departure_time > hm) && (!outer || normalise(row.destination ?? row.line_name).includes(normalise(search))));
  const night = nightBus(day) ? day : isToday && nightBus(tomorrow) ? tomorrow : null;
  const nights = ['00:15', '02:15'].filter(time => night && (night !== today || hm < time));
  const filtered = suburbs.filter(({ label }) => normalise(label).includes(normalise(search)));
  const parameters = (category: string, dan: string, id: string) =>
    category === 'city_bus' ? { category, dan, id } : { category, dan };
  function choose(category = mode, dan = day, id = key) {
    setParams(parameters(category, dan, id), { replace: true });
  }
  const share = [l('departures'), selection, date, next?.departure_time, l('warning')].filter(Boolean).join(' · ');
  return (
    <div className="city-page medium">
      <PageSEO title="Prijevoz Zadar · Trajekti i autobusi | ZadarIQ"
        description="Polasci za Preko iz Gaženice i gradski autobusi sa zadarskog kolodvora. Prigradski vozni redovi, katamarani i izmjene prijevoznika." path="/transport" />
      <CityHeading title={l('departures')} actions={<ShareAction title={selection} text={share} label={l('share')}
        path={'/transport?' + new URLSearchParams(parameters(mode, day, key)).toString()} />} />
      <main className="city-content city-transport tr-page">
        <div className="tr-tools">
          <div className="tr-buttons" role="group" aria-label={t('transport.title')}>
            {modes.map(({ id, title, icon: Symbol }) => <button key={id} aria-pressed={mode === id} onClick={() => choose(id)}>
              <Symbol size={16} aria-hidden />{l(title)}</button>)}
          </div>
          <div className="tr-buttons" role="group" aria-label={l('day')}>
            <button aria-pressed={isToday} onClick={() => choose(mode, today)}>{l('today')}</button>
            <button aria-pressed={!isToday} onClick={() => choose(mode, tomorrow)}>{l('tomorrow')}</button>
          </div>
        </div>
        {params.get('dan') && params.get('dan') < today && <p role="status">{l('expired')}</p>}
        {city && <select className="tr-select" value={key} aria-label={t('transport.selectLine')}
          onChange={e => choose(mode, day, busKeys.find(k => k === e.target.value))}>
          {busKeys.map(id => <option key={id} value={id}>{id} · {cityLines[id].name}</option>)}
        </select>}
        {outer ? <>
          <div className="tr-links">
            <Outside href={sources.regional}>{l('outer')} · Liburnija</Outside>
            <Outside href={sources.station}>{t('transport.intercity')} · {l('stationCity')}</Outside>
            <Outside href={sources.news}>{l('changes')}</Outside>
          </div>
          <label className="tr-search">
            <Search size={19} aria-hidden />
            <input type="search" aria-label={t('transport.searchDestination')} placeholder={t('transport.searchDestination')}
              value={search} onChange={e => setSearch(e.target.value)} />
          </label>
          <p>{date} · {l('warning')}</p>
        </> : <>
          <section className="tr-feature">
            <div className="tr-route">
              <Icon size={28} aria-hidden />
              <strong>{sea ? 'Jadrolinija' : 'Liburnija · ' + l('stationCity')}</strong>
              <span>{date}{holiday && ' · ' + holiday}</span>
            </div>
            <div className="tr-top">
              <h2 className="tr-destination">{selection}</h2>
              <div aria-live="polite">
                {next ? <><b className="tr-clock">{next.departure_time}</b>
                  <p>{isToday ? getTimeRemaining(next.departure_time, now, day) : l('tomorrow')}{next.viaOsljak && ' · ' + l('via')}</p>
                </> : <p>{active.length ? t('transport.noMore') : l('empty')}</p>}
              </div>
            </div>
            {future.length > 1 && <div className="tr-timeline" aria-label={l('upcoming')}>
              {future.slice(1).map(row => <time key={row.id}>{row.departure_time}{row.viaOsljak && '*'}</time>)}
            </div>}
            {future.slice(1).some(row => row.viaOsljak) && <p>* {l('via')}</p>}
            {city && key === '1B' && trafficDay(day, holiday) < 6 && reviewed && <p>{l('school')}</p>}
          </section>
          <div className="tr-links">
            <Outside href={sea ? sources.preko : reviewed ? cityPdfs[key] : sources.city}>
              {l('full')}{city && reviewed && ' · PDF'}</Outside>
            {city && reviewed && <Outside href={sources.city}>Liburnija</Outside>}
            <Outside href={sea ? sources.traffic : sources.news}>{l('changes')}</Outside>
            {city && ['1A', '5A', '5B', '8A'].includes(key) && day <= '2026-12-31' &&
              <Outside href={sources.changes}>{l('stops')}</Outside>}
          </div>
          <p className="tr-fine">{reviewed && displayDay(checked, language, { dateStyle: 'medium' }) + ' · '}{l('warning')}
            {' '}{l('local')} {hm}</p>
        </>}
        {sea && day >= '2026-12-18' && day <= '2026-12-20' && !(day === '2026-12-20' && hm >= '00:30' && isToday) &&
          <div className="tr-callout"><Outside href={sources.advent}><Clock3 size={19} />{l('advent')}</Outside></div>}
        {sea && (day === '2026-12-18' || (day === '2026-12-19' && (!isToday || hm < '09:00'))) &&
          <div className="tr-callout"><Outside href={sources.interruption}><TriangleAlert size={19} />
            401 · {l('disruption')} · 19.12. · Gaženica 09:00
          </Outside></div>}
        {sea && day === '2026-12-24' && <>
          {(!isToday || hm < '13:30') && <div className="tr-callout"><Outside href={sources.brsanj}><Clock3 size={19} />
            435 · Gaženica → Bršanj · 13:30
          </Outside></div>}
          {(!isToday || hm < '17:00') && <div className="tr-callout"><Outside href={sources.ist}><Clock3 size={19} />
            9403 · Zadar → Ist · 17:00
          </Outside></div>}
        </>}
        {!outer && !!nights.length && <div className="tr-callout">
          <Outside href={sources.night}><MoonStar size={20} /><span><b>{l('night')} · {displayDay(night, language)} · {nights.join(' / ')}</b>
            <br />Poluotok (Stari kolodvor) · 12 → Ploča, Novi Bokanjac · 13 → Plovanija, Diklo, Puntamika</span></Outside>
        </div>}
        {!!extra.length && <>
          <h2>{l('upcoming')} · {date}</h2>
          <div className="tr-list">
            {extra.map(row => <div key={row.id}><b>{row.departure_time}</b> {row.line_name} · {row.destination ?? row.route} · {row.carrier}</div>)}
          </div>
        </>}
        {sea && <>
          <div className="tr-tools">
            <h2 className="text-xl font-bold">{l('more')}</h2>
            <div className="tr-links"><Outside href={sources.notices}>Jadrolinija · {l('changes')}</Outside></div>
          </div>
          <div className="tr-list">
            {routes.map(([id, name, url]) => <Outside key={id} href={url}><strong>{id}</strong> {name}</Outside>)}
          </div>
        </>}
        {outer && <div className="tr-list">
          {filtered.map(({ label, url }) => <Outside key={label} href={url}>{label} · PDF</Outside>)}
          {!filtered.length && !extra.length && <p>{l('empty')}</p>}
        </div>}
      </main>
      <Footer />
    </div>
  );
}
