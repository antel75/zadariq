import { Link } from 'react-router-dom';
import { Sunrise, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const copy = {
  hr: ['Zadar danas', 'Vrijeme, dežurstva i događanja'],
  en: ['Zadar today', 'Weather, on-call services and events'],
  de: ['Zadar heute', 'Wetter, Notdienste und Veranstaltungen'],
  it: ['Zara oggi', 'Meteo, servizi di turno ed eventi'],
};

export function DanasBanner() {
  const { language } = useLanguage();
  const [title, subtitle] = copy[language];
  return (
    <Link className="city-lead city-today" to="/danas">
      <span className="city-symbol"><Sunrise /></span>
      <span><strong>{title}</strong><small>{subtitle}</small></span>
      <ArrowUpRight size={22} />
    </Link>
  );
}
