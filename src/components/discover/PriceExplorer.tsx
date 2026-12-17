import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  compare,
  euros,
  findProducts,
  GLUE_EAN,
  loadTargets,
  parseCents,
  PRICE_DATE,
  products,
  sources,
  TARGET_KEY,
  type PriceProduct,
  type PriceTargets,
} from '@/lib/discover/prices';
import './PriceExplorer.css';

const pageSize = 6;

export function PriceExplorer() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(0);
  const [targets, setTargets] = useState(loadTargets);
  const [mine, setMine] = useState(params.get('moje') === '1');
  const [expanded, setExpanded] = useState(!!query || mine);
  const matches = findProducts(query).filter((p) => !mine || targets[p.ean]);
  const selected = params.get('ean');
  const product =
    selected && !mine && !query
      ? products.find((p) => p.ean === selected)
      : (matches.find((p) => p.ean === selected) ?? matches[0]);
  const last = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const count = Object.keys(targets).length;

  function choose(ean: string) {
    setParams({ ean }, { replace: true });
    setExpanded(false);
    setQuery('');
    setPage(0);
  }

  return (
    <div className="iq-prices">
      <header>
        <h1>Usporedi cijene</h1>
        <p>
          {products.length} artikala s istim barkodom · Cjenici od {PRICE_DATE}
        </p>
      </header>
      <div className="px-grid">
        <section className="px-card px-catalog" aria-label="Pretraga artikala">
          <div className="px-switch">
            <button
              type="button"
              aria-pressed={!mine}
              onClick={() => {
                setMine(false);
                setPage(0);
                setExpanded(true);
                setQuery('');
              }}
            >
              Svi artikli
            </button>
            <button
              type="button"
              aria-pressed={mine}
              onClick={() => {
                setMine(true);
                setPage(0);
                setExpanded(true);
                setQuery('');
              }}
            >
              <Bookmark size={15} />
              Moje cijene ({count})
            </button>
          </div>
          <div className="px-search">
            <Search size={19} aria-hidden />
            <input
              aria-label="Traži naziv ili barkod"
              placeholder="Naziv ili barkod"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
                setExpanded(true);
              }}
              onFocus={() => setExpanded(true)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && matches[start]) choose(matches[start].ean);
                if (event.key === 'Escape') setExpanded(false);
              }}
            />
            {(query || expanded) && (
              <button
                type="button"
                aria-label="Očisti pretragu"
                onClick={() => {
                  setQuery('');
                  setPage(0);
                  setExpanded(false);
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="px-items" data-open={expanded || !product}>
            {matches.slice(start, start + pageSize).map((item) => (
              <button
                type="button"
                className="px-item"
                key={item.ean}
                aria-pressed={item === product}
                onClick={() => choose(item.ean)}
              >
                <span>
                  {item.name}
                  {targets[item.ean] !== undefined && (
                    <small>
                      <Bookmark size={12} fill="currentColor" /> Cilj {euros(targets[item.ean])}
                    </small>
                  )}
                </span>
                <span className="px-item-price">
                  {euros(item.low)}
                  <ChevronRight size={16} />
                </span>
              </button>
            ))}
            {matches.length === 0 && (
              <p className="px-empty" role="status">
                {mine && !count
                  ? 'Spremi željenu cijenu uz artikl i pojavit će se ovdje.'
                  : 'Nema rezultata. Pokušaj s kraćim nazivom ili barkodom.'}
              </p>
            )}
            {!!matches.length && (
              <div className="px-nav">
                <small aria-live="polite">
                  {start + 1}–{Math.min(start + pageSize, matches.length)} od {matches.length}
                </small>
                <button
                  type="button"
                  aria-label="Prethodna stranica"
                  disabled={!current}
                  onClick={() => setPage(current - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  aria-label="Sljedeća stranica"
                  disabled={current === last}
                  onClick={() => setPage(current + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </div>
        </section>
        {product ? (
          <Calculation key={product.ean} product={product} targets={targets} setTargets={setTargets} />
        ) : matches.length ? (
          <section className="px-card">
            <h2>Artikl nije u ovom cjeniku</h2>
            <p>Odaberi drugi artikl za usporedbu.</p>
          </section>
        ) : null}
      </div>
    </div>
  );
}

interface CalculationProps {
  product: PriceProduct;
  targets: PriceTargets;
  setTargets: (targets: PriceTargets) => void;
}

function Calculation({ product, targets, setTargets }: CalculationProps) {
  const { ean, first, second, name, alternate, low, gap } = product;
  const glue = ean === GLUE_EAN;
  const [qty, setQty] = useState(glue ? '40' : '1');
  const [costA, setCostA] = useState('0');
  const [costB, setCostB] = useState('0');
  const total = compare(product, qty, costA, costB);
  const [desired, setDesired] = useState(
    targets[ean] ? (targets[ean] / 100).toFixed(2).replace('.', ',') : '',
  );
  const [error, setError] = useState('');
  const target = targets[ean];
  const shop = glue ? 'Fero-Term' : 'Konzum Zadar';
  const percent = ((100 * gap) / Math.max(first, second)).toLocaleString('hr-HR', {
    maximumFractionDigits: 1,
  });
  const shops = [
    {
      title: 'Pevex web',
      amount: first,
      sum: total?.first,
      fee: costA,
      change: setCostA,
      text: name,
      link: glue ? sources.glue : sources.pevex,
    },
    {
      title: shop,
      amount: second,
      sum: total?.second,
      fee: costB,
      change: setCostB,
      text: alternate,
      link: glue ? sources.feroTerm : sources.konzum,
    },
  ];

  function save(remove = false) {
    const updated = { ...targets };
    if (remove) {
      delete updated[ean];
    } else {
      const cents = parseCents(desired);
      if (!cents) return setError('Upiši pozitivnu cijenu u eurima, s najviše dvije decimale.');
      updated[ean] = cents;
    }
    try {
      localStorage.setItem(TARGET_KEY, JSON.stringify(updated));
      setTargets(updated);
      if (remove) setDesired('');
      setError('');
    } catch {
      setError('Tvoj preglednik ne dopušta spremanje cijena.');
    }
  }

  return (
    <section className="px-card px-calc" aria-label="Izračun troška">
      <h2>{name}</h2>
      <div className="px-meta">
        <span>EAN {ean}</span>
        <span>{gap ? `Razlika od ${percent} % po komadu` : 'Jednaka cijena'}</span>
      </div>
      <div className="px-quantity">
        <label htmlFor="px-qty">
          {glue ? 'Broj vreća' : 'Količina'}
          {glue && total && <small>{Number(qty) * 25} kg</small>}
        </label>
        <div className="px-step">
          <button
            type="button"
            aria-label="Smanji količinu"
            disabled={Number(qty) <= 1}
            onClick={() => setQty(String(Number(qty) - 1))}
          >
            <Minus size={16} />
          </button>
          <input
            id="px-qty"
            inputMode="numeric"
            value={qty}
            maxLength={4}
            onChange={(event) => {
              if (/^\d*$/.test(event.target.value)) setQty(event.target.value);
            }}
          />
          <button
            type="button"
            aria-label="Povećaj količinu"
            disabled={Number(qty) >= 9999}
            onClick={() => setQty(String(Number(qty) + 1))}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <div className="px-pair">
        {shops.map((store) => (
          <div className="px-store" key={store.title}>
            <h3>{store.title}</h3>
            <span>
              {euros(store.amount)} / {glue ? 'vreća' : 'kom'}
            </span>
            <label>
              Put ili dostava (€)
              <input
                aria-label={`Put ili dostava za ${store.title} (€)`}
                inputMode="decimal"
                value={store.fee}
                onChange={(e) => store.change(e.target.value)}
                onFocus={(e) => e.target.select()}
                maxLength={10}
              />
            </label>
            <small>Ukupno</small>
            <strong>{total ? euros(store.sum) : '—'}</strong>
          </div>
        ))}
      </div>
      <div className="px-saving" aria-live="polite">
        {total ? (
          <>
            <span>
              {total.gap
                ? `Povoljnije · ${total.first < total.second ? 'Pevex web' : shop}`
                : 'Jednak ukupni trošak'}
            </span>
            <strong>
              {total.gap > 0 && '−'}
              {euros(total.gap)}
            </strong>
          </>
        ) : (
          <span>Upiši 1–9999 komada i nenegativne troškove s najviše dvije decimale.</span>
        )}
      </div>
      <form
        className="px-target"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label htmlFor="px-want">Moja željena cijena po {glue ? 'vreći' : 'komadu'} (€)</label>
        <div>
          <input
            id="px-want"
            inputMode="decimal"
            placeholder={(low / 100).toFixed(2).replace('.', ',')}
            value={desired}
            onChange={(event) => {
              setDesired(event.target.value);
              setError('');
            }}
            maxLength={10}
          />
          <button type="submit">
            <Bookmark size={16} />
            {target ? 'Ažuriraj' : 'Spremi'}
          </button>
          {target && (
            <button type="button" aria-label="Ukloni željenu cijenu" onClick={() => save(true)}>
              <X size={17} />
            </button>
          )}
        </div>
        {error && <span role="alert">{error}</span>}
        <p role="status">
          {target && (
            <>
              <Check size={16} /> Spremljeno {euros(target)} ·{' '}
              {low <= target ? 'Unutar cilja' : 'Iznad cilja'} prema cjeniku
            </>
          )}
        </p>
        <small>Samo na ovom uređaju, bez automatskih obavijesti.</small>
      </form>
      <details>
        <summary>Izvori i uvjeti kupnje</summary>
        <p>
          Cijene od {PRICE_DATE} Usporedba vrijedi za navedena dva cjenika. Provjeri zalihe, kartice vjernosti
          i količinske popuste prije polaska.
        </p>
        {shops.map((store) => (
          <p key={store.title}>
            <a href={store.link} target="_blank" rel="noopener noreferrer">
              {store.title}
              {!glue && ' (CSV)'} <ExternalLink size={13} />
            </a>{' '}
            · {store.text}
          </p>
        ))}
        {!glue && (
          <p>
            Konzum, Ulica Bleiburških žrtava 17, Zadar. Nazivi su preuzeti iz cjenika. Moguće su pogreške
            trgovaca.
          </p>
        )}
      </details>
    </section>
  );
}
