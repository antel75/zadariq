import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, CalendarPlus, ChevronDown, Film, MapPin, Search, X } from 'lucide-react';
import { useLanguage, type Language } from '@/contexts/LanguageContext';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { TipButton } from '@/components/community/TipButton';
import { OutingHeading, OutingStatus, SourceLink } from '@/components/outings/OutingGuide';
import { displayDay } from '@/components/outings/calendar';
import { eventPath, inWindow, normalize, periodBounds, useCityEvents, type CityEvent } from '@/lib/events';
import { validDay } from '@/lib/events/calendar';
import { downloadInvite } from '@/lib/events/invite';
import { addDays } from '@/lib/radar/calendar';
import '@/components/outings/Events.css';

const regions = {
  all: ['Sva mjesta', 'All areas', 'Alle Orte', 'Tutti i luoghi'],
  zadar: ['Zadar'], okolica: ['Okolica', 'Nearby', 'Umgebung', 'Dintorni'],
  zrce: ['Zrće'], tisno: ['Tisno'], sibenik: ['Šibenik'],
};
const categories = {
  all: ['Sve kategorije', 'All categories', 'Alle Kategorien', 'Tutte le categorie'],
  koncerti: ['Koncerti', 'Concerts', 'Konzerte', 'Concerti'],
  obitelj: ['Za djecu', 'For kids', 'Für Kinder', 'Bambini'],
  gastro: ['Gastro', 'Food', 'Kulinarik', 'Gastronomia'],
  sport: ['Sport'], kultura: ['Kultura', 'Culture', 'Kultur', 'Cultura'],
  festival: ['Festivali', 'Festivals', 'Festivals', 'Festival'],
  festa: ['Fešte', 'Feasts', 'Feste', 'Feste'],
  izlozbe: ['Izložbe', 'Exhibitions', 'Ausstellungen', 'Mostre'],
  'nocni-zivot': ['Noćni život', 'Nightlife', 'Nachtleben', 'Vita notturna'],
};
const periods = {
  all: ['Svi datumi', 'All dates', 'Alle Daten', 'Tutte le date'],
  today: ['Danas', 'Today', 'Heute', 'Oggi'],
  tomorrow: ['Sutra', 'Tomorrow', 'Morgen', 'Domani'],
  weekend: ['Ovaj vikend', 'This weekend', 'Wochenende', 'Fine settimana'],
  week: ['Idućih 7 dana', 'Next 7 days', 'Nächste 7 Tage', 'Prossimi 7 giorni'],
  advent: ['Advent', 'Advent', 'Advent', 'Avvento'],
};

function translate(language: Language) {
  const index = { hr: 0, en: 1, de: 2, it: 3 }[language];
  return (translations: string[]) => translations[index] ?? translations[0];
}

function known(values: Record<string, string[]>, value: string | null) {
  return value && Object.prototype.hasOwnProperty.call(values, value) ? value : 'all';
}

function placeOf(event: CityEvent, language: Language) {
  const region = regions[known(regions, event.region)];
  const area = event.location || (region !== regions.all ? translate(language)(region) : event.region);
  return [event.venue, area && !event.venue?.includes(area) ? area : null].filter(Boolean).join(', ');
}

function dateOf(event: CityEvent, language: Language) {
  const date = (day: string) => displayDay(day, language, { day: 'numeric', month: 'short', year: 'numeric' });
  const first = event.event_date_from;
  const last = event.event_date_to;
  if (last && last !== first) {
    if (event.time && event.endsAt && event.endsAt < event.time) {
      return date(first) + ' · ' + event.time + ' – ' + date(last) + ' · ' + event.endsAt;
    }
    return displayDay(first, language) + ' – ' + date(last) +
      (event.time && event.endsAt ? ' · ' + event.time + '–' + event.endsAt : '');
  }
  return date(first) + (event.time ? ' · ' + event.time + (event.endsAt ? '–' + event.endsAt : '') : '');
}

