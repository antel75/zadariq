import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronDown, Clock, Film, MapPin, Ticket } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/contexts/LanguageContext';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { OutingHeading, OutingStatus, SourceLink } from './OutingGuide';
import { displayDay, useOutingDates } from './calendar';
import { cinemaPicks } from '@/lib/watch/cinema';
import { useForecastClock } from '@/hooks/useWeather';
import { cityTime } from '@/lib/cityCalendar';
import { normalize } from '@/lib/events/calendar';

const cinemas = {
  cinestar: {
    title: 'CineStar Zadar', venue: 'City Galleria', path: '/cinema',
    site: 'https://cinestarcinemas.hr/zadar-city-galleria',
    movies: 'cinema_movies', screenings: 'cinema_screenings',
  },
  zona: {
    title: 'Kino Zona', venue: 'Zadar', path: '/kino-zona',
    site: 'https://www.kino-zona.com/',
    movies: 'kino_zona_movies', screenings: 'kino_zona_screenings',
  },
} as const;

type Cinema = keyof typeof cinemas;
type Movie = Tables<'cinema_movies'> | Tables<'kino_zona_movies'>;
type Screening = Tables<'cinema_screenings'> | Tables<'kino_zona_screenings'>;
type DayFilter = 'today' | 'tomorrow' | 'week';

