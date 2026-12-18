import { useState } from 'react';
import { LanguageSelector } from '@/components/LanguageSelector';
import { useTheme } from '@/contexts/ThemeContext';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  MapPin,
  Moon,
  Sun,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Plus,
  Radar,
  Search,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { createShare, radarLinks, storyPath } from '@/lib/discover/guide';
import { findStories, stories, type Story } from '@/lib/discover/stories';
import { savedTripQuery } from '@/lib/discover/bookmarks';

export type Panel = 'tip' | 'city' | 'search' | 'menu' | Story;
type Props = {
  panel: Panel;
  close: () => void;
  open: (item: Panel) => void;
};

const cities = [
  ['/grad', 'Gradski vodič'],
  ['/danas', 'Zadar danas'],
  ['/events', 'Događanja'],
  ['/transport', 'Prijevoz'],
  ['/parking', 'Parking'],
  ['/ev-chargers', 'Punjači'],
  ['/public-services', 'Javne službe'],
  ['/emergency', 'Hitne službe'],
];

function Share({ item }: { item: Story }) {
  const origin = window.location;
  const fromSaved = origin.pathname === '/spremljeno' && item.slug === 'put-do-udina';
  const data = createShare(
    item,
    fromSaved ? new URL(storyPath(item) + savedTripQuery(), origin.origin) : new URL(origin.href),
  );
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname);
  const url = local ? data.route || item.sources[0][1] : data.url;
  const message = data.text + '\n' + url;
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setManual(true);
    }
  }
  async function share() {
    try {
      await navigator.share({ title: data.title, text: data.text, url });
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError'))
        setError('Dijeljenje nije uspjelo. Kopiraj poveznicu.');
    }
  }
  return (
    <>
      <p className="iq-caption">{item.title}</p>
      {local && (
        <p className="iq-fine">
          Dok je ZadarIQ u lokalnom pregledu, šalješ{' '}
          {data.route ? 'odabranu rutu u Google kartama' : 'poveznicu na izvor'}. Nakon objave dijelit ćeš
          cijelu priču.
        </p>
      )}
      <a
        className="iq-row-link"
        href={'https://wa.me/?text=' + encodeURIComponent(message)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle /> WhatsApp <ExternalLink size={16} />
      </a>
      {typeof navigator.share === 'function' && (
        <button className="iq-row-link" onClick={share}>
          <Smartphone /> Ostale aplikacije <ChevronRight />
        </button>
      )}
      <button className="iq-row-link" onClick={copy}>
        {copied ? <Check /> : <Copy />} {copied ? 'Poveznica je kopirana' : 'Kopiraj poveznicu'}{' '}
        <ChevronRight />
      </button>
      {manual && (
        <input
          aria-label="Poveznica za kopiranje"
          className="iq-input"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

function Tip() {
  const [title, setTitle] = useState('');
  const [where, setWhere] = useState('');
  const [details, setDetails] = useState('');
  const [draft, setDraft] = useState(false);
  const body = [title.trim(), where.trim(), details.trim()].join('\n\n');
  const href =
    'mailto:kontakt@zadariq.city?subject=' +
    encodeURIComponent('Otkriće · ' + title.trim()) +
    '&body=' +
    encodeURIComponent(body);
  return (
    <form
      className="iq-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim() && where.trim() && details.trim()) setDraft(true);
      }}
    >
      <p className="iq-fine">
        Što je bilo toliko dobro da si odmah javio ekipi? Otkrića provjeravamo prije objave.
      </p>
      <label>
        Naziv otkrića
        <input
          className="iq-input"
          required
          value={title}
          maxLength={90}
          placeholder="Proizvod, mjesto ili ideja"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label>
        Gdje?
        <input
          className="iq-input"
          required
          value={where}
          maxLength={200}
          placeholder="Grad, adresa ili poveznica"
          onChange={(e) => setWhere(e.target.value)}
        />
      </label>
      <label>
        Zašto vrijedi?
        <textarea
          className="iq-input"
          required
          rows={3}
          value={details}
          maxLength={450}
          placeholder="Što se nudi, po kojoj cijeni i do kada?"
          onChange={(e) => setDetails(e.target.value)}
        />
      </label>
      <p className="iq-fine">
        Poruku šalješ iz svoje aplikacije za e-poštu na kontakt@zadariq.city. Tamo možeš priložiti fotografiju
        bez osobnih podataka.
      </p>
      {!(draft && title.trim() && where.trim() && details.trim()) && (
        <button
          type="submit"
          className="iq-btn iq-yellow"
          disabled={!title.trim() || !where.trim() || !details.trim()}
        >
          <Mail size={18} /> Pripremi dojavu
        </button>
      )}
      {draft && title.trim() && where.trim() && details.trim() && (
        <a className="iq-btn iq-yellow" href={href}>
          <Send size={18} />
          Otvori e-poštu
          <ExternalLink />
        </a>
      )}
    </form>
  );
}

function GuideSettings() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="iq-guide-settings">
      <LanguageSelector />
      <button onClick={toggleTheme} title="Tema gradskog vodiča" aria-label="Tamni prikaz gradskog vodiča" aria-pressed={theme === 'dark'}>
        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </button>
    </div>
  );
}

