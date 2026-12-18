import { useSearchParams } from 'react-router-dom';
import { ShareAction } from '@/components/ShareAction';
import { ArrowRight, Coffee, Footprints, PersonStanding, TriangleAlert } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { type ForecastDay, clockAt } from '@/lib/weather/forecast';
import { type Activity, outingWindow } from '@/lib/weather/outing';
import { type Warning, DHMZ } from '@/lib/weather/dhmz';
import { weatherLabels } from '@/lib/weather/labels';
import { displayDay } from '@/components/outings/calendar';

const options = [
  { id: 'walk', Icon: Footprints }, { id: 'coffee', Icon: Coffee }, { id: 'run', Icon: PersonStanding },
] as const;

export function Planner({ day, now, warnings, complete, loading, next, isToday, warningRange }: {
  day: ForecastDay; now: number; warnings: Warning[]; complete: boolean;
  warningRange: boolean; loading: boolean; next: (() => void) | null; isToday: boolean;
}) {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const [params, setParams] = useSearchParams();
  const activity: Activity = options.find(o => o.id === params.get('plan'))?.id ?? 'walk';
  function chooseActivity(id: Activity) {
    setParams({ dan: day.date, plan: id }, { replace: true });
  }
  const slot = outingWindow(day, activity, now, warnings);
  return (
    <section className="wx-card wx-plan" id="riva">
      <div className="wx-row">
        <h2>{t('plan')}</h2>
        <time dateTime={day.date}>{displayDay(day.date, language, { weekday: 'long', month: 'long', day: 'numeric' })}</time>
      </div>
      <div className="wx-plans" role="group" aria-label={t('plan')}>
        {options.map(({ id, Icon }) =>
          <button key={id} type="button" aria-pressed={activity === id} onClick={() => chooseActivity(id)}>
            <Icon size={17} aria-hidden />{t(id)}
          </button>)}
      </div>
      <div aria-live="polite" className="wx-proposal">
        {!complete ? loading
          ? <p>{t('loading')}</p>
          : <a href={DHMZ.alerts} target="_blank" rel="noopener noreferrer">
            <TriangleAlert size={18} aria-hidden />{t('warningMissing')} {t('warnings')} ↗
          </a>
          : slot ? <>
            <strong>{clockAt(slot.start)}–{clockAt(slot.end)}</strong>
            <p>{slot.temp} °C · {t('rainChance')} {slot.probability} % · {t('wind')} {slot.wind} km/h</p>
            <ShareAction title={t(activity)} label={t('invite')}
              text={['Zadar · ' + t(activity), displayDay(day.date, language, { weekday: 'long', month: 'long', day: 'numeric' }),
                clockAt(slot.start) + '–' + clockAt(slot.end), slot.temp + ' °C', 'Open-Meteo', t('changed')].join(' · ')}
              path={'/prognoza?dan=' + day.date + '&plan=' + activity + '#riva'} />
          </> : <>
            <p>{t('noSlot')}</p>
            {next && <button type="button" onClick={next}>
              {isToday ? t('tryTomorrow') : t('tryNext')} <ArrowRight size={16} aria-hidden />
            </button>}
          </>}
      </div>
      {!warningRange && <p className="wx-muted">{t('outlook')}</p>}
      <details>
        <summary>{t('why')}</summary>
        <p>{t('method')}</p>
      </details>
    </section>
  );
}