function FilmCard({ movie, shows, expanded, toggle, cinema }: {
  movie: Movie; shows: Screening[]; expanded: boolean; toggle: () => void; cinema: Cinema;
}) {
  const { language } = useLanguage();
  const [unavailable, setUnavailable] = useState(false);
  const groups = new Map<string, Screening[]>();
  for (const show of shows) {
    const group = groups.get(show.screening_date) ?? [];
    group.push(show);
    groups.set(show.screening_date, group);
  }
  const first = shows[0];
  const preview = groups.get(first.screening_date).slice(0, 4);
  const url = ('cinestar_url' in movie ? movie.cinestar_url : movie.kino_zona_url) || cinemas[cinema].site;
  const details = 'country' in movie ? [movie.country, movie.year].filter(Boolean).join(' · ') : '';
  const dayLabel = (day: string) => displayDay(day, language, { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <article className="outing-card film-card">
      <button onClick={toggle} aria-expanded={expanded} className="film-summary" aria-controls={expanded ? movie.id : undefined}>
        <span className="film-poster">
          {movie.poster_url && !unavailable && /^https:\/\//.test(movie.poster_url)
            ? <img src={movie.poster_url} alt="" loading="lazy" onError={() => setUnavailable(true)} />
            : <Film size={32} aria-hidden />}
        </span>
        <span className="film-info">
          <span className="outing-title">{movie.title}</span>
          <span className="outing-details">
            {movie.genre && <span>{movie.genre}</span>}
            {movie.duration && <span><Clock size={14} />{movie.duration}</span>}
            {'age_rating' in movie && movie.age_rating && <span>{movie.age_rating}</span>}
          </span>
          {!expanded && <span className="film-times">
            <time dateTime={first.screening_date}>{dayLabel(first.screening_date)}</time>
            {preview.map(show => <b key={show.id}>{show.screening_time.slice(0, 5)}</b>)}
            {shows.length > preview.length && <span>+{shows.length - preview.length}</span>}
          </span>}
        </span>
        <ChevronDown className="film-chevron" size={20} aria-hidden />
      </button>
      {expanded && (
        <div className="film-more" id={movie.id}>
          {details && <strong>{details}</strong>}
          {movie.description && <p>{movie.description}</p>}
          {Array.from(groups.entries()).map(([day, items]) => (
            <div className="film-times" key={day}>
              <time dateTime={day}>{dayLabel(day)}</time>
              {items.map(show => (
                <b key={show.id}>{show.screening_time.slice(0, 5)}
                  {'hall' in show && (show.hall || show.format) && <small>{[show.hall, show.format].filter(Boolean).join(' · ')}</small>}
                </b>
              ))}
            </div>
          ))}
          <SourceLink href={url}>{language === 'hr' ? 'Detalji na izvoru' : 'Movie details'}</SourceLink>
        </div>
      )}
    </article>
  );
}

export function FilmProgramme({ cinema }: { cinema: Cinema }) {
  const current = cinemas[cinema];
  const { language } = useLanguage();
  const hr = language === 'hr';
  const [filter, setFilter] = useState<DayFilter>('today');
  const [expanded, setExpanded] = useState<string | null>(null);
  const { today, tomorrow, weekEnd } = useOutingDates();
  const now = new Date(useForecastClock());
  const { hm } = cityTime(now);
  const movies = useQuery({
    queryKey: ['outing-movies', cinema],
    queryFn: async () => {
      const { data, error } = await supabase.from(current.movies).select('*').order('title');
      if (error) throw error;
      return data as Movie[];
    },
  });
  const screenings = useQuery({
    queryKey: ['outing-screenings', cinema, today],
    queryFn: async () => {
      const { data, error } = await supabase.from(current.screenings).select('*')
        .gte('screening_date', today).lte('screening_date', weekEnd)
        .order('screening_date').order('screening_time');
      if (error) throw error;
      return data as Screening[];
    },
  });

  const period = {
    today: { label: hr ? 'Danas' : 'Today', start: today, end: today },
    tomorrow: { label: hr ? 'Sutra' : 'Tomorrow', start: tomorrow, end: tomorrow },
    week: { label: hr ? 'Tjedan' : 'Week', start: today, end: weekEnd },
  };
  const { start, end } = period[filter];
  const programme = (movies.data ?? []).map(movie => ({
    movie,
    shows: (screenings.data ?? []).filter(s =>
      s.movie_id === movie.id && s.screening_date >= start && s.screening_date <= end &&
      (s.screening_date !== today || s.screening_time.slice(0, 5) > hm)),
  })).filter(film => film.shows.length);
  const curated = cinemaPicks(now, true).filter(p => p.platform === current.title && p.until <= weekEnd);
  const missing = curated.filter(p => p.until >= start && p.until <= end &&
    !programme.some(({ movie, shows }) => normalize(movie.title) === normalize(p.title) &&
      shows.some(s => s.screening_date === p.until && s.screening_time.slice(0, 5) === p.showing.slice(11, 16))));
  const fallback = !programme.length && !missing.length && filter !== 'week'
    ? curated.find(p => p.until > end) : null;
  const selected = fallback ? [fallback] : missing;
  const loading = movies.isLoading || screenings.isLoading;
  const failed = movies.isError || screenings.isError;
  const filtered = (value: DayFilter) => { setExpanded(null); setFilter(value); };

  return (
    <>
      <PageSEO title={current.title + ' — raspored projekcija | ZadarIQ'} path={current.path}
        description={`Današnji i tjedni raspored projekcija za ${current.title} u Zadru. Termini i detalji filmova.`} />
      <main className="iq-wrap outing">
        <OutingHeading title={current.title} motif="film" caption={<><MapPin size={17} />{current.venue}</>}>
          <nav className="outing-switch" aria-label={hr ? 'Kina u Zadru' : 'Cinemas in Zadar'}>
            {(Object.keys(cinemas) as Cinema[]).map(id => (
              <Link key={id} aria-current={cinema === id ? 'page' : undefined} to={cinemas[id].path}>
                {cinemas[id].title}
              </Link>
            ))}
          </nav>
        </OutingHeading>
        <div className="outing-row">
          <Link className="outing-link" to="/gledaj"><Film size={17} />{hr ? 'Što gledati večeras?' : 'What to watch tonight'}</Link>
          <SourceLink href={current.site}>{hr ? 'Provjeri cijeli program i lokaciju' : 'Full programme and venue'}</SourceLink>
        </div>
        <div className="outing-row">
          <div className="outing-filters" role="group" aria-label={hr ? 'Dan projekcije' : 'Screening day'}>
            {(Object.keys(period) as DayFilter[]).map(day => (
              <button key={day} onClick={() => filtered(day)} aria-pressed={day === filter}>{period[day].label}</button>
            ))}
          </div>
          <p className="outing-details" aria-live="polite">
            <CalendarDays size={16} />{displayDay(start, language)}
            {start !== end && ' – ' + displayDay(end, language)}
          </p>
        </div>
        {!loading && !!selected.length && <section className="film-extra">
          <h2>{fallback ? (hr ? 'Prva sljedeća preporuka' : 'Our next pick')
            : (hr ? 'Iz programa kina' : 'From the cinema programme')}</h2>
          {selected.map(p => <a href={p.url} key={p.id} target="_blank" rel="noopener noreferrer">
            <time dateTime={p.showing}>{displayDay(p.until, language)} · {p.showing.slice(11, 16)}</time>
            <span><strong>{p.title}</strong><small>{p.note}</small></span><Ticket size={17} aria-hidden />
          </a>)}
        </section>}
        {fallback && !failed && !loading && <button className="outing-link" onClick={() => filtered('week')}>
          {hr ? 'Pogledaj cijeli tjedan' : 'View the full week'}
        </button>}
        {loading || failed || (!programme.length && !selected.length) ? (
          <OutingStatus loading={loading} icon={Ticket}
            retry={failed ? () => { void movies.refetch(); void screenings.refetch(); } : undefined}
            title={hr ? 'Za odabrano razdoblje nema više upisanih projekcija.' : 'No further screenings listed for this period.'}>
            {filter !== 'week' && <button className="outing-cta" onClick={() => filtered('week')}>
              {hr ? 'Pogledaj cijeli tjedan' : 'View the full week'}
            </button>}
          </OutingStatus>
        ) : (
          <div className="outing-grid outing-grid-wide">
            {programme.map(({ movie, shows }) => (
              <FilmCard key={movie.id} movie={movie} shows={shows} cinema={cinema} expanded={expanded === movie.id}
                toggle={() => setExpanded(expanded === movie.id ? null : movie.id)} />
            ))}
          </div>
        )}
        <div className="outing-note">
          <span>{hr ? 'Prije odlaska provjeri termin u kinu.' : 'Please confirm showtimes with the cinema.'}</span>
          <SourceLink href={current.site}>{current.title}</SourceLink>
        </div>
      </main>
      <Footer />
    </>
  );
}
