import { Link, useLocation } from 'react-router-dom';
import { directions, phoneLink } from './radar/placeDisplay';
import { AlertTriangle, ArrowUpRight, CalendarDays, Clock, MapPin, Navigation, Phone, Star } from 'lucide-react';
import type { Business } from '@/data/types';
import { isBusinessOpen, getTodayHours } from '@/data/mockData';
import { useLanguage } from '@/contexts/LanguageContext';
import { SmokingStatusInline } from '@/components/SmokingStatusInline';
import { useShopSundaySchedule, getNextSunday, getLiveShopHours } from '@/hooks/useShopSundaySchedule';

interface BusinessCardProps {
  business: Business;
  onReport: (business: Business) => void;
}

export function BusinessCard({ business, onReport }: BusinessCardProps) {
  const { t, language } = useLanguage();
  const { pathname, search } = useLocation();
  const { data: sundays } = useShopSundaySchedule();
  const next = business.category === 'shops' && sundays ? getNextSunday(sundays, business.id) : null;
  const live = business.category === 'shops' ? getLiveShopHours(sundays, business.id) : undefined;
  const open = live ? live.open : isBusinessOpen(business);
  const hours = live?.hours || getTodayHours(business);
  const address = encodeURIComponent(business.name + ', ' + business.address);
  const route = directions(business);
  const call = phoneLink(business);
  return (
    <article className="city-place-card">
      <h3>
        <Link to={'/business/' + business.id} state={{ from: pathname + search }}>{business.name}<ArrowUpRight size={19} aria-hidden /></Link>
      </h3>
      <p><MapPin size={16} />{business.address}</p>
      <div className="city-place-status">
        {open !== null && business.reportCount < 5 && (
          <span className={open ? 'text-status-open' : 'text-status-closed'}>
            {open ? t('status.open') : t('status.closed')}
          </span>
        )}
        {hours && !['—', '-', 'Zatvoreno'].includes(hours) && <span><Clock size={15} />{hours}</span>}
        {business.category === 'cafes' && <SmokingStatusInline businessId={business.id} />}
      </div>
      {next && !live && (
        <p>
          <CalendarDays size={16} />
          {new Date(next.sunday_date + 'T12:00Z').toLocaleDateString(language, {
            timeZone: 'Europe/Zagreb', weekday: 'short', day: 'numeric', month: 'short',
          })}
          {next.open_time && next.close_time && ' · ' + next.open_time.slice(0, 5) + '–' + next.close_time.slice(0, 5)}
        </p>
      )}
      {business.reportCount >= 3 && (
        <p className="text-status-warning"><AlertTriangle size={15} />
          {t(business.reportCount >= 5 ? 'trust.warningHidden' : 'status.possiblyIncorrect')}
        </p>
      )}
      <div className="city-place-actions">
        {call && <a href={call}><Phone size={15} />{t('action.call')}</a>}
        {route && <a href={route}
          target="_blank" rel="noopener noreferrer">
          <Navigation size={15} />{route.includes('/dir/') ? t('action.navigate') : language==='hr'?'Pronađi adresu':'Find address'}
        </a>}
        {business.category === 'restaurants' && (
          <a href={'https://www.google.com/maps/search/?api=1&query=' + address}
            target="_blank" rel="noopener noreferrer"><Star size={15} />Recenzije</a>
        )}
        <button onClick={() => onReport(business)}>{t('action.report')}</button>
      </div>
    </article>
  );
}
