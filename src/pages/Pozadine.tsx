import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Camera, ChevronDown, Download, Maximize, Monitor, Play, Smartphone, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { getGallery, type GalleryEntry } from '@/lib/photos/client';
import './Pozadine.css';

type Format = 'desktop' | 'mobile';
const example = '/otkrica/zadar.jpg';
const clock = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit' });

function portfolioLink(url: string | null) {
  if (!url) return;
  try {
    const link = new URL(url);
    if (link.protocol === 'https:' && !link.username && !link.password) return link.href;
  } catch { return; }
}

function formatFor(shot: GalleryEntry, preferred: Format): Format {
  return shot[preferred] ? preferred : preferred === 'desktop' ? 'mobile' : 'desktop';
}

function DownloadPhoto({ shot, format }: { shot: GalleryEntry; format: Format }) {
  const [status, setStatus] = useState<'idle' | 'busy' | 'ready' | 'failed'>('idle');
  const src = shot[format]!;
  async function save() {
    setStatus('busy');
    try {
      // Preserve the published image bytes, including the author's mark.
      const res = await fetch(src, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      if (!blob.size || !/^image\/(jpeg|webp|png)$/i.test(blob.type)) throw new Error();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const name = [shot.author, shot.title].join('-').replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 100);
      link.download = name + '-' + (format === 'mobile' ? 'mobitel' : 'racunalo') + '.' + blob.type.slice(6).replace('jpeg', 'jpg');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setStatus('ready');
    } catch { setStatus('failed'); }
  }
  return <>
    <button className="iq-btn iq-yellow" disabled={status === 'busy'} onClick={save}>
      <Download size={18} aria-hidden />{status === 'busy' ? 'Preuzimam…' : 'Preuzmi za ' + (format === 'desktop' ? 'računalo' : 'mobitel')}
    </button>
    {status === 'failed' && <p role="alert">Preuzimanje nije uspjelo. Osvježi stranicu i pokušaj ponovno.</p>}
    {status === 'ready' && <p role="status">Ako preglednik otvori sliku, odaberi spremanje u fotografije.</p>}
  </>;
}

function ScreenShow({ shots, start, stop }: { shots: GalleryEntry[]; start: number; stop: () => void }) {
  const panel = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const [time, setTime] = useState(() => new Date());
  const [portrait, setPortrait] = useState(() => window.innerWidth < window.innerHeight);
  const [broken, setBroken] = useState('');
  const current = shots[index % shots.length];
  const src = current ? current[formatFor(current, portrait ? 'mobile' : 'desktop')]! : example;

  useEffect(() => {
    const el = panel.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    const update = () => setPortrait(window.innerWidth < window.innerHeight);
    const onFullscreen = () => {
      if (!document.fullscreenElement) { stop(); return; }
      // Fullscreen can promote the document above an already open dialog.
      if (el.open) { el.close(); el.showModal(); }
    };
    window.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', onFullscreen);
    const timer = window.setInterval(() => {
      setTime(new Date());
      if (shots.length > 1) setIndex(i => (i + 1) % shots.length);
    }, 12000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', update);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.body.style.overflow = previous;
      el.close();
    };
  }, [shots.length, stop]);

  return <dialog ref={panel} className="wall-show" aria-label="Čuvar zaslona" onCancel={stop} onClick={stop}>
    <div key={src} className="wall-slide">
      <img className="wall-wash" src={src} alt="" referrerPolicy="no-referrer" />
      {broken === src ? <p>Slika je nedostupna. Dodirni zaslon za povratak.</p> :
        <img className={current ? 'wall-whole' : 'wall-panorama'} src={src} onError={() => setBroken(src)}
          referrerPolicy="no-referrer" alt={current?.title || 'AI ilustracija Zadra'} />}
    </div>
    <div className="wall-show-label">
      <span>{current ? current.title + ' · © ' + current.author : 'ZadarIQ · AI ilustracija Zadra'}</span>
      <time>{clock.format(time)}</time>
    </div>
    <button type="button" className="wall-stop" aria-label="Zatvori čuvar zaslona"><X size={20} />Zatvori</button>
  </dialog>;
}

