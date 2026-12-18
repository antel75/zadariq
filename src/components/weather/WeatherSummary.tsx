import { ArrowUpRight, CloudSun, Droplets, LoaderCircle, Wind } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useWeather } from '@/hooks/useWeather';
import { condition, clockAt, compass, showRisk } from '@/lib/weather/forecast';
import { weatherLabels } from '@/lib/weather/labels';
import { DHMZ } from '@/lib/weather/dhmz';
import { OutdoorAdviceBanner } from '@/components/dashboard/OutdoorAdviceBanner';
import { SkyIcon } from './Sky';
import './Weather.css';

export function WeatherSummary() {
  const { language } = useLanguage();
  const t = weatherLabels(language);
  const { data, loading, error } = useWeather();
  return (
    <section className="wx-summary">
      <Link to="/prognoza" className="wx-summary-body">
        <div className="wx-row">
          <h2>{t('weather')}</h2>
          <ArrowUpRight size={21} aria-hidden />
        </div>
        {data ? (
          <>
            <div className="wx-now">
              <SkyIcon code={data.weatherCode} day={data.isDay} size={44} />
              <b>{data.tempC}°</b>
              <div>{t(condition(data.weatherCode, data.isDay))}
                {data.feels != null && <small>{t('feels')} {data.feels}°</small>}
              </div>
            </div>
            <div className="wx-mini-metrics">
              <span><Wind size={17} aria-hidden />{data.windKmh} km/h {data.windKmh > 0 && compass(data.windDirection, language)}</span>
              {showRisk(data.precipitationProbability, data.weatherCode) && <span>
                <Droplets size={16} aria-hidden />{t('precipitation')} {data.precipitationProbability} %
              </span>}
            </div>
          </>
        ) : <div className="wx-now" role="status">{loading
          ? <><LoaderCircle size={23} className="animate-spin" />{t('loading')}</>
          : <><CloudSun size={23} />{t('unavailable')}</>}
        </div>}
      </Link>
      {data && error && <p className="wx-muted" role="status">{t('stale')}</p>}
      <OutdoorAdviceBanner />
      <div className="wx-row wx-summary-foot">
        <Link to="/prognoza">{t('full')}</Link>
        {data
          ? <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo · {clockAt(data.modelAt)}</a>
          : <a href={DHMZ.forecast} target="_blank" rel="noopener noreferrer">DHMZ ↗</a>}
      </div>
    </section>
  );
}
