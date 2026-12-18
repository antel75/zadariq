import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CalendarDays, Film, MapPin, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { GuideLink, OutingHeading, OutingStatus, SourceLink } from '@/components/outings/OutingGuide';
import { displayDay, upcomingEvent, useOutingDates } from '@/components/outings/calendar';

type RegionFilter = 'all' | 'zadar' | 'zrce' | 'tisno';
type CategoryFilter = 'all' | 'kultura' | 'nocni-zivot' | 'festival' | 'festa' | 'sport' | 'koncerti' | 'gastro' | 'izlozbe';

const REGION_LABELS: Record<RegionFilter, Record<string, string>> = {
  all:    { hr: 'Sva mjesta', en: 'All areas', de: 'Alle', it: 'Tutti' },
  zadar:  { hr: 'Zadar', en: 'Zadar', de: 'Zadar', it: 'Zadar' },
  zrce:   { hr: 'Zrće', en: 'Zrće', de: 'Zrće', it: 'Zrće' },
  tisno:  { hr: 'Tisno', en: 'Tisno', de: 'Tisno', it: 'Tisno' },
};

const CATEGORY_LABELS: Record<CategoryFilter, Record<string, string>> = {
  all:           { hr: 'Sve kategorije', en: 'All categories',          de: 'Alle',           it: 'Tutti' },
  kultura:       { hr: 'Kultura',    en: 'Culture',   de: 'Kultur',      it: 'Cultura' },
  'nocni-zivot': { hr: 'Noćni život',en: 'Nightlife', de: 'Nachtleben',  it: 'Vita notturna' },
  festival:      { hr: 'Festivali',  en: 'Festivals', de: 'Festivals',   it: 'Festival' },
  festa:         { hr: 'Fešte',      en: 'Feasts',    de: 'Feste',       it: 'Feste' },
  sport:         { hr: 'Sport',      en: 'Sport',     de: 'Sport',       it: 'Sport' },
  koncerti:      { hr: 'Koncerti',   en: 'Concerts',  de: 'Konzerte',    it: 'Concerti' },
  gastro:        { hr: 'Gastro',     en: 'Gastro',    de: 'Gastro',      it: 'Gastro' },
  izlozbe:       { hr: 'Izložbe',    en: 'Exhibitions',de: 'Ausstellungen',it: 'Mostre' },
};


export default function Events() {
  const { language, t } = useLanguage();
  const hr = language === 'hr';
  const [region, setRegion] = useState<RegionFilter>('all');
  const [params, setParams] = useSearchParams();
  const requested = params.get('category');
  const category = requested && Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, requested) ? requested : 'all';

  function setCategory(next: CategoryFilter) {
    const updated = new URLSearchParams(params);
    if (next === 'all') updated.delete('category');
    else updated.set('category', next);
    setParams(updated, { replace: true });
  }

  const { today, tomorrow } = useOutingDates();
  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['city-events'],
    queryFn: async () => {
      const { data, error } = await supabase.from('city_events').select('*').order('event_date_from');
      if (error) throw error;
      return data;
    },
    staleTime: 10 * 60 * 1000,
  });

  function dateLabel(from: string | null, to: string | null) {
    if (!from) return to ? (hr ? 'Do ' : 'Until ') + displayDay(to, language) : (hr ? 'Datum nije naveden' : 'Date not listed');
    const end = displayDay(to || from, language, { day: 'numeric', month: 'short', year: 'numeric' });
    if (to && to !== from) return displayDay(from, language) + ' – ' + end;
    if (from === today) return (hr ? 'Danas' : 'Today') + ' · ' + end;
    if (from === tomorrow) return (hr ? 'Sutra' : 'Tomorrow') + ' · ' + end;
    return end;
  }

  const events = data.filter(event => upcomingEvent(event.event_date_from, event.event_date_to, today));
  const filtered = events.filter(e => (region === 'all' || e.region === region) && (category === 'all' || e.category === category));
  return (
    <>
      <PageSEO title="Događanja u Zadru, na Zrću i u Tisnom | ZadarIQ" path="/events"
        description="Koncerti, festivali, fešte, izložbe, sport i gastro događaji s datumom i lokacijom."
        jsonLd={events.length ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: events.slice(0, 20).map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'Event',
              name: e.title,
              startDate: e.event_date_from || undefined,
              endDate: e.event_date_to || undefined,
              location: e.venue || e.location ? { '@type': 'Place', name: e.venue || e.location, address: e.location || undefined } : undefined,
              image: e.image_url || undefined,
              url: e.website_url || undefined,
              description: e.description || undefined,
            },
          })),

        } : undefined} />
      <main className="iq-wrap outing">
        <OutingHeading title={t('category.events')} motif="event"
          caption={hr ? 'Što se događa u Zadru, na Zrću i u Tisnom?' : 'What’s on in Zadar, Zrće and Tisno?'} />
        <div className="outing-row">
          <div className="outing-filters" role="group" aria-label={hr ? 'Mjesto' : 'Area'}>
            {(Object.keys(REGION_LABELS) as RegionFilter[]).map(r =>
              <button key={r} onClick={() => setRegion(r)} aria-pressed={region === r}>{REGION_LABELS[r][language]}</button>)}
          </div>
          <GuideLink to="/cinema"><Film size={17} />{hr ? 'Kino program' : 'Cinema listings'}</GuideLink>
        </div>
        <div className="outing-filters outing-filters-alt" role="group" aria-label={hr ? 'Kategorija' : 'Category'}>
          {(Object.keys(CATEGORY_LABELS) as CategoryFilter[]).map(c =>
            <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c}>{CATEGORY_LABELS[c][language]}</button>)}
        </div>
        {isLoading || isError || !filtered.length ? (
          <OutingStatus loading={isLoading} retry={isError ? refetch : undefined} icon={CalendarDays}
            title={hr ? 'Za ovaj odabir nema upisanih događanja.' : 'No events listed for this selection.'}>
            {region !== 'all' || category !== 'all'
              ? <button className="outing-link" onClick={() => { setRegion('all'); setCategory('all'); }}>
                <X size={16} />{hr ? 'Ukloni filtre' : 'Reset filters'}
              </button>
              : <GuideLink to="/znamenitosti">{hr ? 'Istraži znamenitosti' : 'Explore the sights'}</GuideLink>}
          </OutingStatus>
        ) : (
          <div className="outing-grid">
            {filtered.map(event => (
              <article className="outing-card outing-tile" key={event.id}>
                {event.image_url && /^https:\/\//.test(event.image_url) &&
                  <img className="outing-photo" loading="lazy" src={event.image_url} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
                <div className="outing-body">
                  <div className="outing-details">
                    <span className="outing-kicker">{CATEGORY_LABELS[event.category]?.[language] || event.category}</span>
                    {REGION_LABELS[event.region]?.[language] || event.region}
                  </div>
                  <h2 className="outing-title">{event.title}</h2>
                  <div className="outing-details">
                    <span><CalendarDays size={16} />{dateLabel(event.event_date_from, event.event_date_to)}</span>
                    {(event.venue || event.location) && <span><MapPin size={16} />{event.venue || event.location}</span>}
                  </div>
                  {event.description && <p className="line-clamp-4">{event.description}</p>}
                  {event.website_url && <div className="outing-foot">
                    <SourceLink href={event.website_url}>{hr ? 'Više informacija' : 'More information'}</SourceLink>
                  </div>}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
