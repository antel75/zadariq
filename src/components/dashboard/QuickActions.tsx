import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import type { UserMode } from '@/hooks/useUserMode';
import {
  Anchor, Building2, CalendarDays, Clapperboard, Coffee, Film, Fuel, Landmark, Map,
  Pill, PlugZap, Ship, ShoppingBag, Siren, SquareParking, Stethoscope, UtensilsCrossed,
  Waves, Wifi, type LucideIcon,
} from 'lucide-react';

const routes = {
  pharmacy: [Pill, 'quick.pharmacyNow', '/category/pharmacy?open=1'],
  parking: [SquareParking, 'category.parking', '/parking'],
  bus: [Ship, 'quick.transport', '/transport'],
  shops: [ShoppingBag, 'category.shops', '/category/shops'],
  events: [CalendarDays, 'category.events', '/events'],
  emergency: [Siren, 'quick.emergency', '/emergency'],
  beach: [Waves, 'tourist.beaches', '/place'],
  sights: [Landmark, 'tourist.sights', '/znamenitosti'],
  food: [UtensilsCrossed, 'category.restaurants', '/category/restaurants'],
  cafes: [Coffee, 'category.cafes', '/category/cafes'],
  quest: [Map, 'tourist.quest', '/quest'],
  doctor: [Stethoscope, 'category.doctor', '/category/doctor'],
  dentist: [Stethoscope, 'category.dentist', '/category/dentist'],
  gas: [Fuel, 'category.gas', '/category/gas'],
  marine: [Anchor, 'category.nauticalGas', '/category/nauticalGas'],
  services: [Building2, 'category.publicServices', '/public-services'],
  digital: [Wifi, 'quick.digital', '/digital-zadar'],
  charging: [PlugZap, '', '/ev-chargers'],
  cinema: [Clapperboard, '', '/cinema'],
  movies: [Film, '', '/kino-zona'],
} satisfies Record<string, [LucideIcon, string, string]>;

const shortcuts: Record<UserMode, (keyof typeof routes)[]> = {
  resident: ['pharmacy', 'shops', 'parking', 'bus', 'events', 'emergency'],
  tourist: ['beach', 'sights', 'food', 'parking', 'bus', 'emergency'],
};
const charging = { hr: 'EV punionice', en: 'EV charging', de: 'Ladestationen', it: 'Ricarica auto' };

export function QuickActions({ mode }: { mode: UserMode }) {
  const { t, language } = useLanguage();
  const featured = shortcuts[mode];
  const remaining = (Object.keys(routes) as (keyof typeof routes)[]).filter(key => !featured.includes(key));
  const names = { charging: charging[language], cinema: 'CineStar', movies: 'Kino Zona' };

  function shortcut(key: keyof typeof routes) {
    const [Icon, label, href] = routes[key];
    return (
      <Link key={key} to={href} className={key === 'emergency' ? 'city-urgent' : undefined}>
        <Icon aria-hidden="true" />
        {label ? t(label) : names[key as keyof typeof names]}
      </Link>
    );
  }

  return (
    <nav aria-label={t('dashboard.quickActions')}>
      <div className="city-tiles">{featured.map(shortcut)}</div>
      <div className="city-chips">{remaining.map(shortcut)}</div>
    </nav>
  );
}
