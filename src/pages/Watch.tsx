import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowUpRight, ArrowRight, ArrowLeft, Bookmark, Check, ChevronDown, Clapperboard,
  Eye, RotateCcw, Shuffle, Ticket, Tv, Film, Clock3,
} from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { TipButton } from '@/components/community/TipButton';
import { ShareAction } from '@/components/ShareAction';
import { useForecastClock } from '@/hooks/useWeather';
import { choices, currentPicks, duration, finish, formatName, initialChoice, screening, seenKey, watchPath, type Choice } from '@/lib/watch/guide';
import type { WatchPick } from '@/lib/watch/types';
import './Watch.css';

const formats = [
  ['all', 'Za mene', Clapperboard], ['film', 'Film', Film], ['series', 'Serija', Tv], ['cinema', 'Kino', Ticket],
] as const;
const moods = { all: 'Sve', lagano: 'Lagano', napeto: 'Napeto', zajedno: 'Za društvo', drugacije: 'Drugačije' };
const dayLabel = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', day: 'numeric', month: 'long' });
function readList(key: string) {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : [];
  } catch { return []; }
}

function useList(key: string) {
  const [values, set] = useState(() => readList(key));
  const [failed, setFailed] = useState(false);
  function write(next: string[]) {
    set(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setFailed(false); }
    catch { setFailed(true); }
  }
  return {
    values, failed,
    toggle: (id: string) => write(values.includes(id) ? values.filter(v => v !== id) : [id, ...values].slice(0, 150)),
    clear: () => write([]),
  };
}

function Cover({ item, now, saved, save, hide }: {
  item: WatchPick; now: Date; saved: boolean; save: () => void; hide?: () => void;
}) {
  const cinema = item.format === 'cinema';
  const when = cinema ? screening(item, now) : '';
  const free = item.platform === 'croatian.film';
  return <article className="watch-cover" data-mood={item.mood}>
    <div className="watch-art" aria-hidden>
      <img src="/gledaj.svg" alt="" width="580" height="420" />
    </div>
    <div className="watch-copy">
      <div className="watch-eyebrow">{formatName[item.format]} <i /> {item.platform} {free && <span>Besplatno</span>}</div>
      <h2>{item.title}</h2>
      <p className="watch-data">{item.year}. <i /> {item.genre} <i /> {duration(item)}</p>
      <h3>{item.hook}</h3>
      <p>{item.why}</p>
      <p className="watch-skip"><strong>Preskoči večeras</strong> {item.skip}</p>
      <div className="watch-when">
        <Clock3 size={17} aria-hidden />
        {cinema ? when : (item.format === 'series' ? 'Ako kreneš sad, prva epizoda završava ' : 'Ako kreneš sad, film završava ') + finish(item, now) + '.'}
      </div>
      {item.note && <p className="watch-note">{item.note}</p>}
      <div className="watch-actions">
        <a href={item.url} target="_blank" rel="noopener noreferrer">
          {cinema ? 'Provjeri projekciju' : 'Otvori ' + item.platform} <ArrowUpRight size={17} />
        </a>
        <button type="button" aria-pressed={saved} onClick={save} aria-label={saved ? 'Ukloni s popisa' : 'Spremi za poslije'}
          title={saved ? 'Ukloni s popisa' : 'Spremi za poslije'}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></button>
        <ShareAction compact title={item.title} text={['Gledamo?', item.title, item.platform, when, duration(item), item.hook].filter(Boolean).join(' · ')} path={watchPath(item)} />
      </div>
      <div className="watch-meta">
        <span>Provjereno {dayLabel.format(new Date(item.checkedOn + 'T12:00Z'))}</span>
        {hide && <button type="button" onClick={hide}><Eye size={16} /> Već gledao</button>}
      </div>
    </div>
  </article>;
}

