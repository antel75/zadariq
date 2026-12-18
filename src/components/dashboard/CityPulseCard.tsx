import { Check, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { ZonePulse } from '@/lib/pulse';
import { pulseLabels } from '@/lib/pulse/labels';
import { cityTime } from '@/lib/cityCalendar';

interface Props {
  pulse: ZonePulse;
  selected: boolean;
  onClick: () => void;
  ready: boolean;
  limited: boolean;
}

export function CityPulseCard({ pulse, selected, onClick, ready, limited }: Props) {
  const { t, language } = useLanguage();
  const l = pulseLabels(language);
  const text = pulse.agreement ? t('pulse.vote.' + pulse.agreement) :
    pulse.total > 1 ? l('mixed') : pulse.total === 1 ? l('single') : l('empty');
  const Icon = selected ? Check : ChevronRight;
  return <button className="cp-zone" type="button" aria-pressed={selected} onClick={onClick}>
    <span>
      <b>{t('pulse.zone.' + pulse.id)}</b>
      {ready && !limited && <small>{text}</small>}
    </span>
    {ready && pulse.total > 0 && <span className="cp-count">
      <b>{pulse.total}{limited && '+'}</b>
      <small><span className="sr-only">{l('latest')} </span>{cityTime(new Date(pulse.latest)).hm}</small>
    </span>}
    <Icon size={17} aria-hidden />
  </button>;
}
