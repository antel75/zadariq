import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { businesses, isBusinessOpen } from '@/data/mockData';
import { useLanguage } from '@/contexts/LanguageContext';

export function FeaturedNearby() {
  const { t, language } = useLanguage();
  const featured = businesses.filter(b => b.featured && isBusinessOpen(b) !== false).slice(0, 3);

  if (featured.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3">
        {{ hr: 'Izdvojena mjesta', en: 'Featured places', de: 'Ausgewählte Orte', it: 'Luoghi in evidenza' }[language]}
      </h2>
      <div className="divide-y divide-border">
        {featured.map(b => (
          <Link key={b.id} to={'/business/' + b.id}
            className="flex items-center gap-3 py-3 hover:text-accent transition-colors">
            <MapPin className="text-accent" size={19} />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold">{b.name}</h3>
              <p className="text-sm text-muted-foreground">{t('category.' + b.category)} · {b.address}</p>
            </div>
            <ArrowUpRight size={17} />
          </Link>
        ))}
      </div>
    </section>
  );
}