function StorySearch({ close }: Pick<Props, 'close'>) {
  const [q, setQ] = useState('');
  const results = findStories(stories, 'Sve', q);
  return (
    <>
      <label className="iq-find">
        <Search />
        <input
          autoFocus
          aria-label="Traži otkrića"
          placeholder="Kava, ljekarna, Italija…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <Link to={'/search' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')} onClick={close} className="iq-row-link">
        <MapPin /> {q.trim() ? 'Pronađi u gradskom vodiču' : 'Pretraži mjesta u Zadru'} <ChevronRight />
      </Link>
      <div aria-live="polite">
        {!results.length && (
          <p className="iq-fine">
            Nema otkrića za taj pojam. Probaj drugi naziv ili potraži artikl u cjenicima.
          </p>
        )}
        {results.map((item) => (
          <Link className="iq-row-link" onClick={close} to={storyPath(item)} key={item.slug}>
            <img src={'/otkrica/' + item.image + '.jpg'} alt="" />
            <span>
              {item.title}
              <small>{item.location}</small>
            </span>
            <ChevronRight />
          </Link>
        ))}
      </div>
      <Link
        className="iq-btn iq-yellow"
        to={'/cijene' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')}
        onClick={close}
      >
        Pretraži cijene <ChevronRight size={17} />
      </Link>
    </>
  );
}

export function Panels({ panel, close, open }: Props) {
  const radar = radarLinks();
  const title =
    typeof panel !== 'string'
      ? 'Pošalji ekipi'
      : { tip: 'Dojavi otkriće', search: 'Pretraži ZadarIQ', city: 'Zadar na dlanu', menu: 'Izbornik' }[
          panel
        ];
  return (
    <Dialog
      open
      onOpenChange={(show) => {
        if (!show) close();
      }}
    >
      <DialogContent className="iq-panel">
        <DialogTitle className="iq-panel-title">{title}</DialogTitle>
        <DialogDescription className="sr-only">ZadarIQ · {title}</DialogDescription>
        <DialogClose aria-label="Zatvori" className="iq-round iq-exit">
          <X size={20} />
        </DialogClose>
        {typeof panel !== 'string' ? (
          <Share item={panel} />
        ) : panel === 'tip' ? (
          <Tip />
        ) : panel === 'search' ? (
          <StorySearch close={close} />
        ) : (
          <>
            {panel === 'menu' && (
              <div>
                <Link className="iq-row-link" to="/" onClick={close}>
                  Otkrića
                  <ChevronRight />
                </Link>
                <Link className="iq-row-link" to="/cijene" onClick={close}>
                  Usporedi cijene
                  <ChevronRight />
                </Link>
                <Link className="iq-row-link" to="/spremljeno" onClick={close}>
                  <Bookmark />
                  Spremljeno
                  <ChevronRight />
                </Link>
                <button onClick={() => open('tip')} className="iq-row-link">
                  <Plus />
                  Dojavi otkriće
                  <ChevronRight />
                </button>
              </div>
            )}
            <div>
              <p className="iq-fine mb-2">Postavke gradskog vodiča</p>
              <GuideSettings />
              <Link className="iq-row-link" to={radar.path} onClick={close}>
                <Radar />
                {radar.label}
                <ChevronRight />
              </Link>
              {radar.extra && (
                <Link className="iq-row-link" to={radar.extra} onClick={close}>
                  <CalendarDays />
                  Otvoreno ovu nedjelju
                  <ChevronRight />
                </Link>
              )}
              {cities.map(([path, label]) => (
                <Link className="iq-row-link" key={path} to={path} onClick={close}>
                  {label}
                  <ChevronRight />
                </Link>
              ))}
              <Link className="iq-row-link" to="/for-business" onClick={close}>
                <Building2 /> Za tvrtke <ChevronRight />
              </Link>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