export default function Pozadine() {
  const [params, setParams] = useSearchParams();
  const id = params.get('id');
  const [format, setFormat] = useState<Format>(() => window.innerWidth < 680 ? 'mobile' : 'desktop');
  const [show, setShow] = useState(false);
  const ownsFullscreen = useRef(false);
  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['pozadine'], queryFn: () => getGallery(), retry: 1, refetchOnWindowFocus: !show,
  });
  const shots = data.filter(s => s.mobile || s.desktop);
  const found = shots.findIndex(s => s.id === id);
  const selected = Math.max(0, found);
  const shot = shots[selected];
  const device = shot ? formatFor(shot, format) : format;
  const src = shot ? shot[device]! : example;
  const portfolio = portfolioLink(shot?.portfolio);
  const [badPreview, setBadPreview] = useState('');
  const stop = useRef(() => {
    setShow(false);
    if (ownsFullscreen.current && document.fullscreenElement === document.documentElement)
      void document.exitFullscreen().catch(() => undefined);
    ownsFullscreen.current = false;
  }).current;
  function play() {
    // Request immediately during the click. The modal also works without native fullscreen on mobile.
    setShow(true);
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      ownsFullscreen.current = true;
      void document.documentElement.requestFullscreen().catch(() => { ownsFullscreen.current = false; });
    }
  }
  function choose(entry: GalleryEntry) {
    setParams({ id: entry.id }, { replace: true });
    document.getElementById('zadar-na-ekranu')?.scrollIntoView({ block: 'start' });
  }
  return <>
    <PageSEO title="Zadar na ekranu · Besplatne pozadine | ZadarIQ" path="/pozadine"
      description="Ponesi pogled na Zadar na svoj mobitel ili računalo. Pokreni čuvar zaslona u pregledniku i upoznaj autore." />
    <main className="iq-wrap wall-page" lang="hr">
      <nav className="wall-nav" aria-label="Pozadine">
        <Link to="/"><ArrowLeft size={17} />Otkrića</Link>
        <Link to="/autori"><Camera size={17} />Autorski kutak</Link>
      </nav>
      <div className="wall-intro" id="zadar-na-ekranu">
        <h1>Zadar <em>na ekranu</em><span>.</span></h1>
        <p>Besplatne pozadine za mobitel i računalo. Za sve kojima nedostaje pogled na Zadar.</p>
      </div>
      {(isError || (id && found < 0 && !isLoading)) && <p className="wall-notice" role="status">
        {isError ? 'Galeriju trenutačno ne možemo učitati.' : 'Ta fotografija više nije dostupna.'}
        {isError && <button onClick={() => refetch()}>Pokušaj ponovno</button>}
      </p>}
      {isLoading ? <p className="wall-loading" role="status">Otvaram galeriju…</p> :
        <section className="wall-feature" aria-label="Izdvojeni kadar">
          <button type="button" className={'wall-preview wall-' + device} onClick={play} aria-label="Prikaži preko cijelog zaslona">
            <img className="wall-wash" src={src} referrerPolicy="no-referrer" alt="" />
            {badPreview === src ? <span>Slika se nije učitala. Osvježi stranicu.</span> :
              <img key={src} className={shot ? 'wall-whole' : 'wall-panorama'} src={src} referrerPolicy="no-referrer"
                alt={shot?.title || 'AI ilustracija zadarskog Poluotoka u suton'} onError={() => setBadPreview(src)} />}
            <span className="wall-expand"><Maximize size={17} aria-hidden /></span>
          </button>
          <div className="wall-detail">
            <div className="wall-meta">
              <strong>{shot ? 'Fotografija ' + (selected + 1) + ' / ' + shots.length : 'Ogledna AI ilustracija'}</strong>
              <ShareAction path={shot ? '/pozadine?id=' + encodeURIComponent(shot.id) : '/pozadine'} compact
                title={shot?.title || 'Zadar na ekranu'} text={shot ? shot.title + ' · © ' + shot.author + ' · ZadarIQ' : 'Pogledaj Zadar preko cijelog zaslona na ZadarIQ-u.'} />
            </div>
            <h2>{shot?.title || 'Poluotok u suton'}</h2>
            {shot && <div className="wall-credit">© {portfolio ? <a href={portfolio} target="_blank" rel="noopener noreferrer">{shot.author}<ArrowUpRight size={17} /></a> : shot.author}</div>}
            {shot ? shot.story && <p>{shot.story}</p> : <p>{isError ? 'Dok čekamo galeriju, isprobaj čuvar zaslona s ilustracijom iz gradskog vodiča.' : 'Prva kolekcija fotografija je u pripremi. Do tada isprobaj čuvar zaslona s ilustracijom iz gradskog vodiča.'}</p>}
            {shot && <div className="wall-formats" role="group" aria-label="Format pozadine">
              {shot.mobile && <button onClick={() => setFormat('mobile')} aria-pressed={device === 'mobile'}><Smartphone size={17} />Mobitel</button>}
              {shot.desktop && <button onClick={() => setFormat('desktop')} aria-pressed={device === 'desktop'}><Monitor size={17} />Računalo</button>}
            </div>}
            {shot && <DownloadPhoto key={src} shot={shot} format={device} />}
            <button type="button" className={'iq-btn ' + (shot ? 'wall-play' : 'iq-yellow')} onClick={play}>
              <Play size={17} fill="currentColor" aria-hidden />Pokreni čuvar zaslona
            </button>
            <small>Radi u otvorenom pregledniku. Za izlaz dodirni sliku ili pritisni Esc.</small>
          </div>
        </section>}
      {shots.length > 1 && <section className="wall-list">
        <h2>Odaberi svoj pogled</h2>
        <div>{shots.map(item => <button key={item.id} aria-pressed={shot.id === item.id} onClick={() => choose(item)}>
          <img loading="lazy" src={item.desktop || item.mobile!} alt="" referrerPolicy="no-referrer" />
          <strong>{item.title}</strong><span>© {item.author}</span>
        </button>)}</div>
      </section>}
      <div className="wall-notes">
        <details><summary>Kako postaviti pozadinu?<ChevronDown size={18} /></summary>
          <p>Odaberi fotografiju i format za svoj uređaj. Preuzetu sliku otvori u postavkama pozadine. Ako je mobitel automatski uveća, prilagodi kadar tako da potpis ostane vidljiv.</p>
        </details>
        <details><summary>Kako smijem koristiti slike?<ChevronDown size={18} /></summary>
          <p>Fotografije su poklon za osobnu upotrebu na tvojim ekranima. Sačuvaj potpis autora. Prijateljima pošalji poveznicu na galeriju, a za drugu upotrebu pitaj autora.</p>
        </details>
      </div>
      <aside className="wall-call"><div><h2>Imaš pozivnicu za fotografe?</h2><p>Odaberi kadar, dodaj svoj logo i pregledaj potpis prije objave.</p></div>
        <Link className="iq-btn" to="/autori">Prijava za autore <ArrowUpRight size={17} /></Link>
      </aside>
    </main>
    <Footer />
    {show && <ScreenShow shots={shots} start={selected} stop={stop} />}
  </>;
}