function EventCard({ event, today, selected = false }: { event: CityEvent; today: string; selected?: boolean }) {
  const { language } = useLanguage();
  const tx = translate(language);
  const place = placeOf(event, language);
  const from = event.event_date_from;
  const date = dateOf(event, language);
  const category = known(categories, event.category);
  const label = category === 'all' ? event.category : tx(categories[category]);
  const source = event.website_url && /^https?:\/\//i.test(event.website_url) ? event.website_url : null;
  const price = event.price === 'free' ? tx(['Besplatno', 'Free', 'Kostenlos', 'Gratis']) : event.price;
  const summary = [event.title, date, place, price, event.description].filter(Boolean).join('\n');
  const shortDate = displayDay(from, language, { weekday: 'short' });
  const badge = from < today ? tx(['U tijeku', 'Ongoing', 'Läuft', 'In corso']) :
    from === today ? tx(periods.today) : from === addDays(today, 1) ? tx(periods.tomorrow) : shortDate;
  const placeUrl = event.coords?.length === 2
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(event.coords.join(','))
    : null;
  return (
    <article className={'outing-card outing-tile event-entry' + (selected ? ' event-selected' : '')}>
      <div className="outing-body">
        <div className="event-line">
          <span className="event-when" data-soon={from === today || undefined}>{badge}</span>
          <span>{label}</span>
          {price && <strong>{price}</strong>}
        </div>
        <h2 className="outing-title">
          {selected ? event.title : <Link to={eventPath(event)}>{event.title}</Link>}
        </h2>
        <div className="event-meta">
          <span><CalendarDays size={16} /><time dateTime={from}>{date}</time></span>
          {place && (placeUrl ?
            <a href={placeUrl} target="_blank" rel="noopener noreferrer" title={tx(['Otvori kartu', 'Open map', 'Karte öffnen', 'Apri mappa'])}>
              <MapPin size={16} />{place}
            </a> : <span><MapPin size={16} />{place}</span>)}
        </div>
        {event.image_url && selected && /^https:\/\//.test(event.image_url) &&
          <img className="outing-photo" loading="lazy" src={event.image_url} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
        {event.description && <p className={event.soldOut ? 'event-caution' : undefined}>{event.description}</p>}
        <div className="event-card-end">
          {event.checkedOn && <small>{tx(['Najava provjerena', 'Listing checked', 'Eintrag geprüft', 'Annuncio verificato'])} {displayDay(event.checkedOn, language, { dateStyle: 'medium' })}</small>}
          <div className="outing-foot">
            {source && <SourceLink href={source}>{tx(['Izvor', 'Source', 'Quelle', 'Fonte'])}</SourceLink>}
            <button type="button" className="outing-link" onClick={() => downloadInvite(event, place)}
              aria-label={tx(['Dodaj u kalendar', 'Add to calendar', 'Im Kalender speichern', 'Aggiungi al calendario']) + ' · ' + event.title}>
              <CalendarPlus size={17} />{tx(['U kalendar', 'Calendar', 'Kalender', 'Calendario'])}
            </button>
            <ShareAction title={event.title} text={summary} path={eventPath(event)} compact={!selected}
              label={tx(['Podijeli', 'Share', 'Teilen', 'Condividi'])} />
          </div>
        </div>
      </div>
    </article>
  );
}

function SearchFilter({ values, label, active, onChange }: {
  values: Record<string, string[]>;
  label: string;
  active: string;
  onChange: (value: string) => void;
}) {
  const { language } = useLanguage();
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = rail.current;
    const button = row?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (row && button && row.scrollWidth > row.clientWidth) {
      const desired = button.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (desired < 0 || desired + button.offsetWidth > row.clientWidth) row.scrollLeft += desired - 6;
    }
  }, [active]);
  return <div ref={rail} className="outing-filters" role="group" aria-label={label}>
    {Object.entries(values).map(([key, text]) =>
      <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={active === key}>
        {translate(language)(text)}
      </button>)}
  </div>;
}

