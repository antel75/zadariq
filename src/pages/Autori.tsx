import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ImagePlus, LogOut, Monitor, Move, PenTool, RefreshCw, Smartphone, X } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { centered, decodeImage, frameBox, makeSignedPair, renderFrame, type Crop, type Format } from '@/components/photos/compose';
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
        <p>Pokloni nekome pogled na Zadar. Tvoj logo i potpis ostaju na svakoj pozadini.</p>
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
function Composer({author, onDone, onBusy}: {author:string; onDone:()=>void; onBusy:(value:boolean)=>void}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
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
  const current = crops[format];
  const size = image && frameBox(image, format, current.zoom);
  const blocked = busy || reading;
  const signedOff = review.mobile && review.desktop && !previewError;

  useEffect(()=>{
    if (ref.current && image) {
      try {
        renderFrame(ref.current, image, logo, author, format, current);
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
      else {setImage(loaded); setCrops(defaults()); setFormat('mobile');}
    } catch (reason) {
      setFileError(reason instanceof Error ? reason.message : 'Ne mogu učitati odabranu sliku.');
    } finally {setReading(false);}
  }
  function adjust(change:Partial<Crop>) {
    if (blocked) return;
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
      x:dx>.001?bound(start.origin.x-(e.clientX-start.x)/width/dx):start.origin.x,
      y:dy>.001?bound(start.origin.y-(e.clientY-start.y)/height/dy):start.origin.y,
    });
  }
  async function upload(e:FormEvent) {
    e.preventDefault();
    if (!image || !logo || !consent || !signedOff || blocked) return;
    if (!title.trim()) { setProblem('Upiši naslov fotografije.'); return; }
    if (portfolio.trim()) {
      try {
        const url = new URL(portfolio.trim());
        if (url.protocol!=='https:' || url.username || url.password) throw Error();
      } catch {setProblem('Upiši javnu HTTPS adresu svojeg portfolija ili ostavi polje prazno.');return;}
    }
    setProblem(''); setBusy(true); onBusy(true);
    try {
      const versions=await makeSignedPair(image,logo,author,crops);
      await submitPhoto({title:title.trim(),story:story.trim(),portfolio:portfolio.trim(),consent,...versions});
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
      <p>Fotografija do 45 MB i logo do 5 MB. Učitaj JPG, WebP ili PNG. Za logo preporučujemo prozirni PNG.</p>
      {reading && <p role="status">Učitavam sliku…</p>}
      {fileError && <p className="au-error" role="alert">{fileError}</p>}
    </div>
    <div className="au-preview">
      <div className="au-tabs">{formats.map(({key,title,icon:Icon})=><button type="button" disabled={blocked} key={key} aria-pressed={format===key} onClick={()=>setFormat(key)}>
        <Icon size={17}/> {title} {review[key] && <Check size={16} aria-label="Potvrđen kadar"/>}
      </button>)}</div>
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
        {image && <div className="au-hint"><Move size={14}/> Pomakni sliku prstom ili strelicama</div>}
      </div>
      {previewError && <p className="au-error" role="alert">Pregled nije uspio. Odaberi manju fotografiju.</p>}
      {size && <div className="au-row"><small>{size.width} × {size.height} px</small><button type="button" disabled={blocked} onClick={()=>adjust(centered())}>Vrati kadar</button></div>}
    </div>
    <div className="au-fields au-settings">
      <div className="au-row"><h2>Kadar i potpis</h2><small>02 / 03</small></div>
      <label>Povećanje · {current.zoom.toFixed(2).replace('.',',')} ×
        <input type="range" min="1" max="2.5" step=".01" disabled={!image || blocked} value={current.zoom} onChange={e=>adjust({zoom:+e.target.value})}/></label>
      <label>Logo i potpis „© {author}”
        <select value={current.side} disabled={!image || blocked} onChange={e=>adjust({side:e.target.value as Crop['side']})}>
          <option value="right">Dolje desno</option><option value="left">Dolje lijevo</option>
        </select>
      </label>
      <button type="button" className="au-confirm" disabled={blocked||!image||!logo||previewError} aria-pressed={review[format]}
        onClick={()=>{setReview(prev=>({...prev,[format]:true}));const other=format==='mobile'?'desktop':'mobile';if(!review[other])setFormat(other);}}>
        <Check size={17}/>{review[format]?'Potvrđeno za ':'Potvrdi kadar za '}{format==='mobile'?'mobitel':'računalo'}
      </button>
      <p role="status">{signedOff?'Oba su kadra potvrđena. Ispuni podatke za galeriju i pošalji ih uredništvu.':review.mobile||review.desktop
        ?'Preostaje još kadar za '+(review.mobile?'računalo.':'mobitel.')
        :'Namjesti i potvrdi oba kadra. Provjeri da se logo dobro vidi i ne prekriva važan detalj.'}</p>
    </div>
    <div className="au-fields au-details">
      <div className="au-row"><h2>Za galeriju</h2><small>03 / 03</small></div>
      <label>Naslov<input type="text" required maxLength={70} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)} placeholder="Primjerice, Prva bura na Rivi"/></label>
      <label>O kadru <span>· neobvezno</span><textarea rows={2} maxLength={220} value={story} disabled={busy} onChange={e=>setStory(e.target.value)} placeholder="Gdje je nastala fotografija? Što ti je privuklo pažnju?"/></label>
      <label>Javni portfolio <span>· neobvezno</span><input type="url" maxLength={300} value={portfolio} disabled={busy} onChange={e=>setPortfolio(e.target.value)} placeholder="https://"/></label>
      <label className="au-consent"><input type="checkbox" required disabled={busy} checked={consent} onChange={e=>setConsent(e.target.checked)}/>
        <span>Autor sam ove fotografije i imam pravo koristiti logo. Dopuštam prilagodbu kadra, objavu potpisanih verzija uz svoje ime na ZadarIQ-u i besplatno preuzimanje za osobnu upotrebu.</span>
      </label>
      <button className="iq-btn iq-yellow" disabled={!signedOff||!consent||blocked||!title.trim()}>{busy?'Šaljem…':'Pošalji na pregled'} <ArrowRight size={18}/></button>
      <p>{!signedOff ? 'Za slanje potvrdi obje verzije fotografije u koraku 2.' : 'Šalju se samo dvije potpisane JPG kopije. Objavljujemo ih nakon uredničkog pregleda.'}</p>
    </div>
    {problem && <p className="au-error" role="alert">{problem}</p>}
  </form>;
}

const states = {pending:'Na pregledu', published:'Objavljeno', withdrawn:'Povučeno'};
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
    setNotice('Obje su verzije poslane uredništvu na pregled. Status prati pod „Moje fotografije”.');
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
              <li><b>Pregledaj obje verzije.</b> Pomakni i povećaj kadar za svaki ekran. Odaberi stranu za logo i potvrdi oba prikaza.</li>
              <li><b>Dodaj naslov i portfolio.</b> Provjeri tekst, potvrdi dopuštenje i pošalji na pregled. Nakon odobrenja slika se pojavljuje u galeriji.</li>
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
              <div><h3>{item.title}</h3><span data-state={item.status}>{states[item.status]}</span></div>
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
