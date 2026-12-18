import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Car, ChevronDown, ChevronLeft,
  ChevronRight, Clock3, CloudSun, Compass, MapPin, Navigation, Ship, Signpost,
} from 'lucide-react';
import { PageSEO } from '@/components/PageSEO';
import { Footer } from '@/components/Footer';
import { TipButton } from '@/components/community/TipButton';
import { ShareAction } from '@/components/ShareAction';
import { useOutingDates, displayDay } from '@/components/outings/calendar';
import { addDays } from '@/lib/radar/calendar';
import { archiveWeek, findTrip, firstMonday, getTripsForWeek, mondayOf, tripExtras, tripMap, tripPath } from '@/lib/trips';
import { trips, type Trip } from '@/data/guides/trips';
import { eventPath, type CityEvent } from '@/lib/events/calendar';
import '@/components/outings/Outings.css';
import './Izleti.css';

const dateLabel = (day: string) => displayDay(day, 'hr', { month: 'long', day: 'numeric' });
const weekPath = (monday: string, current: string) => monday === current ? '/izleti' : '/izleti?tjedan=' + monday;

function extraLabel(e: CityEvent) {
  const end = e.event_date_to;
  const dates = dateLabel(e.event_date_from) + (end && end !== e.event_date_from ? ' – ' + dateLabel(end) : '');
  return dates + (e.time ? ' u ' + e.time : '') + ' · ' + e.title;
}

function Plan({ trip, selected, today, hour }: { trip: Trip; selected: boolean; today: string; hour: number }) {
  const { event, offer } = tripExtras(trip, today, hour);
  const Mode = trip.mode === 'Autom' ? Car : Ship;
  const path = tripPath(trip);
  const message = [trip.place + ' · ' + trip.title, trip.lead, offer, event && extraLabel(event)].filter(Boolean).join('\n');
  return (
    <article className={'outing-tile outing-card trip-card' + (selected ? ' trip-selected' : '')}>
      <div className="outing-body">
        <div className="trip-meta">
          <span className="trip-town"><MapPin size={16} aria-hidden />{trip.place}</span>
          <div className="outing-details">
            <span><Mode size={16} aria-hidden />{trip.mode}</span>
            <span><Clock3 size={15} aria-hidden />{trip.duration}</span>
          </div>
        </div>
        <h2 className="outing-title">{selected ? trip.title : <Link to={path}>{trip.title}</Link>}</h2>
        <p>{trip.lead}</p>
        {offer && <p className="trip-offer">{offer}</p>}
        {event && <Link className="trip-extra" to={eventPath(event)}>
          <CalendarDays size={18} aria-hidden />
          <span>{extraLabel(event)}{event.venue && <small>{[event.venue, event.location].filter(Boolean).join(', ')}</small>}
            {selected && event.description && <small>{event.description}</small>}
          </span>
          <ChevronRight size={17} aria-hidden />
        </Link>}
        {selected && (
          <>
            <ol className="trip-stops">
              {trip.stops.map((stop, index) => {
                const [name, place, note] = stop;
                const route = tripMap(stop, index === 0);
                return (
                  <li key={name}>
                    <h3>{name}</h3>
                    <p>{note}</p>
                    {route.url && <a className="outing-link" href={route.url} target="_blank" rel="noopener noreferrer"
                      aria-label={route.label + ' · ' + name + ', ' + place}>
                      {route.navigating ? <Navigation size={15} /> : <MapPin size={15} />}
                      {route.label}
                    </a>}
                  </li>
                );
              })}
            </ol>
            <div className="trip-tip"><Signpost size={19} aria-hidden /><p>{trip.tip}</p></div>
            <div className="trip-sources">
              <small>Izvori pregledani {displayDay(trip.checkedOn, 'hr', { dateStyle: 'long' })}</small>
              <div>{trip.sources.map(([label, url]) => <a key={url} className="outing-link"
                href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={14} /></a>)}</div>
              <small>Oznake mjesta na karti mogu biti u središtu lokacije. Podaci © <a className="underline" href="https://www.openstreetmap.org/copyright"
                target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL) · <Link to="/data-sources" className="underline">DGU i izvori</Link>.</small>
            </div>
          </>
        )}
        <div className="outing-foot">
          {selected ? <TipButton topic="izlet" compact label="Dojavi promjenu" subject={trip.place} context={trip.title} />
            : <Link className="outing-link" to={path} aria-label={'Otvori plan · ' + trip.place}>
              Otvori plan <ArrowRight size={17} aria-hidden /></Link>}
          <ShareAction title={trip.title} text={message} path={path} />
        </div>
      </div>
    </article>
  );
}

