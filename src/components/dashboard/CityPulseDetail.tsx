import { Clock3, MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { invite, levels, type ZonePulse } from '@/lib/pulse';
import { pulseLabels } from '@/lib/pulse/labels';
import { cityTime } from '@/lib/cityCalendar';
import { ShareAction } from '@/components/ShareAction';
import { CityPulseVote } from './CityPulseVote';

interface Props {
  pulse: ZonePulse;
  now: number;
  ready: boolean;
  limited: boolean;
}

export function CityPulseDetail({ pulse, now, ready, limited }: Props) {
  const { t, language } = useLanguage();
  const l = pulseLabels(language);
  const name = t('pulse.zone.' + pulse.id);
  const latest = new Date(pulse.latest);
  return (
    <section className="cp-detail" aria-label={name}>
      <div className="cp-detail-head">
        <h2><MapPin size={20} aria-hidden />{name}</h2>
        <ShareAction {...invite(name, l('message'), pulse.id)} label={l('ask')} />
      </div>
      {ready && <div className="cp-outcome">
        <p>{l('period')} · <b>{pulse.total}{limited && '+'}</b></p>
        {pulse.total > 0 ? <>
          <div className="cp-breakdown">
            {levels.map(level => <span key={level}>
              <b>{pulse.counts[level]}</b>{t('pulse.vote.' + level)}
            </span>)}
          </div>
          <div className="cp-latest">
            <Clock3 size={15} aria-hidden />{l('latest')} <time dateTime={latest.toISOString()}>{cityTime(latest).hm}</time>
            {!limited && <span>· {pulse.agreement ? l('agree') : pulse.total === 1 ? l('single') : l('mixed')}</span>}
          </div>
        </> : !limited && <p>{l('first')}</p>}
      </div>}
      <CityPulseVote id={pulse.id} now={now} key={pulse.id} />
    </section>
  );
}
