import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ImagePlus, LogOut, Monitor, Move, PenTool, RefreshCw, Smartphone, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { availableFormats, centered, decodeImage, frameBox, makeWallpapers, renderFrame, targets, type Choice, type Crop, type Format } from '@/components/photos/compose';
import { getStudio, logoutStudio, redeemInvite, submitPhoto, withdrawPhoto, type StudioData } from '@/lib/photos/client';
import './Autori.css';

function Login({ invite, onLogin }: { invite: string; onLogin: (data: StudioData) => void }) {
  const [first, setFirst] = useState(Boolean(invite));
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [code, setCode] = useState(invite);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (newAccount: boolean) => {
    if (newAccount === first) return;
    setFirst(newAccount); setError(''); setPassword(''); setRepeat('');
  };
  async function login(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (first && repeat !== password) {
      setError('Lozinke se ne podudaraju. Provjeri oba unosa.'); return;
    }
    setError(''); setBusy(true);
    try {
      onLogin(await redeemInvite(first ? code.trim() : user.trim(), password));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Prijava nije uspjela. Provjeri podatke i pokušaj ponovno.');
    } finally { setBusy(false); }
  }
  return <section className="au-login">
    <div className="au-hero">
      <img src="/otkrica/zadar.jpg" alt="" />
      <div>
        <span className="au-eyebrow">Zadar na ekranu</span>
        <h1>Autorski <br/>kutak<span>.</span></h1>
        <p>Pokloni svoj pogled na Zadar za mobitel ili računalo. Uz pozadinu tjedna ističemo tvoje ime i poveznicu na tvoje radove.</p>
      </div>
      <small>AI ilustracija Zadra</small>
    </div>
    <form onSubmit={login} className="au-fields">
      <div className="au-tabs">
        <button type="button" disabled={busy} aria-pressed={!first} onClick={()=>change(false)}>Prijava</button>
        <button type="button" disabled={busy} aria-pressed={first} onClick={()=>change(true)}>Prvi pristup</button>
      </div>
      <div>
        <h2>{first ? 'Aktiviraj pozivnicu' : 'Dobro došli, fotografi'}</h2>
        <p>{first ? 'Upotrijebi osobni kod samo jednom. Odaberi svoju lozinku od najmanje 14 znakova.' : 'Ako već imaš račun, upiši svoje korisničko ime i lozinku.'}</p>
      </div>
      {first ? <label>Jednokratni kod<input key="invite" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} required value={code} onChange={e=>setCode(e.target.value)} /></label>
        : <label>Korisničko ime<input key="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={user} onChange={e=>setUser(e.target.value)} /></label>}
      <label>{first ? 'Nova lozinka' : 'Lozinka'}<input type="password" autoComplete={first ? 'new-password' : 'current-password'} required minLength={14} value={password} onChange={e=>setPassword(e.target.value)} /></label>
      {first && <label>Ponovi lozinku<input type="password" autoComplete="new-password" required minLength={14} value={repeat} onChange={e=>setRepeat(e.target.value)} /></label>}
      {error && <p className="au-error" role="alert">{error}</p>}
      <button className="iq-btn iq-yellow" disabled={busy}>{busy ? 'Provjeravam…' : first ? 'Aktiviraj račun' : 'Prijavi se'} <ArrowRight size={18}/></button>
      <details className="au-help"><summary>Kako pristupiti kutku? <ChevronDown size={16}/></summary>
        <p>Pristup je za pozvane fotografe. Otvori osobnu poveznicu iz pozivnice ili odaberi „Prvi pristup” i upiši kod. Nakon aktivacije spremi korisničko ime i lozinku u upravitelj lozinki.</p>
        <p>Za izgubljenu pozivnicu ili lozinku obrati se uredniku koji ti je poslao pozivnicu. Lozinku ne šalji nikome.</p>
      </details>
    </form>
  </section>;
}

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

