import { useLanguage } from '@/contexts/LanguageContext';
import type { ModeConfig } from '@/hooks/useSituationalMode';
import { Sunrise, Sun, Sunset, Moon, CloudRain } from 'lucide-react';

const modeIcons = { morning: Sunrise, day: Sun, evening: Sunset, night: Moon, bad_weather: CloudRain };

export function ModeIndicator({ config }: { config: ModeConfig }) {
  const { t } = useLanguage();
  const Icon = modeIcons[config.mode];
  return <span className="city-mode"><Icon size={16} />{t(config.labelKey)}</span>;
}
