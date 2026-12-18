import { Link } from 'react-router-dom';
import { ArrowUpRight, Radar, CalendarDays } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const COPY: Record<string, { title: string; sub: string }> = {
  hr: { title: 'Radar Zadar', sub: 'Pronađi otvorena mjesta i provjeri radno vrijeme' },
  en: { title: 'Zadar Radar', sub: 'Find open places and check their hours' },
  de: { title: 'Zadar Radar', sub: 'Offene Orte finden und Öffnungszeiten prüfen' },
  it: { title: 'Radar Zadar', sub: 'Trova i locali aperti e controlla gli orari' },
};

const SUNDAY_COPY: Record<string, string> = {
  hr: 'Otvoreno ovu nedjelju',
  en: 'Open this Sunday',
  de: 'Diesen Sonntag geöffnet',
  it: 'Aperto questa domenica',
};

export function RadarBanner({ showSundayLink = false }: { showSundayLink?: boolean }) {
  const { language } = useLanguage();
  const copy = COPY[language] || COPY.hr;

  return (
    <div className="city-radar">
      <Link to="/radar" className="city-lead">
        <span className="city-symbol"><Radar /></span>
        <span><strong>{copy.title}</strong><small>{copy.sub}</small></span>
        <ArrowUpRight size={22} />
      </Link>
      {showSundayLink && (
        <Link to="/radar?layer=sunday" className="city-sunday">
          <CalendarDays size={16} />{SUNDAY_COPY[language] || SUNDAY_COPY.hr}
        </Link>
      )}
    </div>
  );
}
