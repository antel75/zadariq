import { useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight, Droplet, Droplets, LoaderCircle, RefreshCw, Sunrise, Sunset,
  SunMedium, TriangleAlert, Waves, Wind, type LucideIcon,
} from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { displayDay } from '@/components/outings/calendar';
import { HourStrip } from '@/components/weather/HourStrip';
import { Planner } from '@/components/weather/Planner';
import { Panorama, SkyIcon } from '@/components/weather/Sky';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLocalWarnings, useSeaTemperature, useWeather } from '@/hooks/useWeather';
import { DHMZ } from '@/lib/weather/dhmz';
import { weatherLabels } from '@/lib/weather/labels';
import { type ForecastDay, type WeatherData, clockAt, compass, condition, dateAt, showRisk } from '@/lib/weather/forecast';
import { advice } from '@/lib/weather/outing';
import '@/components/weather/Weather.css';

function Metric({ Icon, label, value }: { Icon: LucideIcon; label: string; value: string }) {
  return <div><dt><Icon size={17} aria-hidden />{label}</dt><dd>{value}</dd></div>;
}

function format(n: number | null, unit: string, language: string) {
  return n == null ? '—' : n.toLocaleString(language) + unit;
}

function Forecast({ data, day, note }: { data: WeatherData; day: ForecastDay; note: string | null }) {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const today = day === data.days[0];
  const code = today ? data.weatherCode : day.code;
  const daylight = !today || data.isDay;
  const date = displayDay(day.date, language, { weekday: 'long', day: 'numeric', month: 'long' });
  const direction = data.windKmh ? compass(data.windDirection, language) : '';
  const probability = today ? data.precipitationProbability : day.probability;
  return (
    <section className="wx-lead">
      <div className={'wx-sky' + (!daylight ? ' wx-night' : code >= 3 ? ' wx-grey' : '')}>
        <Panorama code={code} daylight={daylight} />
        <div className="wx-words">
          <time dateTime={day.date}>{date}</time>
          <h2>{today ? data.tempC + '°' : format(day.high, '°', language)}
            <small>{t(condition(code, daylight))}</small>
          </h2>
          <div className="wx-extra">
            {today && data.feels != null && <span>{t('feels')} {data.feels}°</span>}
            <span>↓ {format(day.low, '°', language)}</span>
            {today && <span>↑ {format(day.high, '°', language)}</span>}
          </div>
          <p>{today ? t('model') + ' ' + clockAt(data.modelAt) : t('max') + ' · °C'}</p>
        </div>
      </div>
      <dl className="wx-stats wx-card">
        <Metric Icon={Droplet} label={today ? t('thisHour') + ' · ' + t('precipitation').toLocaleLowerCase(language) : t('rainChance')} value={showRisk(probability, code) ? format(probability, ' %', language) : '—'} />
        {today ? <Metric Icon={Wind} label={t('wind')} value={data.windKmh + ' km/h ' + direction} />
          : <Metric Icon={Droplets} label={t('precipitation')} value={format(day.mm, ' mm', language)} />}
        <Metric Icon={Wind} label={t('gust')} value={format(today ? data.windGustKmh : day.gust, ' km/h', language)} />
        {today ? <Metric Icon={Droplets} label={t('humidity')} value={format(data.humidity, ' %', language)} />
          : <Metric Icon={SunMedium} label="UV max" value={format(day.uv, '', language)} />}
        <Metric Icon={Sunrise} label={t('sunrise')} value={day.sunrise ? clockAt(day.sunrise) : '—'} />
        <Metric Icon={Sunset} label={t('sunset')} value={day.sunset ? clockAt(day.sunset) : '—'} />
        {today && note && <div className="wx-advice"><dt className="sr-only">{t('today')}</dt><dd>{note}</dd></div>}
      </dl>
    </section>
  );
}

function Week({ days, day, choose }: { days: ForecastDay[]; day: ForecastDay; choose: (next: ForecastDay) => void }) {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const selected = strip.current?.querySelector('[aria-pressed=true]');
    if (!selected || !strip.current) return;
    const bounds = strip.current.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.right > bounds.right || item.left < bounds.left) {
      strip.current.scrollLeft += item.left - bounds.left - (bounds.width - item.width) / 2;
    }
  }, [day.date]);
  return (
    <div role="group" aria-label={t('full')} className="wx-week" ref={strip}>
      {days.map((d, index) => (
        <button type="button" key={d.date} aria-pressed={day === d} onClick={() => choose(d)}>
          <div>
            <b>{index < 2 ? t(index === 0 ? 'today' : 'tomorrow') : displayDay(d.date, language, { weekday: 'short' })}</b>
            <time dateTime={d.date}>{displayDay(d.date, language, { day: 'numeric', month: 'numeric' })}</time>
          </div>
          <SkyIcon code={d.code} />
          <span className="sr-only">{t(condition(d.code, true))}</span>
          <strong>{format(d.high, '°', language)} <span>{format(d.low, '°', language)}</span></strong>
          <small><Droplet size={13} aria-hidden /><span className="sr-only">{t('rainChance')}</span>{showRisk(d.probability, d.code) ? format(d.probability, '%', language) : '—'}</small>
        </button>
      ))}
    </div>
  );
}

