import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Hammer,
  Info,
  MapPin,
  Menu,
  Plus,
  Radar,
  Route,
  Search,
  Send,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { stories, sections, featured, findStories, type Section, type Story } from '@/lib/discover/stories';
import { SAVE_KEY, savedStories, mapsLink, storyPath } from '@/lib/discover/guide';
import { savedTripQuery, storeTripQuery } from '@/lib/discover/bookmarks';
import { Panels, type Panel } from '@/components/discover/Panels';
import { TripPlan } from '@/components/discover/TripPlan';
import '@/components/discover/Discover.css';

const Prices = lazy(() =>
  import('@/components/discover/PriceExplorer').then((m) => ({ default: m.PriceExplorer })),
);
const sectionIcons = [null, Utensils, ShoppingBag, Compass, Hammer, Car];

function Wordmark() {
  return (
    <Link className="iq-brand" to="/" aria-label="ZadarIQ početna">
      <svg viewBox="0 0 42 42" width="38" height="38" fill="none" aria-hidden>
        <circle cx="21" cy="21" r="20" fill="#ffce34" />
        <path d="M32.1 9.9 24.7 25l-15 7.3 7.5-15.1Z" fill="#172322" />
        <circle cx="21" cy="21" r="2.85" fill="#ffce34" />
      </svg>
      <span>
        Zadar<span>IQ</span>
      </span>
    </Link>
  );
}