export default function Izleti() {
  const [params] = useSearchParams();
  const { today, hour } = useOutingDates();
  const current = mondayOf(today);
  const requested = params.get('izlet');
  const week = requested ? current : archiveWeek(params.get('tjedan'), today) || current;
  const selected = requested && findTrip(requested);
  const previous = addDays(week, -7);
  const next = addDays(week, 7);
  const archive = week !== current;
  const list = selected ? [selected] : getTripsForWeek(week);
  const weekLabel = dateLabel(week) + ' – ' + displayDay(addDays(week, 6), 'hr', { dateStyle: 'long' });
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    top.current?.scrollIntoView?.({ block: 'start' });
  }, [week, requested]);

  return (
    <>
      <PageSEO title={selected ? selected.title + ' | ZadarIQ' : 'Gdje na izlet? | ZadarIQ'}
        description={selected ? selected.lead : 'Svaki tjedan tri ideje za izlet iz Zadra. Pogledaj plan obilaska, prijevoz i savjete prije puta.'}
        path={selected ? tripPath(selected) : '/izleti'} />
      <main className="iq-wrap outing trip-page" lang="hr" ref={top}>
        <nav className="trip-tools" aria-label="Gradski vodič">
          <Link className="outing-link" to={selected || archive ? '/izleti' : '/grad'}>
            <ArrowLeft size={16} aria-hidden />{selected || archive ? 'Izleti ovog tjedna' : 'Gradski vodič'}
          </Link>
          <Link className="outing-link" to="/prognoza"><CloudSun size={18} aria-hidden />Prognoza za Zadar</Link>
        </nav>
        <header className={'trip-banner' + (selected ? ' trip-banner-small' : '')}>
          <img alt="" src="/otkrica/izleti.jpg" />
          <div>
            <span><Compass size={18} aria-hidden />{selected ? 'Plan izleta' : archive ? 'Arhiva izleta' : 'Iz Zadra u jednom danu'}</span>
            <h1>Gdje na izlet<span>?</span></h1>
            {!selected && <><p>Tri prijedloga svakog ponedjeljka.</p>
              <TipButton topic="izlet" label="Predloži izlet" />
            </>}
          </div>
          <small>AI ilustracija</small>
        </header>
        {requested && !selected && <p role="status">Traženi plan nije dostupan. Pogledaj ovotjedne prijedloge.</p>}
        {!selected && <div className="trip-week">
          <h2>{weekLabel}</h2>
          <nav aria-label="Arhiva tjednih prijedloga">
            {week > firstMonday && <Link className="outing-link" to={weekPath(previous, current)}>
              <ChevronLeft size={17} />Prethodni tjedan</Link>}
            {archive && <Link className="outing-link" to={weekPath(next, current)}>Sljedeći tjedan<ChevronRight size={17} /></Link>}
            <ShareAction title={'Izleti · ' + weekLabel} label="Podijeli izbor" path={'/izleti?tjedan=' + week}
              text={'Gdje na izlet? ' + weekLabel + '\n' + list.map(t => t.place + ' · ' + t.title).join('\n')} />
          </nav>
        </div>}
        {archive && <p className="trip-archive">Izbor iz arhive. Za ove rute prikazujemo samo još važeće najave.</p>}
        <div className={selected ? 'trip-detail' : 'trip-grid'}>
          {list.map(trip => <Plan key={trip.slug} trip={trip} selected={!!selected} today={today} hour={hour} />)}
        </div>
        <p className="trip-disclaimer">Trajanje je okvirno. Prije polaska provjeri cijene, vremenske uvjete na odredištu i raspored prijevoza kod organizatora.</p>
        <details className="trip-catalog" key={requested}>
          <summary>Svi planovi izleta ({trips.length})<ChevronDown size={20} /></summary>
          <div>{trips.map(t => <Link key={t.slug} to={tripPath(t)} aria-current={t.slug === requested ? 'page' : undefined}>
            <span>{t.place}<small>{t.title}</small></span><ArrowRight size={17} aria-hidden />
          </Link>)}</div>
        </details>
        <section className="trip-invite">
          <div>
            <h2 className="outing-title">Znaš mjesto koje vrijedi posjetiti?</h2>
            <p>Pošalji nam svoj plan, koliko te koštao i što bi drugi trebali znati prije polaska.</p>
          </div>
          <TipButton topic="izlet" label="Predloži izlet" />
        </section>
      </main>
      <Footer />
    </>
  );
}
