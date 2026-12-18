import { ShareOptions } from '@/components/ShareAction';
import { publicShareUrl } from '@/lib/share';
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
  ChevronRight,
  ExternalLink,
  Mail,
  MessageCircle,
  Plus,
  Radar,
  Search,
  Send,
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
  ['/prognoza', 'Prognoza po satima'],
  ['/events', 'Događanja'],
  ['/gledaj', 'Filmovi, serije i kino'],
  ['/pozadine', 'Zadar na ekranu · Pozadine'],
  ['/izleti', 'Gdje na izlet'],
  ['/marenda', 'Gdje na marendu'],
  ['/puls', 'Puls grada'],
  ['/transport', 'Prijevoz'],
  ['/parking', 'Parking'],
  ['/ev-chargers', 'Punjači'],
  ['/public-services', 'Javne službe'],
  ['/emergency', 'Hitne službe'],
  ['/emergency#avd', 'Defibrilatori na Poluotoku'],
];

function Share({ item }: { item: Story }) {
  const origin = window.location;
  const fromSaved = origin.pathname === '/spremljeno' && item.slug === 'put-do-udina';
  const data = createShare(
    item,
    fromSaved ? new URL(storyPath(item) + savedTripQuery(), origin.origin) : new URL(origin.href),
  );
  const path = new URL(data.url);
  const local = !['www.zadariq.city', 'zadariq.city'].includes(origin.hostname);
  return (
    <>
      {local && <p className="iq-fine">Nova priča bit će dostupna na javnoj adresi nakon objave.</p>}
      <ShareOptions title={data.title} text={data.text} url={publicShareUrl(path.pathname + path.search)} />
      {data.route && <a className="iq-row-link" target="_blank" rel="noopener noreferrer"
        href={'https://wa.me/?text=' + encodeURIComponent(data.text + '\n' + data.route)}>
        <MessageCircle /> Pošalji samo rutu u kartama <ExternalLink size={16} />
      </a>}
    </>
  );
}

function Tip() {
  const [title, setTitle] = useState('');
  const [where, setWhere] = useState('');
  const [details, setDetails] = useState('');
  const [draft, setDraft] = useState(false);
  const [status,setStatus] = useState<'idle'|'busy'|'failed'|'sent'>('idle');
  if (status==='sent') return <p role="status">Hvala, dojava je stigla uredništvu na provjeru.</p>;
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
        Pošalji nam ponudu ili mjesto koje vrijedi provjeriti. Izostavi imena ljudi, privatne detalje,
        komentare i poveznice na osobne profile.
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
          placeholder="Grad, naziv lokala ili službena objava"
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
        Uredništvo provjerava dojave. Objavljujemo samo provjerene činjenice o ponudi.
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
        <>
        <button type="button" className="iq-btn iq-yellow" disabled={status==='busy'} onClick={async ()=>{
          setStatus('busy');
          try {
            const {submitTip}=await import('@/components/community/tips');
            const ok=await submitTip({id:crypto.randomUUID(), topic:'otkrice',name:title.trim().length>1 ? title.trim() : "Otkriće · "+title.trim(),message:body,url:''});
            setStatus(ok?'sent':'failed');
          } catch {setStatus('failed');}
        }}><Send size={18}/>{status==='busy'?'Slanje…':'Pošalji uredništvu'}</button>
        {status==='failed' && <p role="alert">Slanje nije potvrđeno. Pokušaj e-poštom.</p>}
        <a className="iq-btn" href={href}>
          <Send size={18} />
          Otvori e-poštu
          <ExternalLink />
        </a></>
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
              <Link className="iq-row-link" to="/autori" onClick={close}>
                Autorski kutak · Izložbe fotografa <ChevronRight />
              </Link>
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
