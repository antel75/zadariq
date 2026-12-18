import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Crosshair, LoaderCircle, Search, X } from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { useEvChargers, distanceKm } from '@/hooks/useEvChargers';
import { EvChargerCard } from '@/components/ev/EvChargerCard';
import { EvChargersMap } from '@/components/ev/EvChargersMap';
import { currentChargerId } from '@/components/ev/chargers';
import { normalized, pointFor } from '@/lib/locations/navigation';
import { PageSEO } from '@/components/PageSEO';
import { TipButton } from '@/components/community/TipButton';
import '@/components/ev/ev.css';

type Coordinates = {lat:number; lng:number};
const options = ['Svi', 'CCS', 'Type 2', 'CHAdeMO', 'Tesla Supercharger'];
export default function EvChargers() {
  const { data: chargers = [], isLoading, isError, refetch } = useEvChargers();
  const [user, setUser] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [fast, setFast] = useState(false);
  const [plug, setPlug] = useState(options[0]);
  const [params] = useSearchParams();
  const chosen = currentChargerId(params.get('id') || '');
  const searching = query || fast || plug !== options[0];
  const terms = normalized(query).split(' ').filter(Boolean);
  function reset() {
    setQuery('');
    setFast(false);
    setPlug(options[0]);
  }
  function locate() {
    if (user) {
      setUser(null);
      return;
    }
    const fail = () => { setLocating(false); setError(true); };
    if (!navigator.geolocation) return fail();
    setError(false);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(pos => {
      setUser({lat:pos.coords.latitude, lng:pos.coords.longitude});
      setLocating(false);
    }, fail, {maximumAge:60_000,timeout:8500});
  }

  const rows = chargers.filter(c => {
    if (chosen) return c.id === chosen;
    const words = normalized([c.name,c.operator,c.address,...c.plug_types].join(' '));
    return terms.every(t => words.includes(t)) && (plug === options[0] || c.plug_types.includes(plug))
      && (!fast || (c.power_kw ?? 0) >= 50);
  }).map(c => {
    const point = pointFor(c);
    return {station:c,distance:point && user ? distanceKm(user.lat,user.lng,point.lat,point.lng) : null};
  }).sort((a,b) => {
    if (user && a.distance !== b.distance) return (a.distance ?? Infinity) - (b.distance ?? Infinity);
    return (b.station.power_kw || 0) - (a.station.power_kw || 0) || a.station.name.localeCompare(b.station.name,'hr');
  });

  return <div className="city-page">
    <PageSEO title="EV punionice u Zadru i okolici | ZadarIQ"
      description="Pronađi punionicu prema priključku i snazi. Otvori kartu, provjeri dojave vozača ili javi stanje na lokaciji."
      path="/ev-chargers" />
    <CityHeading title="EV punionice" actions={<EvChargersMap />}
      subtitle="Zadar i okolica. Dostupnost procjenjujemo prema dojavama vozača u zadnjih 30 minuta. Prije polaska provjeri stanje kod operatera." />
    <main className="city-content city-ev">
      {chosen ? <Link to="/ev-chargers" onClick={reset} className="ev-map">Sve punionice</Link> :
        <section className="ev-filter" aria-label="Pronađi punionicu">
          <div className="ev-search">
            <label><Search size={18} aria-hidden />
              <input aria-label="Traži punionicu" type="search" value={query} onChange={event => setQuery(event.target.value)}
                maxLength={100} placeholder="Mjesto, adresa ili operater" />
            </label>
            <button type="button" className="ev-go" disabled={locating} onClick={locate} aria-pressed={!!user}>
              {locating ? <LoaderCircle size={17} className="animate-spin" /> : <Crosshair size={17} />}
              {user ? 'Isključi udaljenost' : locating ? 'Tražim lokaciju…' : 'Najbliže meni'}
            </button>
          </div>
          {error && <p role="status">Lokacija nije dostupna. Upiši mjesto za pretragu.</p>}
          <div className="ev-choices">
            {options.map(p => <button key={p} type="button" aria-pressed={plug === p} onClick={() => setPlug(p)}>{p}</button>)}
            <button type="button" aria-pressed={fast} onClick={() => setFast(!fast)}>50 kW i više</button>
          </div>
        </section>}
      {isError ? <p role="alert" className="ev-message">
        Dohvat punionica nije uspio. <button onClick={() => refetch()}>Pokušaj ponovno</button>
      </p> : isLoading ? <p role="status" className="ev-message">Učitavam punionice…</p> : <>
        <div className="ev-count">
          <span role="status">{!rows.length ? (chosen ? 'Punionica nije dostupna.' : 'Nema rezultata za ovaj odabir.')
            : !chosen && <>Broj lokacija <b>{rows.length}</b> · {user ? 'najbliže prvo' : 'najveća snaga prvo'}</>}</span>
          {searching && !chosen && <button onClick={reset}><X size={15} />Ukloni filtre</button>}
          <TipButton topic="radar" label="Predloži punionicu" context="Nova EV punionica" compact />
        </div>
        <div className="city-grid ev-grid">
          {rows.map(({station,distance}) => <EvChargerCard key={station.id} charger={station} distance={distance} />)}
        </div>
        <p className="ev-message">Neke lokacije dostupne su samo kupcima ili gostima.
          {' '}Položaji dijelom prema <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            © OpenStreetMap suradnicima</a>.</p>
      </>}
    </main>
    <Footer />
  </div>;
}
