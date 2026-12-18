import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplet, Wind } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { type ForecastDay, type ForecastHour, HOUR, clockAt, compass, condition, showRisk } from '@/lib/weather/forecast';
import { weatherLabels } from '@/lib/weather/labels';
import { SkyIcon } from './Sky';

function label(hour: ForecastHour, all: ForecastHour[]) {
  // Two 02:00 readings in October are different moments.
  const repeated = all.filter(h => h.time === hour.time);
  return repeated.length > 1 ? hour.time + ' (' + (repeated.indexOf(hour) + 1) + ')' : hour.time;
}

export function HourStrip({ day, now }: { day: ForecastDay; now: number }) {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const strip = useRef<HTMLDivElement>(null);
  const hours = day.hours.filter(hour => hour.at + HOUR > now);
  const [picked, pick] = useState<number>();
  const current = hours.find(h => h.at === picked) ?? hours[0];
  const move = (offset: number) => {
    const next = hours[hours.indexOf(current) + offset];
    if (!next) return;
    pick(next.at);
    const button = strip.current?.children[hours.indexOf(next)] as HTMLElement;
    button?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  };
  if (!current) return null;
  return (
    <section className="wx-hour-panel wx-card" aria-label={t('hour')}>
      <div className="wx-row">
        <h2>{t('hour')}</h2>
        <div className="wx-controls">
          <button type="button" aria-label={t('previous')} disabled={current === hours[0]} onClick={() => move(-1)}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" aria-label={t('next')} disabled={current === hours[hours.length - 1]} onClick={() => move(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="wx-strip" ref={strip}>
        {hours.map(h => (
          <button className="wx-slot" key={h.at} type="button" aria-pressed={current === h}
            onClick={() => pick(h.at)}>
            <time dateTime={new Date(h.at).toISOString()}>{label(h, day.hours)}</time>
            <SkyIcon code={h.code} day={h.day} />
            <span className="sr-only">{t(condition(h.code, h.day))}</span>
            <b>{h.temp == null ? '—' : h.temp + '°'}</b>
            <small><Droplet size={13} aria-hidden /><span className="sr-only">{t('rainChance')}</span>
              {showRisk(h.probability, h.code) ? h.probability + '%' : '—'}</small>
            <span className="wx-breeze"><Wind size={13} aria-hidden /><span className="sr-only">{t('wind')}</span>
              {h.wind ?? '—'}<span className="sr-only">km/h</span></span>
          </button>
        ))}
      </div>
      <div className="wx-hour-stats" aria-live="polite">
        <b>{label(current, day.hours)}–{clockAt(current.at + HOUR)} · {t(condition(current.code, current.day))}</b>
        {current.feels != null && <span>{t('feels')} {current.feels}°</span>}
        {current.mm != null && <span>{t('precipitation')} {current.mm.toLocaleString(language)} mm</span>}
        {current.wind != null && <span>{t('wind')} {current.wind} km/h {current.wind > 0 && compass(current.direction, language)}</span>}
        {current.gust != null && <span>{t('gust')} {current.gust} km/h</span>}
        {current.uv != null && <span>UV {current.uv.toLocaleString(language)}</span>}
      </div>
    </section>
  );
}