function Masthead({ open, count }: { open: (panel: Panel) => void; count: number }) {
  const { pathname } = useLocation();
  return (
    <header className="iq-top">
      <div className="iq-wrap iq-header">
        <Wordmark />
        <nav className="iq-nav" aria-label="Glavni izbornik">
          <Link
            aria-current={pathname === '/' || pathname.startsWith('/otkrice/') ? 'page' : undefined}
            to="/"
          >
            Otkrića
          </Link>
          <Link aria-current={pathname === '/cijene' ? 'page' : undefined} to="/cijene">
            Usporedi cijene
          </Link>
          <button onClick={() => open('city')}>
            Grad i radar <ChevronDown size={16} />
          </button>
        </nav>
        <div className="iq-quick">
          <button className="iq-round" aria-label="Pretraži" onClick={() => open('search')}>
            <Search />
          </button>
          <Link className="iq-round" aria-label={'Spremljeno (' + count + ')'} to="/spremljeno">
            <Bookmark fill={pathname === '/spremljeno' ? 'currentColor' : 'none'} />
            {count > 0 && <span className="iq-count">{count}</span>}
          </Link>
          <button className="iq-btn iq-yellow iq-tip" onClick={() => open('tip')}>
            <Plus size={19} />
            Dojavi otkriće
          </button>
          <button className="iq-round iq-menu" aria-label="Izbornik" onClick={() => open('menu')}>
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}

type Actions = { saved: string[]; toggle: (item: Story) => void; share: (item: Story) => void };

function Save({ item, actions }: { item: Story; actions: Actions }) {
  const active = actions.saved.includes(item.slug);
  return (
    <button
      aria-pressed={active}
      aria-label={(active ? 'Ukloni iz spremljenih' : 'Spremi') + ' · ' + item.title}
      className="iq-round iq-save"
      onClick={() => actions.toggle(item)}
    >
      <Bookmark fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}

function Feature({
  actions,
  index,
  setIndex,
}: {
  actions: Actions;
  index: number;
  setIndex: (next: number) => void;
}) {
  const x = useRef<number>();
  const item = featured[index];
  const change = (by: number) => setIndex((index + by + featured.length) % featured.length);
  return (
    <section
      className="iq-hero"
      aria-roledescription="vrtuljak"
      aria-label="Izdvojena otkrića"
      onTouchStart={(e) => {
        x.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const delta = x.current - e.changedTouches[0].clientX;
        if (Math.abs(delta) > 60) change(delta > 0 ? 1 : -1);
      }}
    >
      <img className="iq-hero-cover" key={item.image} src={'/otkrica/' + item.image + '.jpg'} alt="" />
      <div className="iq-feature" aria-live="polite">
        <div className="iq-tag">
          <Sparkles size={15} strokeWidth={2.25} />
          {item.feature.label}
        </div>
        <h1>
          <Link state={{ fromFeed: true }} to={storyPath(item)}>
            {item.feature.headline}
          </Link>
        </h1>
        <p>{item.summary}</p>
        <div className="iq-buttons">
          <Link className="iq-btn iq-yellow" state={{ fromFeed: true }} to={storyPath(item)}>
            {index === 0 ? 'Istraži rutu' : 'Pogledaj otkriće'} <ArrowRight size={19} />
          </Link>
          <Save item={item} actions={actions} />
          <button aria-label="Pošalji ekipi" className="iq-round" onClick={() => actions.share(item)}>
            <Send />
          </button>
        </div>
      </div>
      <div className="iq-hero-location">
        <MapPin size={16} />
        {item.location}
      </div>
      <div className="iq-hero-controls">
        <div className="iq-dots">
          {featured.map((f, i) => (
            <button
              key={f.slug}
              aria-label={'Prikaži · ' + f.title}
              onClick={() => setIndex(i)}
              aria-pressed={index === i}
            >
              <span />
            </button>
          ))}
        </div>
        <button className="iq-round" aria-label="Prethodno otkriće" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <button className="iq-round" aria-label="Sljedeće otkriće" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}

function Tile({ item, actions }: { item: Story; actions: Actions }) {
  const { pathname } = useLocation();
  const story =
    storyPath(item) + (item.slug === 'put-do-udina' && pathname === '/spremljeno' ? savedTripQuery() : '');
  const state = { fromFeed: !pathname.startsWith('/otkrice/') };
  return (
    <article className="iq-tile">
      <div className="iq-photo">
        <img loading="lazy" src={'/otkrica/' + item.image + '.jpg'} alt="" />
        {item.tag && <span className="iq-sticker">{item.tag}</span>}
        <Save item={item} actions={actions} />
      </div>
      <div className="iq-tile-body">
        <div className="iq-meta">
          <span>{item.section}</span>
          <span>
            <MapPin size={14} />
            {item.location}
          </span>
          {(item.product || item.slug === 'skampi-i-malvazija') && <small>17. 12. 2026.</small>}
        </div>
        <h3>
          <Link to={story} state={state}>
            {item.title}
          </Link>
        </h3>
        <p>{item.summary}</p>
        <div className="iq-tile-actions">
          <Link to={story} state={state}>
            Istraži <ArrowRight size={16} />
          </Link>
          <button onClick={() => actions.share(item)}>
            <Send size={16} />
            Pošalji ekipi
          </button>
        </div>
      </div>
    </article>
  );
}

function Feed({ actions, savedOnly }: { actions: Actions; savedOnly: boolean }) {
  const [params, setParams] = useSearchParams();
  const [index, setIndex] = useState(0);
  const active = sections.find((s) => s === params.get('rubrika')) || 'Sve';
  const navigate = useNavigate();
  const items = savedOnly ? actions.saved.map((slug) => stories.find((s) => s.slug === slug)) : stories;
  const list = findStories(items, active, '').filter(
    (s) => savedOnly || active !== 'Sve' || s !== featured[index],
  );
  const select = (tab: Section) => setParams(tab === 'Sve' ? {} : { rubrika: tab }, { replace: true });
  function surprise() {
    const pool = list.filter((s) => !actions.saved.includes(s.slug));
    const choice = pool.length ? pool : list;
    navigate(storyPath(choice[Math.floor(Math.random() * choice.length)]), { state: { fromFeed: true } });
  }
  return (
    <>
      {!savedOnly && <Feature actions={actions} index={index} setIndex={setIndex} />}
      <section className="iq-feed">
        <div className="iq-feed-head">
          {savedOnly ? (
            <h1>Spremljeno</h1>
          ) : (
            <h2>
              Vrijedi otkriti<span>.</span>
            </h2>
          )}
          {!savedOnly && list.length > 0 && (
            <button className="iq-surprise" onClick={surprise}>
              <Shuffle size={18} />
              Iznenadi me
            </button>
          )}
        </div>
        {savedOnly && (
          <p className="iq-fine">
            Tvoja otkrića na ovom uređaju. Željene cijene pronađi u{' '}
            <Link to="/cijene?moje=1">Mojim cijenama</Link>.
          </p>
        )}
        {items.length > 0 && (
          <div className="iq-filters" role="group" aria-label="Kategorije">
            {sections.map((s, i) => {
              const Icon = sectionIcons[i];
              if (savedOnly && i > 0 && !items.some((item) => item.section === s)) return null;
              return (
                <button key={s} onClick={() => select(s)} aria-pressed={s === active}>
                  {Icon && <Icon size={16} />}
                  {s}
                </button>
              );
            })}
          </div>
        )}
        {list.length ? (
          <div className="iq-grid">
            {list.map((s) => (
              <Tile key={s.slug} item={s} actions={actions} />
            ))}
          </div>
        ) : (
          <div className="iq-blank">
            <Bookmark size={36} />
            <h2>
              {items.length ? 'U ovoj kategoriji nema spremljenih otkrića' : 'Još nema spremljenih otkrića'}
            </h2>
            <p>Dodirni oznaku na fotografiji da ti otkriće ostane pri ruci.</p>
            <Link className="iq-btn iq-yellow" to={items.length ? '/spremljeno' : '/'}>
              {items.length ? 'Sva spremljena' : 'Istraži otkrića'} <ArrowRight size={18} />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

function Detail({ item, actions }: { item: Story; actions: Actions }) {
  const location = useLocation();
  const navigate = useNavigate();
  const trip = item.slug === 'put-do-udina';
  const also = stories
    .filter(
      (s) => s !== item && (s.related === item.slug || item.related === s.slug || item.section === s.section),
    )
    .slice(0, 3);
  return (
    <article className="iq-detail">
      <div className="iq-detail-top">
        <Link
          to="/"
          onClick={(e) => {
            if (location.state?.fromFeed && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              navigate(-1);
            }
          }}
        >
          <ArrowLeft size={17} /> Natrag
        </Link>
        <div className="iq-buttons">
          <Save item={item} actions={actions} />
          <button className="iq-btn iq-yellow" onClick={() => actions.share(item)}>
            <Send size={17} />
            Pošalji ekipi
          </button>
        </div>
      </div>
      <div className="iq-article-layout">
        <div className="iq-article-content">
          <div className="iq-meta">
            <span>{item.section}</span>
            <span>
              <MapPin size={14} />
              {item.location}
            </span>
            {(item.product || item.slug === 'skampi-i-malvazija') && <small>17. 12. 2026.</small>}
          </div>
          <h1>{item.title}</h1>
          <p className="iq-lead">{item.summary}</p>
          {trip && (
            <a className="iq-mobile-action" href="#ruta">
              <Route size={17} />
              Složi svoju rutu <ArrowRight size={16} />
            </a>
          )}
          {item.product && (
            <Link className="iq-mobile-action" to={'/cijene?ean=' + item.product}>
              Izračunaj uštedu <ArrowRight size={16} />
            </Link>
          )}
          <img className="iq-article-img" src={'/otkrica/' + item.image + '.jpg'} alt="" />
          <div className="iq-figure-info">Ilustracija izrađena uz pomoć AI-ja</div>
          {item.detail.map(([title, text]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
          {(trip || item.slug === 'ipertosano') && <TripPlan variant={trip ? 'route' : 'cost'} />}
          <div className="iq-note">
            <Info size={20} />
            <span>{item.note}</span>
          </div>
          <div className="iq-links">
            <h2>Izvori i preporuke</h2>
            {item.sources.map(([label, link]) => (
              <a target="_blank" rel="noopener noreferrer" key={link} href={link}>
                {label}
                <ExternalLink size={16} />
              </a>
            ))}
          </div>
        </div>
        <aside className="iq-actions">
          {item.product && (
            <Link className="iq-btn iq-yellow" to={'/cijene?ean=' + item.product}>
              Izračunaj uštedu <ArrowRight size={18} />
            </Link>
          )}
          {trip && (
            <a className="iq-btn iq-yellow" href="#ruta">
              <Route size={19} />
              Složi svoju rutu
            </a>
          )}
          {item.stop && (
            <>
              <h3>{item.stop.name}</h3>
              <p>{item.stop.address}</p>
              <a
                className="iq-btn iq-yellow"
                target="_blank"
                rel="noopener noreferrer"
                href={mapsLink(item.stop.address)}
              >
                <MapPin size={18} />
                Otvori na karti
              </a>
            </>
          )}
          {item.slug === 'tenuta-stella' && (
            <a
              className="iq-btn iq-outline"
              href={item.sources[0][1]}
              target="_blank"
              rel="noopener noreferrer"
            >
              Provjeri termine <ExternalLink size={16} />
            </a>
          )}
          {item.slug === 'punjenje' && (
            <Link to="/radar?layer=ev" className="iq-btn iq-yellow">
              <Radar size={17} />
              Pronađi punjač
            </Link>
          )}
          {item.related && (
            <Link className="iq-btn iq-outline" to={'/otkrice/' + item.related}>
              <Route size={18} />
              Pogledaj cijeli izlet
            </Link>
          )}
          <button className="iq-btn iq-outline" onClick={() => actions.share(item)}>
            <Send size={17} />
            Pošalji ekipi
          </button>
        </aside>
      </div>
      {also.length > 0 && (
        <div className="iq-feed">
          <h2>Još za otkriti</h2>
          <div className="iq-grid">
            {also.map((s) => (
              <Tile key={s.slug} item={s} actions={actions} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

export default function Discover() {
  const { slug } = useParams();
  const { pathname: currentPath, search, hash } = useLocation();
  const pathname = currentPath.replace(/\/$/, '') || '/';
  const item = stories.find((s) => s.slug === slug);
  const prices = pathname === '/cijene';
  const savedOnly = pathname === '/spremljeno';
  const [panel, setPanel] = useState<Panel | null>(null);
  const [saved, setSaved] = useState(savedStories);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (slug === 'put-do-udina' && saved.includes(slug) && new URLSearchParams(search).has('stanice')) {
      try {
        storeTripQuery(new URLSearchParams(search));
      } catch {
        setNotice('Odabir stanica nije spremljen na uređaju.');
      }
    }
  }, [slug, search, saved]);
  useEffect(() => {
    const sync = () => setSaved(savedStories());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (hash === '#ruta') document.getElementById('ruta')?.scrollIntoView();
    else window.scrollTo(0, 0);
    setPanel(null);
  }, [pathname, hash]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(id);
  }, [notice]);
  function toggle(story: Story) {
    const id = story.slug;
    const remove = saved.includes(id);
    const next = remove ? saved.filter((s) => s !== id) : [id, ...saved];
    try {
      if (!remove && id === 'put-do-udina') storeTripQuery(new URLSearchParams(search));
      localStorage.setItem(SAVE_KEY, JSON.stringify(next));
      setSaved(next);
      setNotice(remove ? 'Uklonjeno iz spremljenih' : 'Spremljeno na ovom uređaju');
    } catch {
      setNotice('Spremanje nije dostupno u ovom pregledniku.');
    }
  }
  const actions = { saved, toggle, share: setPanel };
  const pageTitle =
    (item?.title || (prices ? 'Usporedi cijene' : savedOnly ? 'Spremljeno' : 'Otkrića iz Zadra i šire')) +
    ' · ZadarIQ';
  const description =
    item?.summary ||
    'Otkrij kamo otići, što kušati i gdje kupiti povoljnije. Spremi dobre ideje i pošalji ih ekipi.';
  const url = 'https://www.zadariq.city' + pathname;
  return (
    <div className="iq-app" lang="hr">
      <Helmet>
        <title>{pageTitle}</title>
        <link rel="canonical" href={url} />
        <meta name="description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:type" content={item ? 'article' : 'website'} />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={description} />
        <meta
          name="twitter:image"
          content={'https://www.zadariq.city/otkrica/' + (item?.image || 'collio') + '.jpg'}
        />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={description} />
        <meta
          property="og:image"
          content={'https://www.zadariq.city/otkrica/' + (item?.image || 'collio') + '.jpg'}
        />
        {(savedOnly || (slug && !item)) && <meta name="robots" content="noindex" />}
      </Helmet>
      <Masthead open={setPanel} count={saved.length} />
      <main className="iq-wrap">
        {prices ? (
          <Suspense fallback={<div className="iq-blank">Učitavanje cijena…</div>}>
            <Prices key={new URLSearchParams(search).get('q') ?? ''} />
          </Suspense>
        ) : !slug ? (
          <Feed actions={actions} savedOnly={savedOnly} />
        ) : item ? (
          <Detail key={item.slug} item={item} actions={actions} />
        ) : (
          <div className="iq-blank">
            <h1>Nema tog otkrića</h1>
            <Link to="/">Povratak na naslovnicu</Link>
          </div>
        )}
        {!prices && !slug && (
          <div className="iq-lead-tip">
            <div>
              <h2>Što si ti otkrio?</h2>
              <p>Pošalji nam ono što bi odmah javio ekipi.</p>
            </div>
            <button className="iq-btn iq-yellow" onClick={() => setPanel('tip')}>
              <Plus size={18} />
              Dojavi otkriće
            </button>
          </div>
        )}
      </main>
      <footer className="iq-footer">
        <div className="iq-wrap">
          <Wordmark />
          <div className="iq-footer-links">
            <Link to="/grad">Gradski vodič</Link>
            <Link to="/radar">Radar</Link>
            <Link to="/pravne-informacije">Pravne informacije</Link>
            <Link to="/privacy">Privatnost</Link>
          </div>
          <p>
            Izvori su uz svako otkriće. Cijene, dostupnost i radno vrijeme mogu se promijeniti. Fotografije su
            AI ilustracije.
          </p>
        </div>
      </footer>
      {panel && <Panels panel={panel} close={() => setPanel(null)} open={setPanel} />}
      {notice && (
        <div className="iq-toast" role="status">
          <Check size={18} />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Zatvori">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
