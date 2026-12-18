import { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Clock3 } from 'lucide-react';

export function ZadarClock() {
  const { t } = useLanguage();
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setTime(new Date());
    const interval = setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return (
    <time className="city-clock" dateTime={time.toISOString()}>
      <Clock3 size={15} />
      {t('clock.zadarTime')}
      <strong>{time.toLocaleTimeString('hr-HR', { timeZone: 'Europe/Zagreb', hour12: false })}</strong>
    </time>
  );
}
