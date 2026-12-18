import type { UserMode } from '@/hooks/useUserMode';
import { useLanguage } from '@/contexts/LanguageContext';
import { House, Map } from 'lucide-react';

interface ModePillSwitchProps {
  mode: UserMode;
  onToggle: (mode: UserMode) => void;
}

export function ModePillSwitch({ mode, onToggle }: ModePillSwitchProps) {
  const { t, language } = useLanguage();
  return (
    <div className="city-switch">
      <button onClick={() => onToggle('resident')} aria-pressed={mode === 'resident'}>
        <House size={16} />{language === 'hr' ? 'Živim tu' : t('mode.resident')}
      </button>
      <button onClick={() => onToggle('tourist')} aria-pressed={mode === 'tourist'}>
        <Map size={16} />{language === 'hr' ? 'U posjetu' : t('mode.tourist')}
      </button>
    </div>
  );
}