function Sea() {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const { data: sea } = useSeaTemperature();
  return (
    <a className="wx-sea" href={DHMZ.sea} target="_blank" rel="noopener noreferrer">
      <Waves size={26} aria-hidden />
      <div><b>{t('sea')}</b><small>DHMZ · Zadar {sea && '· ' + displayDay(sea.date, language) + ' · ' + sea.time}</small></div>
      {sea && <strong>{sea.temp.toLocaleString(language, { minimumFractionDigits: 1 })} °C</strong>}
      <ArrowUpRight size={17} aria-hidden />
    </a>
  );
}

export default function Prognoza() {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const [params, setParams] = useSearchParams();
  const weather = useWeather();
  const { data, now } = weather;
  const alerts = useLocalWarnings();
  const day = data?.days.find(d => d.date === params.get('dan')) ?? data?.days[0];
  const index = day ? data.days.indexOf(day) : -1;
  const today = index === 0;
  const { hash } = useLocation();
  const expired = day && params.has('dan') && params.get('dan') !== day.date;
  const showInvitation = hash === '#riva' && !!day && !expired;
  useEffect(() => {
    if (showInvitation) document.getElementById('riva')?.scrollIntoView?.({ block: 'center' });
  }, [showInvitation]);
  const next = data?.days[index + 1];
  function choose(d: ForecastDay) {
    const updated = new URLSearchParams(params);
    updated.set('dan', d.date);
    setParams(updated, { replace: true });
  }
  const visible = alerts.warnings.filter(w =>
    dateAt(w.from) <= (day?.date ?? dateAt(now)) && dateAt(w.until - 1) >= (day?.date ?? dateAt(now)));
  const note = advice(data, alerts.warnings, now);
  const share = day ? [
    'Zadar · ' + displayDay(day.date, language, { weekday: 'long', day: 'numeric', month: 'long' }),
    t(condition(day.code, true)), day.high == null || day.low == null ? null : day.low + '–' + day.high + ' °C',
    day.gust == null ? null : t('gust') + ' ' + day.gust + ' km/h',
    ...visible.map(w => w.title + ' · DHMZ'), 'Open-Meteo',
  ].filter(Boolean).join(' · ') : t('weather');
  return (
    <div className="city-page wx-page">
      <PageSEO title="Vrijeme u Zadru · Prognoza po satima za 7 dana | ZadarIQ" path="/prognoza"
        description="Satna prognoza, vjerojatnost oborine, smjer i udari vjetra, zalazak sunca, temperatura mora i upozorenja DHMZ-a za Zadarsku županiju." />
      <CityHeading title={t('weather')} actions={<div className="wx-tools">
        <button type="button" disabled={weather.fetching || alerts.loading} onClick={() => { weather.refresh(); alerts.refresh(); }}
          aria-label={t('retry')} title={t('retry')}>
          <RefreshCw size={17} className={weather.fetching ? 'animate-spin' : ''} />
        </button>
        <ShareAction title={t('weather')} text={share} label={t('share')}
          path={'/prognoza' + (day ? '?dan=' + day.date : '')} />
      </div>} />
      <main className="city-content wx-body">
        {expired && <p role="status">{t('dateChanged')}</p>}
        {day && <Week day={day} days={data.days} choose={choose} />}
        {visible.map(w => (
          <a key={w.from + w.title} className={'wx-warning wx-level-' + w.level} href={DHMZ.alerts + (index === 1 ? '&dan=1' : '')}
            target="_blank" rel="noopener noreferrer">
            <TriangleAlert size={22} aria-hidden />
            <div>
              <strong lang={w.language}>{w.title} · <time>{clockAt(w.from)}–{clockAt(w.until)}</time></strong>
              <p lang={w.language}>{w.description}</p>
            </div>
            <span>DHMZ · {t('county')} <ArrowUpRight size={15} aria-hidden /></span>
          </a>
        ))}
        {!alerts.complete && !alerts.loading &&
          <a className="wx-muted" href={DHMZ.alerts} target="_blank" rel="noopener noreferrer">{t('warningMissing')} {t('warnings')} ↗</a>}
        {day ? <>
          {weather.error && <p className="wx-muted" role="status">{t('stale')}</p>}
          <Forecast data={data} day={day} note={note && note !== 'warning' ? t(note) : null} />
          <HourStrip day={day} key={day.date} now={now} />
          <div className="wx-bottom">
            <Planner day={day} now={now} warnings={alerts.warnings} complete={alerts.complete}
              warningRange={index < 2} loading={alerts.loading} next={next ? () => choose(next) : null} isToday={today} />
            <div className="wx-card wx-sources">
              <Sea />
              <a href={DHMZ.alerts} target="_blank" rel="noopener noreferrer">
                <TriangleAlert size={18} aria-hidden />{t('warnings')} <ArrowUpRight size={15} aria-hidden />
              </a>
              <details><summary>{t('source')}</summary><p>{t('note')}</p></details>
              <p>{t('data')} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> ·
                {' '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
                <br />{t('fetched')} {clockAt(data.fetchedAt)} · {t('local')}
              </p>
            </div>
          </div>
        </> : <section role="status" className="wx-card wx-error">
          {weather.loading ? <><LoaderCircle className="animate-spin" />{t('loading')}</>
            : <><p>{t('unavailable')}</p>
              <button type="button" onClick={() => weather.refresh()}>{t('retry')}</button>
              <a href={DHMZ.forecast} target="_blank" rel="noopener noreferrer">DHMZ · Zadar ↗</a>
              <a href={DHMZ.alerts} target="_blank" rel="noopener noreferrer">{t('warnings')} ↗</a>
              <Sea />
            </>}
        </section>}
      </main>
      <Footer />
    </div>
  );
}
