import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCityPulse } from '@/hooks/useCityPulse';
import { pulseLabels } from '@/lib/pulse/labels';
import type { ZoneId } from '@/lib/pulse';
import { CityPulseCard } from './CityPulseCard';
import { CityPulseDetail } from './CityPulseDetail';
import './CityPulse.css';

type Props = {
  zone?: ZoneId;
  choose?: (next: ZoneId) => void;
};

export function CityPulseSection({ zone, choose }: Props) {
  const { language } = useLanguage();
  const l = pulseLabels(language);
  const [picked, setPicked] = useState<ZoneId>('poluotok');
  const { reports, now, unavailable, loading, refreshing, limited, refresh } = useCityPulse();
  const selected = reports.find(row => row.id === (zone ?? picked)) ?? reports[0];
  const ready = !loading && !unavailable;
  const path = '/puls?zona=' + selected.id;
  return (
    <section className={'cp' + (choose ? ' cp-page' : ' cp-summary')} aria-label={l('title')}>
      <div className="cp-header">
        {choose ? <strong><Activity size={21} aria-hidden />{l('period')}</strong>
          : <h2><Link to={path}><Activity size={20} aria-hidden />{l('title')}<ArrowUpRight size={17} aria-hidden /></Link></h2>}
        <button type="button" className="cp-refresh" onClick={() => refresh()}
          aria-label={l('refresh')} disabled={refreshing}>
          <RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} aria-hidden />
        </button>
      </div>
      {!choose && <p>{l('period')}</p>}
      {loading && <p role="status">{l('status')}</p>}
      {unavailable && <p className="cp-warning" role="status">{l('failed')}
        <button type="button" disabled={refreshing} onClick={() => refresh()}>{l('retry')}</button>
      </p>}
      {limited && ready && <p role="status">{l('limited')}</p>}
      <div className="cp-layout">
        <div className="cp-areas" role="group" aria-label={l('pick')}>
          {reports.map(pulse => <CityPulseCard pulse={pulse} key={pulse.id} selected={selected.id === pulse.id}
            onClick={() => choose ? choose(pulse.id) : setPicked(pulse.id)} ready={ready} limited={limited} />)}
        </div>
        <CityPulseDetail pulse={selected} now={now} ready={ready} limited={limited} />
      </div>
      <details>
        <summary>{l('info')}</summary>
        <p>{l('method')}</p><p>{l('privacy')}</p>
      </details>
    </section>
  );
}
