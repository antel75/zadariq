import { CheckCircle, LoaderCircle, UserRound, UsersRound, Users } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePulseVote } from '@/hooks/useCityPulse';
import { levels, type ZoneId } from '@/lib/pulse';
import { pulseLabels } from '@/lib/pulse/labels';

const icons = { quiet: UserRound, moderate: Users, lively: UsersRound };

export function CityPulseVote({ id, now }: { id: ZoneId; now: number }) {
  const { t, language } = useLanguage();
  const l = pulseLabels(language);
  const { cooldown, vote, sending, error, saved } = usePulseVote(id, now);
  if (cooldown > 0) return <div className="cp-confirm" role="status">
    {saved && <strong><CheckCircle size={18} aria-hidden />{t('pulse.voteThanks')}</strong>}
    <p>{l('cooldown')} {Math.ceil(cooldown / 60_000)} min.</p>
  </div>;
  return <div className="cp-response">
    <strong>{l('vote')}</strong>
    <div className="cp-choices">
      {levels.map(level => {
        const Icon = icons[level];
        return <button key={level} type="button" disabled={sending} onClick={() => vote(level)}>
          <Icon size={20} aria-hidden />{t('pulse.vote.' + level)}
        </button>;
      })}
    </div>
    {sending && <p role="status"><LoaderCircle size={16} className="animate-spin" aria-hidden />{l('pending')}</p>}
    {error && !sending && <p role="alert">{t('pulse.voteError')}. {l('retry')}.</p>}
  </div>;
}