export default function Events() {
  const { language, t } = useLanguage();
  const tx = translate(language);
  const [params, setParams] = useSearchParams();
  const { data: events, today, isLoading, isError, refetch } = useCityEvents();
  const [expanded, setExpanded] = useState(false);
  const requested = params.get('event');
  const selected = requested ? events.find(event => event.id === requested) : undefined;
  useEffect(() => {
    if (requested) document.querySelector('.event-page')?.scrollIntoView?.({ block: 'start' });
  }, [requested]);
  const category = known(categories, params.get('category'));
  const region = known(regions, params.get('region'));
  const month = params.get('mjesec') || '';
  const period = validDay(month + '-01') ? month : known(periods, params.get('dan'));
  const query = params.get('q') || '';
  const free = params.get('ulaz') === 'free';
  const filtering = Boolean(query || free || category !== 'all' || region !== 'all' || period !== 'all');
  const hasAdvent = events.some(event => event.advent);
  const allPeriods: Record<string, string[]> = { ...periods };
  if (!hasAdvent && period !== 'advent') delete allPeriods.advent;
  const firstMonth = today.slice(0, 7);
  const lastMonth = events.reduce((end, e) => {
    const m = (e.event_date_to || e.event_date_from).slice(0, 7);
    return m > end ? m : end;
  }, firstMonth);
  const months = new Set<string>();
  for (let m = firstMonth; m <= lastMonth && months.size < 36; m = addDays(m + '-01', 32).slice(0, 7)) months.add(m);
  if (period === month) months.add(month);

  function change(key: string, value: string) {
    const updates = new URLSearchParams(params);
    updates.delete('event');
    if (key === 'dan' || key === 'mjesec') {
      updates.delete('dan');
      updates.delete('mjesec');
    }
    if (!value || value === 'all') updates.delete(key);
    else updates.set(key, value);
    setExpanded(false);
    setParams(updates, { replace: true });
  }
  function reset() {
    setExpanded(false);
    setParams({}, { replace: true });
  }
  const [from, to] = periodBounds(period, today);
  const tokens = normalize(query).split(' ').filter(Boolean);
  const filtered = events.filter(event => {
    if (!inWindow(event, from, to) || (period === 'advent' && !event.advent)) return false;
    if (region !== 'all' && event.region !== region) return false;
    if (category !== 'all' && event.category !== category) return false;
    if (free && event.price !== 'free') return false;
    if (!tokens.length) return true;
    const words = normalize([event.title, placeOf(event, language), event.description, ...(event.aliases || [])].join(' '));
    return tokens.every(token => words.includes(token));
  });
  const displayed = expanded ? filtered : filtered.slice(0, 12);
  const listed = selected ? [selected] : displayed;
  const caption = tx(['Zadar, otoci i okolica. Pronađi plan za večeras ili odaberi mjesec.',
    'Zadar, the islands and nearby towns. Find a plan for tonight or choose a month.',
    'Zadar, Inseln und Umgebung. Pläne für heute Abend oder einen Monat wählen.',
    'Zara, isole e dintorni. Scegli un evento per stasera o cerca per mese.']);
  return (
    <>
      <PageSEO title={selected ? selected.title + ' · ZadarIQ' : 'Događanja u Zadru i okolici | ZadarIQ'}
        path={selected ? eventPath(selected) : '/events'}
        description={selected ? [dateOf(selected, language), placeOf(selected, language), selected.description].filter(Boolean).join(' · ')
          : 'Što se događa u Zadru, okolici, na Zrću, u Šibeniku i Tisnom. Koncerti, festivali, sport, izložbe, gastronomija i program za djecu.'}
        jsonLd={listed.length ? {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: listed.slice(0, 20).map((e, i) => ({
            '@type': 'ListItem', position: i + 1,
            item: {
              '@type': 'Event', name: e.title,
              startDate: e.event_date_from + (e.time ? 'T' + e.time : ''),
              endDate: e.endsAt ? (e.event_date_to || e.event_date_from) + 'T' + e.endsAt : e.event_date_to || undefined,
              location: { '@type': 'Place', name: placeOf(e, language) },
              url: 'https://www.zadariq.city' + eventPath(e),
              description: e.description || undefined,
            },
          })),
        } : undefined} />
      <main className="iq-wrap outing event-page">
        <OutingHeading title={t('category.events')} motif="event" caption={requested ? null : caption}>
          <div className="event-suggest">
            <TipButton topic="dogadaj" compact subject={selected?.title}
              context={selected ? dateOf(selected, language) + ' · ' + placeOf(selected, language) : ''}
              label={selected ? tx(['Dojavi izmjenu', 'Report a change', 'Änderung melden', 'Segnala una modifica']) :
                tx(['Predloži događaj', 'Suggest an event', 'Veranstaltung vorschlagen', 'Suggerisci un evento'])} />
          </div>
        </OutingHeading>
        {isError && <p className="event-alert" role="status">
          {tx(['Dodatne najave trenutačno nisu dostupne.', 'Additional listings are unavailable.', 'Weitere Einträge sind nicht verfügbar.', 'Altri annunci non disponibili.'])}
          <button type="button" onClick={() => refetch()}>{tx(['Pokušaj ponovno', 'Try again', 'Erneut versuchen', 'Riprova'])}</button>
        </p>}
        {requested ? (
          <section className="event-focus">
            {selected ? <EventCard event={selected} today={today} selected /> :
              <OutingStatus loading={isLoading} title={tx(['Ovo je događanje završilo ili najava više nije dostupna.',
                'This event has ended or the listing is unavailable.', 'Die Veranstaltung ist beendet oder nicht mehr verfügbar.',
                'Evento terminato o annuncio non disponibile.'])} />}
            <div className="event-choices">
              <Link className="outing-cta" to="/events">{tx(['Sva događanja', 'All events', 'Alle Veranstaltungen', 'Tutti gli eventi'])}</Link>
              {selected && <Link className="outing-link" to={'/events?category=' + encodeURIComponent(selected.category)}>
                {tx(['Slična događanja', 'Similar events', 'Ähnliche Veranstaltungen', 'Eventi simili'])}
              </Link>}
            </div>
          </section>
        ) : (
          <>
            <section className="event-controls" aria-label={tx(['Filtri', 'Filters', 'Filter', 'Filtri'])}>
              <div className="event-inputs">
                <label className="event-search">
                  <Search size={18} />
                  <input type="search" value={query} onChange={e => change('q', e.target.value)} maxLength={100}
                    placeholder={tx(['Izvođač, događaj ili mjesto', 'Artist, event or place', 'Künstler, Ereignis oder Ort', 'Artista, evento o luogo'])}
                    aria-label={tx(['Traži događanja', 'Search events', 'Events suchen', 'Cerca eventi'])} />
                </label>
                <label className="event-month">
                  <CalendarDays size={17} />
                  <select value={period === month ? month : ''} onChange={e => change('mjesec', e.target.value)}
                    aria-label={tx(['Mjesec', 'Month', 'Monat', 'Mese'])}>
                    <option value="">{tx(['Odaberi mjesec', 'Choose month', 'Monat wählen', 'Scegli mese'])}</option>
                    {Array.from(months).map(m => <option key={m} value={m}>
                      {displayDay(m + '-01', language, { month: 'long', year: 'numeric' })}
                    </option>)}
                  </select>
                  <ChevronDown size={16} />
                </label>
                <button type="button" className="event-free" aria-pressed={free} onClick={() => change('ulaz', free ? '' : 'free')}>
                  {tx(['Besplatno', 'Free', 'Kostenlos', 'Gratis'])}
                </button>
              </div>
              <SearchFilter values={allPeriods} label={tx(['Datum', 'Date', 'Datum', 'Data'])} active={period} onChange={v => change('dan', v)} />
              <SearchFilter values={regions} label={tx(['Mjesto', 'Area', 'Ort', 'Luogo'])} active={region} onChange={v => change('region', v)} />
              <SearchFilter values={categories} label={tx(['Kategorija', 'Category', 'Kategorie', 'Categoria'])} active={category} onChange={v => change('category', v)} />
            </section>
            <div className="event-count">
              <span role="status">{tx(['Rezultati', 'Results', 'Ergebnisse', 'Risultati'])} <b>{filtered.length}</b></span>
              {filtering && <button className="outing-link" onClick={reset}>
                <X size={15} />{tx(['Ukloni filtre', 'Reset filters', 'Filter löschen', 'Elimina filtri'])}
              </button>}
              <Link className="outing-link" to="/gledaj"><Film size={16} />{tx(['Filmovi, serije i kino', 'What to watch', 'Film und Serien', 'Film e serie'])}</Link>
              <Link className="outing-link" to="/cinema">{tx(['Kinoprogram', 'Cinema', 'Kino', 'Cinema'])}</Link>
            </div>
            {displayed.length ? (
              <>
                <div className="outing-grid event-cards">
                  {displayed.map(e => <EventCard key={e.id} event={e} today={today} />)}
                </div>
                {displayed.length < filtered.length && <button className="outing-cta event-more" onClick={() => setExpanded(true)}>
                  {tx(['Prikaži sve', 'Show all', 'Alle anzeigen', 'Mostra tutto'])} ({filtered.length}) <ChevronDown size={17} />
                </button>}
              </>
            ) : <OutingStatus loading={isLoading} icon={CalendarDays}
              title={tx(['Za ovaj odabir nema upisanih događanja.', 'No events listed for this selection.',
                'Keine Veranstaltungen für diese Auswahl.', 'Nessun evento per questa selezione.'])} />}
          </>
        )}
        <p className="event-note">{tx(['Prije polaska provjeri najavu i dostupnost mjesta kod organizatora. Za višednevne programe provjeri pojedinačne termine.',
          'Check the schedule and availability before travelling. Multi-day listings may have different hours each day.',
          'Bitte prüfe Termine und Verfügbarkeit vor deiner Anreise. Bei mehrtägigen Terminen gelten die jeweiligen Öffnungszeiten.',
          'Verifica orari e disponibilità prima di partire. Gli eventi di più giorni possono avere orari diversi.'])}
          <br />{tx(['Oznake na karti', 'Map markers', 'Kartenmarkierungen', 'Segnaposti'])} · TZ Zadar · © <a className="underline" target="_blank"
            href="https://www.openstreetmap.org/copyright" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL) · <Link className="underline" to="/data-sources">DGU</Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