function Composer({author, onDone, onBusy}: {author:string; onDone:()=>void; onBusy:(value:boolean)=>void}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [choice, setChoice] = useState<Choice>('both');
  const [format, setFormat] = useState<Format>('mobile');
  const [crops, setCrops] = useState(defaults);
  const [review, setReview] = useState(unseen);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [problem, setProblem] = useState('');
  const [fileError, setFileError] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{x:number;y:number;origin:Crop} | null>(null);
  const available = image && availableFormats(image);
  const selected = formats.filter(({key})=>choice==='both'||key===choice);
  const remaining = selected.find(({key})=>!review[key]);
  const current = crops[format];
  const size = image && frameBox(image, format, current.zoom);
  const blocked = busy || reading;
  const signedOff = image && logo && !remaining && !previewError;
  const link = publicLink(portfolio);

  useEffect(()=>{
    if (ref.current && image) {
      try {
        renderFrame(ref.current, image, logo, author, format, current, true);
        setPreviewError(false);
      } catch {
        setPreviewError(true);
      }
    }
  },[image,logo,author,format,current]);

  async function pick(file: File | undefined, stamp: boolean) {
    if (!file || blocked) return;
    setReading(true); setProblem(''); setFileError(''); setReview(unseen); setConsent(false);
    if (stamp) setLogo(null); else setImage(null);
    try {
      const loaded = await decodeImage(file, stamp);
      if (stamp) setLogo(loaded);
      else {
        const fit = availableFormats(loaded)!;
        setImage(loaded); setCrops(defaults()); setChoice(fit); setFormat(fit==='desktop'?'desktop':'mobile');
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
    setConsent(false);
    setProblem('');
  }
  function adjust(change:Partial<Crop>) {
    if (blocked) return;
    if ((Object.keys(change) as (keyof Crop)[]).every(key=>current[key]===change[key])) return;
    setCrops(prev=>({...prev,[format]:{...prev[format],...change}}));
    setReview(prev=>({...prev,[format]:false}));
    setConsent(false);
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
  async function upload(e:FormEvent) {
    e.preventDefault();
    if (!image || !logo || !consent || !signedOff || blocked) return;
    if (!title.trim()) { setProblem('Upiši naslov fotografije.'); return; }
    if (link===null) return;
    setProblem(''); setBusy(true); onBusy(true);
    try {
      const versions=await makeWallpapers(image,logo,author,crops,choice);
      await submitPhoto({title:title.trim(),story:story.trim(),portfolio:link,consent,...versions});
      onDone();
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : 'Slanje nije uspjelo. Provjeri vezu i pokušaj ponovno.');
    } finally {setBusy(false); onBusy(false);}
  }
  return <form className="au-compose" onSubmit={upload}>
    <div className="au-files">
      <div className="au-row"><h2>Nova fotografija</h2><small>01 / 03</small></div>
      <div className="au-picks">
        {[false,true].map(stamp=><label key={String(stamp)}>
          {stamp?<PenTool size={17}/>:<ImagePlus size={19}/>}
          {stamp?(logo?'Promijeni logo':'Dodaj logo'):(image?'Promijeni sliku':'Odaberi sliku')}
          <input type="file" disabled={blocked} accept="image/jpeg,image/png,image/webp" onChange={e=>{void pick(e.target.files?.[0],stamp);e.currentTarget.value='';}} />
        </label>)}
      </div>
      <p>Odaberi JPG, WebP ili PNG do 45 MB. Dodaj svoj logo do 5 MB, najbolje prozirni PNG.</p>
      <div className="au-output">
        <h3>Koju pozadinu poklanjaš?</h3>
        <div className="au-choices" role="group" aria-label="Formati za preuzimanje">
          {choices.map(option=><button type="button" key={option} disabled={blocked||!image||(available!=='both'&&option!==available)}
            aria-pressed={choice===option && !!image} onClick={()=>choose(option)}>
            {option==='both'?'Oba formata':targets[option].label}
          </button>)}
        </div>
        <div className="au-specs">
          {formats.map(({key,icon:Icon})=><div key={key}>
            <Icon size={16}/> <span>{targets[key].label}{key==='mobile'?' (QHD+)':''}</span>
            <strong>{targets[key].width} × {targets[key].height} px</strong>
          </div>)}
        </div>
        <p>{image
          ? `Izvornik ima ${image.naturalWidth} × ${image.naturalHeight} px. ` + (available==='both'
            ? 'Možeš pokloniti jedan ili oba formata.'
            : available==='desktop'?'Za mobitel je potrebno barem 3200 px visine.':'Za računalo je potrebno barem 3840 px širine.')
          : 'Odaberi fotografiju barem tih dimenzija. Ponudit ćemo ti formate koji stanu u kadar bez rastezanja.'}</p>
      </div>
      {reading && <p role="status">Učitavam sliku…</p>}
      {fileError && <p className="au-error" role="alert">{fileError}</p>}
    </div>
    <div className="au-preview">
      {selected.length>1 ? <div className="au-tabs" role="group" aria-label="Pregled kadra">{selected.map(({key,title,icon:Icon})=><button type="button" disabled={blocked||!image} key={key} aria-pressed={format===key} onClick={()=>setFormat(key)}>
        <Icon size={17}/> {title} {review[key] && <Check size={16} aria-label="Potvrđen kadar"/>}
      </button>)}</div> : <strong className="au-single">Pregled · {targets[format].label}</strong>}
      <div className={'au-stage au-'+format}>
        {!image ? <div className="au-empty"><ImagePlus size={37}/><strong>Ovdje ćeš vidjeti svoj kadar</strong><span>Izvornik ostaje na tvojem uređaju.</span></div>
          : <div className="au-frame">
            <canvas ref={ref} aria-label={'Potpisani kadar za '+(format==='mobile'?'mobitel':'računalo')} tabIndex={0}
              onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,origin:current};}}
              onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}
              onKeyDown={e=>{
                if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)) return;
                e.preventDefault();
                adjust({x:bound(current.x+(e.key==='ArrowRight'?.025:e.key==='ArrowLeft'?-.025:0)),
                  y:bound(current.y+(e.key==='ArrowDown'?.025:e.key==='ArrowUp'?-.025:0))});
              }}/>
          </div>}
        {size && <div className="au-hint">{size.imageWidth>size.width+.01||size.imageHeight>size.height+.01
          ? <><Move size={14}/> Pomakni sliku prstom ili strelicama</>
          : 'Cijela fotografija stane u kadar'}</div>}
      </div>
      {previewError && <p className="au-error" role="alert">Pregled nije uspio. Odaberi drugu fotografiju.</p>}
      {size && <div className="au-row"><small>{size.width} × {size.height} px</small><button type="button" disabled={blocked} onClick={()=>adjust(centered())}>Vrati kadar</button></div>}
    </div>
    <div className="au-fields au-settings">
      <div className="au-row"><h2>Kadar i potpis</h2><small>02 / 03</small></div>
      {size?.maxZoom===1 ? <p>Za ovaj format zadržavamo izvornu razlučivost bez dodatnog povećanja.</p>
        : <label>Povećanje · {current.zoom.toFixed(2).replace('.',',')} ×
          <input type="range" min="1" max={size?.maxZoom??1} step=".01" disabled={!image || blocked} value={current.zoom} onChange={e=>adjust({zoom:+e.target.value})}/></label>}
      <label>Logo i potpis „© {author}”
        <select value={current.side} disabled={!image || blocked} onChange={e=>adjust({side:e.target.value as Crop['side']})}>
          <option value="right">Dolje desno</option><option value="left">Dolje lijevo</option>
        </select>
      </label>
      <button type="button" className="au-confirm" disabled={blocked||!image||!logo||previewError} aria-pressed={review[format]}
        onClick={()=>{setReview(prev=>({...prev,[format]:true}));const other=format==='mobile'?'desktop':'mobile';if(choice==='both'&&!review[other])setFormat(other);}}>
        <Check size={17}/>{review[format]?'Potvrđeno za ':'Potvrdi kadar za '}{format==='mobile'?'mobitel':'računalo'}
      </button>
      <p role="status">{signedOff ? 'Spremno za slanje. Dodaj naslov i potvrdi dopuštenje za objavu.'
        : !logo ? 'Za potvrdu kadra dodaj svoj logo.'
        : choice==='both' && remaining && (review.mobile||review.desktop)
          ? 'Preostaje još kadar za '+(remaining.key==='mobile'?'mobitel.':'računalo.')
          : 'Namjesti kadar i provjeri da se logo dobro vidi i ne prekriva važan detalj.'}</p>
    </div>
    <div className="au-fields au-details">
      <div className="au-row"><h2>Za galeriju</h2><small>03 / 03</small></div>
      <label>Naslov<input type="text" required maxLength={70} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)} placeholder="Primjerice, Prva bura na Rivi"/></label>
      <label>O kadru <span>· neobvezno</span><textarea rows={2} maxLength={220} value={story} disabled={busy} onChange={e=>setStory(e.target.value)} placeholder="Gdje je nastala fotografija? Što ti je privuklo pažnju?"/></label>
      <div>
        <label>Tvoja javna poveznica <span>· neobvezno</span>
          <input type="text" autoCapitalize="none" spellCheck={false} aria-describedby="au-link" aria-invalid={link===null}
            maxLength={300} value={portfolio} disabled={busy} onChange={e=>{setPortfolio(e.target.value);setConsent(false);}} placeholder="https://… ili @ime_profila"/>
        </label>
        <p id="au-link" className={link===null?'au-invalid':''}>{link===null
          ? 'Upiši punu HTTPS adresu ili Instagram profil koji počinje znakom @.'
          : link ? 'Uz tvoje ime prikazat ćemo poveznicu na '+link
          : 'Usmjeri posjetitelje na svoju stranicu, web trgovinu ili Instagram.'}</p>
      </div>
      <label className="au-consent"><input type="checkbox" required disabled={blocked||!signedOff} checked={consent} onChange={e=>setConsent(e.target.checked)}/>
        <span>Autor sam fotografije i imam pravo koristiti logo. Dopuštam objavu odabranih kadrova s mojim potpisom{link?' i poveznicom':''} na naslovnici i u galeriji ZadarIQ-a te besplatno preuzimanje za osobnu upotrebu.</span>
      </label>
      <button className="iq-btn iq-yellow" disabled={!signedOff||!consent||blocked||!title.trim()||link===null}>{busy?'Šaljem…':'Pošalji na pregled'} <ArrowRight size={18}/></button>
      <p>{!signedOff ? 'Prije slanja potvrdi svaki odabrani kadar u koraku 2.'
        : choice==='both'?'Šalješ dvije potpisane JPG kopije. Izvornik ostaje kod tebe.'
        : 'Šalješ potpisanu JPG kopiju za '+(choice==='mobile'?'mobitel.':'računalo.')+' Izvornik ostaje kod tebe.'}</p>
    </div>
    {problem && <p className="au-error" role="alert">{problem}</p>}
  </form>;
}