export default function Watch() {
  const { id } = useParams();
  const now = new Date(useForecastClock());
  const items = currentPicks(now);
  const lead = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<Choice>(initialChoice);
  const [spotlight, setSpotlight] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const saved = useList('zadariq:gledaj:spremi');
  const seen = useList('zadariq:gledaj:videno');
  const bookmarks = saved.values.map(key => items.find(p => p.id === key)).filter(Boolean);
  const pool = savedOnly ? bookmarks : choices(items, filters, seen.values, now);
  const selected = id ? items.find(p => p.id === id) : pool.find(p => p.id === spotlight) || pool[0];
  const start = pool.indexOf(selected) + 1;
  const others = [...pool.slice(start), ...pool.slice(0, Math.max(0, start - 1))];
  const platforms = Array.from(new Set(items.filter(p => filters.format === 'all' || p.format === filters.format).map(p => p.platform)));
  const visibleSeen = items.filter(p => seen.values.includes(seenKey(p)));
  function apply(change: Partial<Choice>) {
    setFilters({ ...filters, ...change }); setSpotlight(''); setSavedOnly(false);
  }
  function choose(pick: WatchPick) {
    setSpotlight(pick.id);
    if (lead.current && lead.current.getBoundingClientRect().top < 0) {
      lead.current.scrollIntoView({ block: 'start' });
    }
  }
  const title = id && selected ? selected.title : 'Što gledati večeras?';
  return <div className="city-page" lang="hr">
    <PageSEO title={title + ' · Filmovi, serije i kino · ZadarIQ'} path={id && selected ? watchPath(selected) : '/gledaj'}
      description={id && selected ? selected.hook : 'Jedan prijedlog za večeras i dvije alternative. Odaberi koliko vremena imaš, gdje gledaš i što ti se gleda.'}/>
    <main className="city-content watch">
      <div className="watch-tools">
        <Link to={id ? '/gledaj' : '/'}><ArrowLeft size={16} /> {id ? 'Sve preporuke' : 'Otkrića'}</Link>
        {!id && <button onClick={() => { setSavedOnly(!savedOnly); setSpotlight(''); }} aria-pressed={savedOnly}>
          <Bookmark size={16} /> Za poslije ({bookmarks.length})
        </button>}
      </div>
      <h1 className="city-display">{savedOnly && !id ? 'Za poslije' : 'Što gledati večeras'}<span className="city-period">{savedOnly && !id ? '.' : '?'}</span></h1>
      {!id && !savedOnly && <div className="watch-controls">
        <div className="watch-format" role="group" aria-label="Što ti se gleda?">
          {formats.map(([key, name, Icon]) => <button key={key} type="button" onClick={() => apply({format: key, platform: ''})}
            aria-pressed={filters.format === key}><Icon size={16} aria-hidden />{name}</button>)}
        </div>
        <div className="watch-filters">
          <label><span>Trajanje</span>
            <select value={filters.minutes} onChange={e => apply({minutes: Number(e.target.value)})}>
              <option value="0">Sve</option>
              {[30, 60, 90, 120].map(value => <option key={value} value={value}>Do {value} min</option>)}
            </select><ChevronDown size={14} />
          </label>
          <label><span>Raspoloženje</span>
            <select value={filters.mood} onChange={e => apply({mood: e.target.value as Choice['mood']})}>
              {Object.entries(moods).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select><ChevronDown size={14} />
          </label>
          <label><span>Gdje</span>
            <select value={filters.platform} onChange={e => apply({platform: e.target.value})}>
              <option value="">Bilo gdje</option>
              {platforms.map(v => <option key={v} value={v}>{v === 'croatian.film' ? 'Besplatno' : v}</option>)}
            </select><ChevronDown size={14} />
          </label>
        </div>
      </div>}
      {savedOnly && !id && <button className="watch-all" onClick={() => apply(initialChoice)}><ArrowLeft size={15} /> Vrati se na izbor</button>}
      <div className="watch-layout" ref={lead}>
        {selected ? <Cover key={selected.id} item={selected} now={now}
          saved={saved.values.includes(selected.id)} save={() => saved.toggle(selected.id)}
          hide={!id && !savedOnly ? () => { seen.toggle(seenKey(selected)); setSpotlight(''); } : undefined} />
          : <section className="watch-empty">
            <Clapperboard size={36}/>
            <h2>{id ? 'Ova preporuka više nije aktualna.' : savedOnly ? 'Trenutačno nema spremljenih preporuka.' :
              !items.length ? 'Pripremamo novi izbor.' : 'Nemamo prijedlog za tu kombinaciju.'}</h2>
            {id ? <Link to="/gledaj">Pogledaj aktualni izbor <ArrowRight size={15} /></Link>
              : <button onClick={() => apply(initialChoice)}>Prikaži sve opcije <RotateCcw size={15} /></button>}
          </section>}
        <aside>
          {!id && !!others.length && <section className="watch-also">
            <div className="watch-aside-top"><h2>Možda radije…</h2>
              <button onClick={() => choose(others[0])} aria-label="Daj drugi prijedlog"><Shuffle size={16}/> Drugi izbor</button>
            </div>
            {others.slice(0,2).map(p => <button type="button" key={p.id} className="watch-mini" onClick={() => choose(p)}>
              <span>{formatName[p.format]} · {p.platform} · {p.minutes} min{p.format === 'series' && ' za 1. ep.'}</span>
              <strong>{p.title} <ArrowRight size={17} /></strong>
              {p.showing && <b>{screening(p, now)}</b>}
              <p>{p.hook}</p>
            </button>)}
          </section>}
          <div className="watch-cinemas">
            <h2>U kino u Zadru</h2>
            <Link to="/cinema"><Ticket size={17} /> CineStar Zadar <ArrowRight size={16} /></Link>
            <Link to="/kino-zona"><Ticket size={17} /> Kino Zona <ArrowRight size={16} /></Link>
          </div>
          {id && <Link className="watch-all" to="/gledaj">Nađi nešto za sebe <ArrowRight size={16} /></Link>}
        </aside>
      </div>
      <div className="watch-info">
        <p>Dostupnost u Hrvatskoj ovisi o katalogu i pretplati. Za serije prikazujemo trajanje prve epizode. Prije odlaska u kino provjeri termin i slobodna mjesta.</p>
        {visibleSeen.length > 0 && !id && <button onClick={seen.clear}><RotateCcw size={15} /> Vrati pogledane ({visibleSeen.length})</button>}
        <TipButton topic="otkrice" label="Preporuči film ili seriju" context="Što gledati večeras" />
      </div>
      {(saved.failed || seen.failed) && <p role="status">Ovaj preglednik ne može trajno spremiti izbor.</p>}
      {savedOnly && !saved.failed && <p className="watch-small"><Check size={14} /> Popis se čuva na ovom uređaju. Istečeni termini i preporuke povlače se iz izbora.</p>}
    </main>
    <Footer />
  </div>;
}
