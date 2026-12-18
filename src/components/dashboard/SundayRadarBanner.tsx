import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const copy = {
  hr: 'Provjeri koje trgovine rade danas',
  en: 'See which shops are open today',
  de: 'Welche Geschäfte haben heute geöffnet?',
  it: 'Scopri quali negozi sono aperti oggi',
};

export function SundayRadarBanner() {
  const { language } = useLanguage();
  return (
    <Link className="city-lead city-radar" to="/radar?layer=sunday">
      <span className="city-symbol"><CalendarDays /></span>
      <span><strong>Sunday Radar</strong><small>{copy[language]}</small></span>
      <ArrowUpRight size={22} />
    </Link>
  );
}
