import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Camera, ChevronDown, Gift, Maximize, Monitor, Smartphone, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { DownloadButton } from '@/components/photos/Wallpapers';
import { useWallpapers } from '@/lib/photos/useWallpapers';
import { authorLink, formatFor, formats, previewSrc, sizes, type Format } from '@/lib/photos/weekly';
import type { GalleryEntry } from '@/lib/photos/client';
import { photoPath } from '@/lib/photos/collection';
import './Pozadine.css';

function Preview({shot,format}:{shot:GalleryEntry;format:Format}) {
  const panel=useRef<HTMLDialogElement>(null);
  const [failed,setFailed]=useState(false);
  const [zoom,setZoom]=useState(false);
  const src=previewSrc(shot,format);
  return <>
    <button type="button" className={'wall-preview wall-'+format}
      onClick={()=>{setZoom(true);panel.current?.showModal();}} aria-label="Povećaj prikaz pozadine">
      <img className="wall-wash" src={src} referrerPolicy="no-referrer" alt=""/>
      {failed ? <span>Pregled nije dostupan.</span> :
        <img className="wall-whole" src={src} referrerPolicy="no-referrer" alt={shot.title} onError={()=>setFailed(true)}/>}
      <span className="wall-expand"><Maximize size={17} aria-hidden /></span>
    </button>
    <dialog ref={panel} className="wall-show" aria-label="Povećani prikaz pozadine"
      onClick={()=>panel.current?.close()} onClose={()=>setZoom(false)}>
      {zoom && <img className="wall-whole" src={shot[format]} alt={shot.title} referrerPolicy="no-referrer"/>}
      <button type="button" className="wall-stop"><X size={20} />Zatvori</button>
    </dialog>
  </>;
}

export default function Pozadine() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = useParams().photoId ?? params.get('id');
  const [format, setFormat] = useState<Format>(() => window.innerWidth < 680 ? 'mobile' : 'desktop');
  const {gift,shots,archive,isLoading,isError,refetch}=useWallpapers();
  const found=shots.find(s=>s.id===id);
  const shot=found || gift;
  const device=shot ? formatFor(shot,format) : format;
  const chosen=sizes[device];
  const link=shot && authorLink(shot);
  const other=shots.filter(s=>s.id!==shot?.id);
  const unavailable=id&&!found&&!isLoading;
  const credit=shot?.illustration ? 'Ilustracija · ZadarIQ' : '© '+shot?.author;
  function choose(entry: GalleryEntry) {
    navigate(photoPath(entry.id), { replace:true });
    document.getElementById('zadar-na-ekranu')?.scrollIntoView({ block: 'start' });
  }
  return <>
    <PageSEO title={found ? found.title+' · Pozadine | ZadarIQ' : 'Zadar na ekranu · Besplatne pozadine | ZadarIQ'} path={found ? photoPath(found.id) : '/pozadine'}
      description="Preuzmi poklon tjedna za mobitel ili računalo. Besplatne zadarske pozadine s potpisom autora, bez prijave." />
    <main className="iq-wrap wall-page" lang="hr">
      <nav className="wall-nav" aria-label="Pozadine">
        <Link to="/"><ArrowLeft size={17}/>Otkrića</Link>
        <Link to="/autori"><Camera size={17}/>Autorski kutak</Link>
      </nav>
      <div className="wall-intro" id="zadar-na-ekranu">
        <h1>Zadar <em>na ekranu</em><span>.</span></h1>
        <p>Poklon tjedna za mobitel i računalo. Besplatno, bez prijave.</p>
      </div>
      {(isError || unavailable) && <p className="wall-notice" role="status">
        {isError ? 'Dio galerije trenutačno nije dostupan.' : 'Ta pozadina više nije dostupna.'}
        {isError && <button onClick={()=>refetch()}>Pokušaj ponovno</button>}
      </p>}
      {!shot && isLoading ? <p className="wall-loading" role="status">Otvaram pozadinu…</p> : !shot ? (!isError && <p className="wall-notice">Prvi poklon je u pripremi. Ovdje ćeš moći preuzeti pozadinu s potpisom autora.</p>) :
        <section className="wall-feature" aria-label="Odabrana pozadina">
          <Preview key={shot.id+device} shot={shot} format={device}/>
          <div className="wall-detail">
            <div className="wall-meta">
              <strong><Gift size={16}/> {shot.id===gift.id && !archive ? 'Poklon tjedna' : 'Iz zbirke'}</strong>
              <ShareAction path={photoPath(shot.id)} compact
                title={shot.title} text={shot.title+' · '+credit+' · Besplatna pozadina sa ZadarIQ-a'}/>
            </div>
            <h2>{shot.title}</h2>
            <div className="wall-credit">{credit}
              {link && <a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={17}/></a>}
            </div>
            {shot.story && <p>{shot.story}</p>}
            {shot.mobile && shot.desktop && <div className="wall-formats" role="group" aria-label="Format pozadine">
              {formats.map(key=>{
                const Icon=key==='mobile'?Smartphone:Monitor;
                return <button type="button" key={key} onClick={()=>setFormat(key)} aria-pressed={device===key}>
                  <Icon size={17}/>{sizes[key].name}
                </button>;
              })}
            </div>}
            <DownloadButton key={shot.id+device} shot={shot} format={device} className="iq-btn iq-yellow" long/>
            <small>{chosen.width} × {chosen.height} px · JPG · Za osobnu upotrebu</small>
            {!shot.mobile || !shot.desktop ? <small>Autor je poklonio samo verziju za {shot.mobile ? 'mobitel' : 'računalo'}.</small> : null}
          </div>
        </section>}
      {other.length>0 && <section className="wall-list">
        <h2>Još pozadina</h2>
        <div>{other.map(item=><button key={item.id} onClick={()=>choose(item)}>
          <img loading="lazy" src={previewSrc(item,'desktop')} alt="" referrerPolicy="no-referrer"/>
          <strong>{item.title}</strong><span>{item.illustration?'Ilustracija · ZadarIQ':'© '+item.author}</span>
          <span>{formats.filter(f=>item[f]).map(f=>sizes[f].name).join(' · ')}</span>
        </button>)}</div>
      </section>}
      <div className="wall-notes">
        <details><summary>Kako postaviti pozadinu?<ChevronDown size={18}/></summary>
          <p>Preuzmi JPG za svoj uređaj. Ako se slika otvori u pregledniku, zadrži prst na njoj i spremi je u fotografije. U postavkama pozadine odaberi spremljenu sliku i prilagodi kadar tako da potpis ostane vidljiv.</p>
        </details>
        <details><summary>Kako smijem koristiti slike?<ChevronDown size={18}/></summary>
          <p>Pozadine su poklon za osobnu upotrebu na tvojim ekranima. Sačuvaj potpis autora. Prijateljima pošalji poveznicu na galeriju, a za drugu upotrebu pitaj autora.</p>
        </details>
      </div>
      <aside className="wall-call"><div><h2>Imaš pozivnicu za fotografe?</h2><p>Pokloni kadar za mobitel ili računalo i poveži svoj Instagram, trgovinu ili web.</p></div>
        <Link className="iq-btn" to="/autori">Prijava za autore <ArrowUpRight size={17}/></Link>
      </aside>
    </main>
    <Footer/>
  </>;
}
