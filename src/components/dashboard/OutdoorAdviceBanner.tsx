import { Link } from 'react-router-dom';
import { ArrowUpRight, CloudRain, Shirt, TriangleAlert, Wind } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useOutdoorRecommendation } from '@/hooks/useOutdoorRecommendation';
import { weatherLabels } from '@/lib/weather/labels';
import { DHMZ } from '@/lib/weather/dhmz';

export function OutdoorAdviceBanner() {
  const { language } = useLanguage();
  const recommendation = useOutdoorRecommendation();
  if (!recommendation) return null;
  const warning = ['warning', 'thunder', 'gusty'].includes(recommendation);
  const Icon = warning ? TriangleAlert : recommendation === 'mist' ? Wind :
    ['wet', 'umbrella'].includes(recommendation) ? CloudRain : Shirt;
  const content = <>
    <Icon size={17} aria-hidden />
    <span>{weatherLabels(language)(recommendation)}</span>
    <ArrowUpRight size={16} aria-hidden />
  </>;
  const styles = 'flex items-center gap-2 font-semibold text-sm leading-snug hover:underline';
  return warning
    ? <a href={DHMZ.alerts} className={styles + ' text-status-warning'} target="_blank" rel="noopener noreferrer">{content}</a>
    : <Link to="/prognoza" className={styles + ' text-accent'}>{content}</Link>;
}
