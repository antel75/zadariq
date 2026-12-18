import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Drama, MoonStar, Tent, PartyPopper, Bike, Mic2, Utensils, Palette } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { zagrebDate } from '@/lib/radar/calendar';

const categories = [
  { key: 'kultura', Icon: Drama, hr: 'Kultura', en: 'Culture', de: 'Kultur', it: 'Cultura' },
  { key: 'nocni-zivot', Icon: MoonStar, hr: 'Noćni život', en: 'Nightlife', de: 'Nachtleben', it: 'Vita notturna' },
  { key: 'festival', Icon: Tent, hr: 'Festivali', en: 'Festivals', de: 'Festivals', it: 'Festival' },
  { key: 'festa', Icon: PartyPopper, hr: 'Fešte', en: 'Feasts', de: 'Feste', it: 'Feste' },
  { key: 'sport', Icon: Bike, hr: 'Sport', en: 'Sport', de: 'Sport', it: 'Sport' },
  { key: 'koncerti', Icon: Mic2, hr: 'Koncerti', en: 'Concerts', de: 'Konzerte', it: 'Concerti' },
  { key: 'gastro', Icon: Utensils, hr: 'Gastro', en: 'Food', de: 'Gastronomie', it: 'Cucina' },
  { key: 'izlozbe', Icon: Palette, hr: 'Izložbe', en: 'Exhibitions', de: 'Ausstellungen', it: 'Mostre' },
];

export function EventsWidget() {
  const { language, t } = useLanguage();
  const today = zagrebDate();
  const { data: counts } = useQuery({
    queryKey: ['events-category-counts', today],
    queryFn: async () => {
      const { data, error } = await supabase.from('city_events').select('category').gte('event_date_to', today);
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const row of data || []) {
        if (row.category) map[row.category] = (map[row.category] || 0) + 1;
      }
      return map;
    },
    staleTime: 10 * 60 * 1000,
  });

  return (
    <div className="city-events">
      <div className="city-row">
        <h2>{t('category.events')}</h2>
        <Link to="/events">{{ hr: 'Pogledaj sve', en: 'See all', de: 'Alle anzeigen', it: 'Vedi tutti' }[language]} <ArrowRight size={16} /></Link>
      </div>
      <div>
        {categories.map(({ key, Icon, ...label }) => (
          <Link key={key} to={'/events?category=' + key}>
            <Icon size={19} aria-hidden="true" />
            <span>{label[language]}</span>
            {counts?.[key] && <small>{counts[key]}</small>}
          </Link>
        ))}
      </div>
    </div>
  );
}
