import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Monitor, Move, PenTool, Smartphone, ZoomIn, X } from 'lucide-react';
import { availableFormats, centered, decodeImage, frameBox, makeWallpapers, renderFrame, targets, type Choice, type Crop, type Format, type Mark } from './compose';
import { normalizePrintContact, type PrintProfile } from '@/lib/photos/print';
import { PrintHelp, PrintOptions, type PrintChoice } from './PrintOptions';
import { submitPhoto } from '@/lib/photos/client';
import { defaultPortfolio } from '@/lib/photos/exhibitions';
import { PhotoPermission } from './PhotoPermission';
import { CropWindow } from './CropWindow';
import './Composer.css';

const defaults = () => ({mobile: centered(), desktop: centered()});
const unseen = {mobile:false,desktop:false};
const bound = (x:number) => Math.max(0,Math.min(x,1));
const formats = [{key:'mobile',title:'Mobitel',icon:Smartphone},{key:'desktop',title:'Računalo',icon:Monitor}] as const;
const choices: Choice[] = ['mobile', 'desktop', 'both'];

function publicLink(value:string) {
  const raw = value.trim();
  if (!raw) return '';
  if (/^@[a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?$/.test(raw) && !raw.includes('..')) {
    return 'https://www.instagram.com/' + raw.slice(1) + '/';
  }
  try {
    const url = new URL(raw);
    if (/^https:\/\//i.test(raw) && /^[a-z0-9.-]+\.[a-z0-9-]+$/i.test(url.hostname)
        && !url.username && !url.password && !url.port && url.href.length <= 300) return url.href;
  } catch { /* Show the same hint for malformed and unsupported links. */ }
  return null;
}

const styles = [
  {id:'classic',name:'Klasični'},
  {id:'script',name:'Rukopisni'},
  {id:'minimal',name:'Minimalni'},
] as const;
const initialMarks: Record<Format,Mark>={mobile:'classic',desktop:'classic'};

type Props = {author:string; profile:PrintProfile; save:(profile:PrintProfile)=>Promise<void>; saving:boolean; onDone:()=>void; onBusy:(value:boolean)=>void};

export function Composer(props: Props) {
  const [accepted,setAccepted]=useState(false);
  return accepted ? <PhotoForm {...props} onBack={()=>setAccepted(false)}/> :
    <PhotoPermission onStart={()=>setAccepted(true)}/>;
}

function PhotoForm({author,profile,save,saving,onDone,onBusy,onBack}: Props & {onBack:()=>void}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [marks,setMarks] = useState(initialMarks);
  const [choice, setChoice] = useState<Choice>('both');
  const [format, setFormat] = useState<Format>('mobile');
  const [crops, setCrops] = useState(defaults);
  const [review, setReview] = useState(unseen);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [portfolio, setPortfolio] = useState(()=>defaultPortfolio(author));
  const [offer,setOffer]=useState<PrintChoice|null>(null);
  const [problem, setProblem] = useState('');
  const [fileError, setFileError] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const [details,setDetails] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const loupe=useRef<HTMLDialogElement>(null);
  const closeup=useRef<HTMLCanvasElement>(null);
  const form=useRef<HTMLFormElement>(null);
  const drag = useRef<{x:number;y:number;origin:Crop} | null>(null);
  const submitting=useRef(false);
  const available = image && availableFormats(image);
  const selected = formats.filter(({key})=>choice==='both'||key===choice);
  const remaining = selected.find(({key})=>!review[key]);
  const current = crops[format];
  const mark=marks[format];
  const size = image && frameBox(image, format, current.zoom);
  const blocked = busy || reading || saving;
  const signedOff = image && !remaining && !previewError && selected.every(({key})=>marks[key]!=='logo'||logo);
  const link = publicLink(portfolio);
  const contact = offer && normalizePrintContact(offer.channel,offer.value ?? profile[offer.channel]);
  const invalidOffer = !!offer && !contact;
  const device=format==='mobile'?'mobitel':'računalo';
  const canConfirm=!!image && !blocked && !previewError && (mark!=='logo'||!!logo);
  const validTitle=!title.trim() || (/[^\s\p{Cf}]/u.test(title)&&!/[\p{Cc}\u2028\u2029]/u.test(title));

  useEffect(()=>{
    if (ref.current && image) {
      try {
        renderFrame(ref.current,image,logo,author,format,current,true,mark);
        setPreviewError(false);
      } catch {
        setPreviewError(true);
      }
    }
  },[image,logo,author,format,current,mark,details]);
  useEffect(()=>{
    form.current?.scrollIntoView?.({block:'start'});
  },[details,format]);

  async function pick(file: File | undefined, stamp: boolean) {
    if (!file || blocked) return;
    setReading(true); setProblem(''); setFileError('');
    try {
      const loaded = await decodeImage(file, stamp);
      if (stamp) {
        setLogo(loaded);
        setReview(prev=>({
          mobile:marks.mobile!=='logo' && prev.mobile,
          desktop:marks.desktop!=='logo' && prev.desktop,
        }));
      } else {
        const fit = availableFormats(loaded)!;
        setImage(loaded); setCrops(defaults()); setChoice(fit); setFormat(fit==='desktop'?'desktop':'mobile');
        setReview(unseen); setMarks(initialMarks); setLogo(null); setTitle(''); setStory(''); setOffer(null);
      }
    } catch (reason) {
      setFileError(reason instanceof Error ? reason.message : 'Ne mogu učitati odabranu sliku.');
    } finally {setReading(false);}
  }
  function choose(next:Choice) {
    if (next===choice || blocked) return;
    setChoice(next);
    if (next!=='both') setFormat(next);
    else if (review[format]) setFormat(format==='mobile'?'desktop':'mobile');
    setProblem('');
  }
  function adjust(change:Partial<Crop>) {
    if (blocked || (Object.keys(change) as (keyof Crop)[]).every(key=>current[key]===change[key])) return;
    setCrops(prev=>({...prev,[format]:{...prev[format],...change}}));
    setReview(prev=>({...prev,[format]:false}));
  }
  function selectMark(value:Mark) {
    if(blocked || value===mark) return;
    setFileError('');
    setMarks(prev=>({...prev,[format]:value}));
    setReview(prev=>({...prev,[format]:false}));
  }
  function move(e:PointerEvent<HTMLCanvasElement>) {
    const start=drag.current;
    if (!start || !size) return;
    const dx=size.imageWidth/size.width-1, dy=size.imageHeight/size.height-1;
    const {width,height}=e.currentTarget.getBoundingClientRect();
    adjust({
      x:dx>0?bound(start.origin.x-(e.clientX-start.x)/width/dx):start.origin.x,
      y:dy>0?bound(start.origin.y-(e.clientY-start.y)/height/dy):start.origin.y,
    });
  }
  function confirmFrame() {
    if (!canConfirm) return;
    setReview(prev=>({...prev,[format]:true}));
    const other=format==='mobile'?'desktop':'mobile';
    if(choice==='both'&&!review[other]) setFormat(other);
    else setDetails(true);
  }
  function inspectMark() {
    if(!image || !closeup.current || !loupe.current || !ref.current)return;
    const zoom=closeup.current;
    // Keep every edge available when a pre-existing credit is elsewhere in the image.
    const full=mark==='existing';
    // At inspection time use native export pixels, not a magnified half-size drag preview.
    const source=full ? ref.current : document.createElement('canvas');
    try {
      if (!full) renderFrame(source,image,logo,author,format,current,false,mark);
      zoom.width=full ? source.width : Math.round(source.width*(format==='mobile' ? .65 : .42));
      zoom.height=full ? source.height : Math.round(source.height*(format==='mobile' ? .22 : .26));
      const ctx=zoom.getContext('2d');
      if (!ctx) throw Error();
      ctx.drawImage(source,source.width-zoom.width,source.height-zoom.height,zoom.width,zoom.height,0,0,zoom.width,zoom.height);
    } catch {
      setFileError('Ne mogu povećati potpis. Pokušaj ponovno.');
      return;
    } finally {
      if (!full) source.width=source.height=0;
    }
    loupe.current.showModal();
  }
  async function upload(e:FormEvent) {
    e.preventDefault();
    if (!details || !image || !signedOff || blocked || submitting.current || link===null || invalidOffer || !validTitle) return;
    submitting.current=true; setProblem(''); setBusy(true); onBusy(true);
    try {
      const versions=await makeWallpapers(image,logo,author,crops,choice,marks);
      await submitPhoto({title:title.trim(),story:story.trim(),portfolio:link,printOffer:offer?{channel:offer.channel,contact}:null,consent:true,...versions});
      onDone();
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : 'Slanje nije uspjelo. Provjeri vezu i pokušaj ponovno.');
    } finally {submitting.current=false;setBusy(false);onBusy(false);}
  }
  return <form className={'au-compose'+(image?'':' au-intake')} onSubmit={upload} ref={form}>
    {!details && <div className="au-files">
      <div className="au-row"><h2>{image?'Odaberi format':'Odaberi fotografiju'}</h2><small>01 / 03</small></div>
      <div className="au-picks">
        <label><ImagePlus size={image?18:30} aria-hidden/>
          {image?'Promijeni sliku':'Odaberi sliku'}
          <input type="file" disabled={blocked} accept="image/jpeg,image/png,image/webp" onChange={e=>{void pick(e.target.files?.[0],false);e.currentTarget.value='';}}/>
        </label>
      </div>
      {!image && <>
        <p>JPG, WebP ili PNG do 45 MB. Fotografija ostaje na tvojem uređaju dok ne pošalješ potpisane kadrove na pregled.</p>
        <div className="au-specs">
          {formats.map(({key,icon:Icon})=><div key={key}>
            <Icon size={16}/> <span>{targets[key].label}</span>
            <strong>{targets[key].width} × {targets[key].height} px</strong>
          </div>)}
        </div>
        <p>Izaberi sliku koja odgovara barem jednom formatu. Za oba formata treba najmanje 3840 × 3200 px.</p>
        <button type="button" className="au-return" onClick={onBack} disabled={blocked}><ArrowLeft size={16}/> Natrag na dopuštenje</button>
      </>}
      {image && <div className="au-output">
        <div className="au-choices" role="group" aria-label="Formati za preuzimanje">
          {choices.map(option=><button type="button" key={option} disabled={blocked||(available!=='both'&&option!==available)}
            aria-pressed={choice===option} onClick={()=>choose(option)}>
            {option==='both'?'Oba formata':targets[option].label}
          </button>)}
        </div>
        <p>Izvornik ima {image.naturalWidth} × {image.naturalHeight} px. {available==='both'
          ? image.naturalWidth>image.naturalHeight?'Pomakni uspravni okvir na dio fotografije koji želiš za mobitel.':'Možeš pokloniti jedan ili oba formata.'
          : available==='desktop'?'Za mobitel je potrebno barem 3200 px visine.':'Za računalo je potrebno barem 3840 px širine.'}</p>
      </div>}
      {reading && <p role="status">Učitavam sliku…</p>}
      {fileError && <p className="au-error" role="alert">{fileError}</p>}
    </div>}
    {image && <div className="au-preview">
      {selected.length>1 ? <div className="au-tabs" role="group" aria-label="Pregled kadra">{selected.map(({key,title,icon:Icon})=><button type="button" disabled={blocked} key={key} aria-pressed={format===key} onClick={()=>setFormat(key)}>
        <Icon size={17}/> {title} {review[key] && <Check size={16} aria-label="Potvrđen kadar"/>}
      </button>)}</div> : <strong className="au-single">Pregled · {targets[format].label}</strong>}
      <div className={'au-stage au-'+format}>
        <div className="au-frame">
          <canvas key={format} ref={ref} aria-label={'Pregled pozadine za '+device}
            onPointerDown={e=>{if(!details&&!blocked){e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,origin:current};}}}
            onPointerMove={details?undefined:move} onLostPointerCapture={()=>{drag.current=null;}}/>
        </div>
        <div className="au-hint">{details ? <><Check size={14}/> Potvrđen kadar za {device}</> :
          <><Move size={14}/> Pregled za {device} · {size.width} × {size.height} px</>}</div>
      </div>
      {details&&offer&&<PrintHelp channel={offer.channel} title={title.trim()}/>}
      {previewError && <p className="au-error" role="alert">Pregled nije uspio. Odaberi drugu fotografiju.</p>}
      {!details && <CropWindow key={format} image={image} format={format} crop={current} disabled={blocked} onChange={adjust}/>}
    </div>}
    {image && !details && <div className="au-fields au-settings">
      <div className="au-row"><h2>Kadar i potpis</h2><small>02 / 03</small></div>
      {size.maxZoom>1 && <label>Povećanje · {current.zoom.toFixed(2).replace('.',',')} ×
        <input type="range" min="1" max={size.maxZoom} step=".01" disabled={blocked} value={current.zoom} onChange={e=>adjust({zoom:+e.target.value})}/></label>}
      <div className="au-row"><strong>Potpis za {device}</strong>
        <button type="button" disabled={blocked} onClick={()=>adjust(centered())}>Vrati kadar</button></div>
      <div className="au-mark-grid" role="group" aria-label="Stil potpisa">
        {styles.map(({id,name})=><button type="button" key={id} disabled={blocked} aria-pressed={mark===id} aria-label={name}
          onClick={()=>selectMark(id)}><span className={'au-example au-'+id}>© {author}</span>{name}</button>)}
      </div>
      <div className="au-mark-options">
        <button type="button" onClick={()=>selectMark('existing')} disabled={blocked} aria-pressed={mark==='existing'}>
          <Check size={15}/>Već je potpisana
        </button>
        <button type="button" onClick={()=>selectMark('logo')} disabled={blocked} aria-pressed={mark==='logo'}>
          <PenTool size={15}/>Vlastiti logo
        </button>
      </div>
      {mark==='logo' && <div className="au-picks"><label><PenTool size={17}/>
        {logo?'Promijeni logo':'Dodaj logo'}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={blocked} onChange={e=>{void pick(e.target.files?.[0],true);e.currentTarget.value='';}}/>
      </label></div>}
      {mark==='existing' ? <p>Provjeri da potpis nije odrezan. Ako ga ovdje nema, odaberi stil iznad. Urednik provjerava potpis prije objave.</p> :
        <p>{mark==='logo'?'Odaberi logo do 5 MB, najbolje prozirni PNG. ':''}Potpis dodajemo dolje desno. U svakom kadru možeš odabrati drukčiji potpis.</p>}
      <button className="au-inspect" type="button" disabled={!canConfirm} onClick={inspectMark}>
        <ZoomIn size={17}/> {mark==='existing'?'Provjeri cijeli kadar':'Povećaj potpis'}
      </button>
      <dialog className="au-loupe" ref={loupe} aria-label="Provjera potpisa" onClick={e=>{if(e.target===e.currentTarget)loupe.current?.close();}}>
        <div className="au-row"><strong>Potpis za {device}</strong>
          <button type="button" onClick={()=>loupe.current?.close()}><X size={16}/> Zatvori</button></div>
        <div className="au-loupe-image"><canvas ref={closeup} className={mark==='existing'?'au-uncut':''} aria-label="Povećani prikaz potpisa"/></div>
        <p>Provjeri da je potpis čitljiv i unutar odabranog kadra.</p>
      </dialog>
      <button type="button" className="au-confirm" disabled={!canConfirm} aria-pressed={review[format]} onClick={confirmFrame}>
        <Check size={17}/>{review[format]?'Nastavi s kadrom za ':'Potvrdi kadar za '}{device}
      </button>
      {choice==='both'&&remaining&&<p role="status">{review.mobile||review.desktop?'Preostaje još kadar za '+(remaining.key==='mobile'?'mobitel.':'računalo.'):'Potvrdi oba kadra prije slanja.'}</p>}
    </div>}
    {image && details && <div className="au-fields au-details">
      <div className="au-row"><h2>Za izložbu</h2><small>03 / 03</small></div>
      <label>Naslov <span>· neobvezno</span><input type="text" maxLength={70} value={title} disabled={blocked} onChange={e=>setTitle(e.target.value)}
        placeholder="Primjerice, Prva bura na Rivi" aria-describedby="au-title" aria-invalid={!validTitle}/></label>
      <p id="au-title">{validTitle?'Ako preskočiš naslov, odabrat će ga uredništvo prije objave.':'Upiši čitljiv naslov ili ostavi polje prazno.'}</p>
      <label>Priča iza fotografije <span>· neobvezno</span><textarea rows={3} maxLength={220} value={story} disabled={busy} onChange={e=>setStory(e.target.value)} placeholder="Gdje je nastala? Koji si trenutak čekao?"/></label>
      <p className="au-story-hint">Uz fotografiju ćemo objaviti tvoje riječi. Izostavi imena i privatne detalje. <span>{story.length}/220</span></p>
      <div>
        <label>Tvoja javna poveznica <span>· neobvezno</span>
          <input type="text" autoCapitalize="none" spellCheck={false} aria-describedby="au-link" aria-invalid={link===null}
            maxLength={300} value={portfolio} disabled={busy} onChange={e=>setPortfolio(e.target.value)} placeholder="https://… ili @ime_profila"/>
        </label>
        <p id="au-link" className={link===null?'au-invalid':''}>{link===null
          ? 'Upiši punu HTTPS adresu ili Instagram profil koji počinje znakom @.'
          : link ? <>Na izložbi i uz ovu pozadinu prikazat ćemo <b>{link}</b>. Poveznicu možeš promijeniti ili izbrisati.</>
          : 'Polje ostavi prazno ako ne želiš poveznicu na svojoj izložbi.'}</p>
      </div>
      <PrintOptions title={title.trim()} profile={profile} save={save} disabled={blocked} choice={offer} change={setOffer}/>
      <div className="au-review">
        <b>© {author}</b>
        <p>{choice==='both'?'Šalješ dvije potpisane JPG kopije.':'Šalješ potpisanu JPG kopiju za '+device+'.'} Slanjem potvrđuješ dopuštenje za ove kadrove. Samo za osobnu, nekomercijalnu upotrebu.</p>
        {offer&&contact&&<p>Javni kontakt za ispis · <b>{contact}</b></p>}
      </div>
      <button className="iq-btn iq-yellow" disabled={!signedOff||blocked||link===null||invalidOffer||!validTitle}>{busy?'Šaljem…':'Pošalji na pregled'} <ArrowRight size={18}/></button>
      <button type="button" className="au-return" disabled={blocked} onClick={()=>setDetails(false)}><ArrowLeft size={16}/> Natrag na kadar i potpis</button>
      {problem && <p className="au-error" role="alert">{problem}</p>}
    </div>}
  </form>;
}
