import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, MapPin, Route } from 'lucide-react';
import { directions, selectedStops, stopIds, place } from '@/lib/discover/route';
import { routeStops } from '@/lib/discover/stories';
import { euros, parseCents } from '@/lib/discover/money';
import './TripPlan.css';

function Itinerary() {
  const { state, hash } = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const selected = selectedStops(params);
  const url = directions(routeStops.filter((_, i) => selected.includes(stopIds[i])));

  function toggle(id: string) {
    const next = new URLSearchParams(params);
    const active = stopIds.filter((s) => (s === id ? !selected.includes(s) : selected.includes(s)));
    next.set('stanice', active.join('') || '0');
    navigate({ search: next.toString(), hash }, { replace: true, preventScrollReset: true, state });
  }

  return (
    <section className="trip-box" id="ruta" aria-label="Stanice na ruti">
      <h2>Složi izlet iz Zadra</h2>
      <p className="trip-hint">Označi gdje želiš stati. Tvoj izbor ostaje u poveznici.</p>
      <ol className="trip-stops">
        {routeStops.map((stop, i) => {
          const id = stopIds[i];
          const checked = selected.includes(id);
          return (
            <li key={stop.name} data-selected={checked}>
              <label>
                <span aria-hidden className="trip-num">
                  {id}
                </span>
                <strong>{stop.name}</strong>
                <input type="checkbox" checked={checked} aria-label={stop.name} onChange={() => toggle(id)} />
                <span className="trip-desc">{stop.description}</span>
              </label>
              <a
                className="trip-map"
                href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place(stop))}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin size={14} aria-hidden />
                {stop.address}
                <ArrowUpRight size={14} aria-hidden />
              </a>
            </li>
          );
        })}
      </ol>
      <div className="trip-actions">
        {url ? (
          <a className="trip-open" target="_blank" rel="noopener noreferrer" href={url}>
            <Route size={18} aria-hidden />
            Otvori rutu
            <ArrowUpRight size={16} aria-hidden />
          </a>
        ) : (
          <button className="trip-open" type="button" disabled>
            Otvori rutu
          </button>
        )}
        <span aria-live="polite">
          {url ? `Odabrano ${selected.length} od ${routeStops.length}` : 'Odaberi barem jednu stanicu.'}
        </span>
      </div>
    </section>
  );
}

const fields = [
  ['home', 'Košarica u Zadru (€)'],
  ['italy', 'Ista u Italiji (€)'],
  ['travel', 'Put u oba smjera (€)'],
  ['families', 'Broj obitelji'],
] as const;

function TripCost() {
  const [values, setValues] = useState({ home: '300', italy: '230', travel: '100', families: '2' });
  const home = parseCents(values.home);
  const italy = parseCents(values.italy);
  const travel = parseCents(values.travel);
  const families = /^[1-9]\d?$/.test(values.families) ? Number(values.families) : null;
  const share = travel !== null && families ? Math.round(travel / families) : null;
  const difference = home !== null && italy !== null && share !== null ? home - italy - share : null;
  return (
    <section className="trip-box" aria-label="Izračun uštede na putu">
      <h2>Isplati li se put?</h2>
      <p className="trip-hint">
        Iznosi su primjer. Upiši cijene košarice za jednu obitelj i ukupan trošak puta koji dijelite.
      </p>
      <div className="trip-fields">
        {fields.map(([id, label]) => {
          const count = id === 'families';
          return (
            <label key={id}>
              {label}
              <input
                inputMode={count ? 'numeric' : 'decimal'}
                value={values[id]}
                aria-invalid={count ? !families : parseCents(values[id]) === null}
                onChange={(event) => setValues({ ...values, [id]: event.target.value })}
              />
            </label>
          );
        })}
      </div>
      {difference === null ? (
        <p role="alert">
          {!families
            ? 'Upiši broj obitelji od 1 do 99.'
            : 'Upiši nenegativne iznose s najviše dvije decimale.'}
        </p>
      ) : (
        <div className="trip-result" role="status">
          <div>
            {difference > 0
              ? 'Ušteda po obitelji'
              : difference < 0
                ? 'Dodatni trošak po obitelji'
                : 'Ukupni trošak je jednak'}
            <small>Tvoj dio puta iznosi {euros(share)}</small>
          </div>
          <strong>{euros(Math.abs(difference))}</strong>
        </div>
      )}
    </section>
  );
}

export function TripPlan({ variant }: { variant: 'route' | 'cost' }) {
  return (
    <div className="iq-trip">
      {variant === 'route' && <Itinerary />}
      <TripCost />
    </div>
  );
}