const states = {pending:'Na pregledu', published:'Objavljeno', withdrawn:'Povučeno'};
const scheduled = new Intl.DateTimeFormat('hr-HR',{timeZone:'Europe/Zagreb',day:'numeric', month:'long',year:'numeric'});
function statusLabel(item:StudioData['photos'][number]) {
  const date = item.publishedAt && new Date(item.publishedAt);
  if (item.status==='published' && date && date.getTime()>Date.now()) {
    return 'Objava zakazana za '+scheduled.format(date);
  }
  return states[item.status];
}
export default function Autori() {
  const [invite, setInvite] = useState('');
  const [data,setData] = useState<StudioData|null>(null);
  const [loading,setLoading] = useState(true);
  const [pending,setPending] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [confirm,setConfirm] = useState<string|null>(null);
  const [version,setVersion] = useState(0);
  const [refresh, setRefresh] = useState(0);

  useEffect(()=>{
    function readInvite() {
      const code = new URLSearchParams(window.location.hash.slice(1)).get('poziv');
      if (!code) return;
      window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
      setInvite(code);
    }
    readInvite();
    window.addEventListener('hashchange',readInvite);
    return () => window.removeEventListener('hashchange',readInvite);
  },[]);

  useEffect(()=>{
    let ignore = false;
    setError(''); setPending(true);
    getStudio().then(value=>{
      if(!ignore) setData(value);
    }).catch(()=>{
      if(!ignore) setError('Ne mogu dohvatiti stanje računa. Provjeri vezu i pokušaj ponovno.');
    }).finally(()=>{if(!ignore){setLoading(false);setPending(false);}});
    return ()=>{ignore=true;};
  },[refresh]);

  async function signOut(){
    setBusy(true);setError('');setNotice('');
    try {
      await logoutStudio();
      setData(null);setConfirm(null);
    } catch {setError('Odjava nije uspjela. Provjeri vezu i pokušaj ponovno.');}
    finally {setBusy(false);}
  }
  async function withdraw(id:string){
    setBusy(true);setError('');setNotice('');
    try {
      await withdrawPhoto(id);
      setConfirm(null);
      setNotice('Fotografija je povučena iz ponude.');
      setRefresh(last=>last+1);
    } catch {setError('Povlačenje nije uspjelo. Osvježi popis i pokušaj ponovno.');}
    finally {setBusy(false);}
  }
  const done=()=>{
    setConfirm(null);setVersion(v=>v+1);setRefresh(r=>r+1);
    setNotice('Fotografija je poslana uredništvu na pregled. Datum objave nakon odobrenja potraži pod „Moje fotografije”.');
    window.scrollTo(0,0);
  };
  return <>
    <Helmet><title>Autorski kutak · ZadarIQ</title><meta name="robots" content="noindex,nofollow"/><meta name="referrer" content="no-referrer"/></Helmet>
    <main className="iq-wrap au" lang="hr">
      <div className="au-top">
        <Link to="/pozadine"><ArrowLeft size={17}/> Zadar na ekranu</Link>
        {data && <button type="button" onClick={signOut} disabled={pending||busy}><LogOut size={16}/> Odjava</button>}
      </div>
      {notice && <p className="au-note" role="status">{notice}</p>}
      {error && <div className="au-error" role="alert">{error} <button type="button" onClick={()=>setRefresh(r=>r+1)}>Pokušaj ponovno</button></div>}
      {loading ? <p role="status">Provjeravam prijavu…</p> :
        !data ? <Login key={invite} invite={invite} onLogin={value=>{setData(value);setInvite('');setError('');setNotice('Prijava je uspjela. Za sljedeći posjet spremi korisničko ime „'+value.username+'”.');}}/> :
        <>
          <div className="au-welcome">
            <div><span className="au-eyebrow">Autorski kutak</span><h1>{data.author}<span>.</span></h1>
              <p>Korisničko ime <b>{data.username}</b></p>
            </div>
            <a href="#moje">Moje fotografije ({data.photos.length}) <ChevronDown size={16}/></a>
          </div>
          <details className="au-guide" open={!data.photos.length}>
            <summary>Kako darovati fotografiju? <ChevronDown size={18}/></summary>
            <ol>
              <li><b>Odaberi svoj pogled na Zadar.</b> Učitaj fotografiju i svoj logo. Izbjegni prepoznatljiva lica i privatne detalje.</li>
              <li><b>Odaberi format.</b> Pokloni pozadinu za mobitel, računalo ili oba uređaja. Prilagodi kadar, smjesti logo i potvrdi svaki odabrani prikaz.</li>
              <li><b>Predstavi svoj rad.</b> Dodaj naslov i poveznicu po želji. Kad uredništvo odobri fotografiju, dobit će svoj tjedan na naslovnici i zatim ostati dostupna u galeriji.</li>
            </ol>
          </details>
          <Composer key={version} author={data.author} onDone={done} onBusy={setBusy}/>
          <section className="au-list" id="moje">
            <div className="au-row"><h2>Moje fotografije</h2>
              <button type="button" disabled={pending||busy} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={15}/> Osvježi</button>
            </div>
            {data.photos.length===0 && <p>Ovdje će se pojaviti prva fotografija nakon slanja.</p>}
            {data.photos.map(item=><article key={item.id}>
              {item.status!=='withdrawn' && (item.desktop||item.mobile) && <img src={item.desktop||item.mobile} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
              <div><h3>{item.title}</h3><span data-state={item.status}>{statusLabel(item)}</span></div>
              {item.status!=='withdrawn' && (confirm===item.id ? <div className="au-ask">
                <p>Povući fotografiju? To neće ukloniti već preuzete kopije.</p>
                <button type="button" disabled={busy||pending} onClick={()=>setConfirm(null)}>Odustani</button>
                <button type="button" disabled={busy||pending} onClick={()=>withdraw(item.id)}>Da, povuci</button>
              </div> : <button type="button" disabled={busy||pending} onClick={()=>setConfirm(item.id)}><X size={15}/> Povuci</button>)}
            </article>)}
          </section>
        </>}
    </main>
    <Footer/>
  </>;
}
