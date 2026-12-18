import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, ArrowRight, ChevronDown, LogOut, RefreshCw, X, ArrowUpRight } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { ProfileContacts } from '@/components/photos/PrintOptions';
import type { PrintProfile } from '@/lib/photos/print';
import { Composer } from '@/components/photos/Composer';
import { DownloadStats, WorkStats } from '@/components/photos/DownloadStats';
import { authorPath, defaultPortfolio } from '@/lib/photos/exhibitions';
import { getStudio, logoutStudio, redeemInvite, savePrintProfile, withdrawPhoto, type StudioData } from '@/lib/photos/client';
import './Autori.css';

const minPasswordLength = 10;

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
    const length=[...password].length;
    if (length < minPasswordLength || length > 128) {
      setError('Lozinka mora imati od ' + minPasswordLength + ' do 128 znakova.'); return;
    }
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
      <img src="/pozadine/kad-zapuse-jugo-preview.jpg" alt="" />
      <div>
        <span className="au-eyebrow">Zadar na ekranu</span>
        <h1>Tvoj <br/>atelje<span>.</span></h1>
        <p>Pokloni svoj pogled na Zadar za mobitel ili računalo. Uz pozadinu tjedna ističemo tvoje ime i poveznicu na tvoje radove.</p>
      </div>
      <small>Kad zapuše jugo · © ZadarIQ</small>
    </div>
    <form onSubmit={login} className="au-fields">
      <div className="au-tabs">
        <button type="button" disabled={busy} aria-pressed={!first} onClick={()=>change(false)}>Prijava</button>
        <button type="button" disabled={busy} aria-pressed={first} onClick={()=>change(true)}>Prvi pristup</button>
      </div>
      <div>
        <h2>{first ? 'Aktiviraj pozivnicu' : 'Dobro došli, fotografi'}</h2>
        <p>{first ? 'Upotrijebi osobni kod samo jednom. Odaberi svoju lozinku od najmanje ' + minPasswordLength + ' znakova.' : 'Ako već imaš račun, upiši svoje korisničko ime i lozinku.'}</p>
      </div>
      {first ? <label>Jednokratni kod<input key="invite" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} required value={code} onChange={e=>setCode(e.target.value)} /></label>
        : <label>Korisničko ime<input key="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={user} onChange={e=>setUser(e.target.value)} /></label>}
      <label>{first ? 'Nova lozinka' : 'Lozinka'}<input type="password" autoComplete={first ? 'new-password' : 'current-password'} required minLength={minPasswordLength} value={password} onChange={e=>setPassword(e.target.value)} /></label>
      {first && <label>Ponovi lozinku<input type="password" autoComplete="new-password" required minLength={minPasswordLength} value={repeat} onChange={e=>setRepeat(e.target.value)} /></label>}
      {error && <p className="au-error" role="alert">{error}</p>}
      <button className="iq-btn iq-yellow" disabled={busy}>{busy ? 'Provjeravam…' : first ? 'Aktiviraj račun' : 'Prijavi se'} <ArrowRight size={18}/></button>
      <details className="au-help"><summary>Kako pristupiti kutku? <ChevronDown size={16}/></summary>
        <p>Pristup je za pozvane fotografe. Otvori osobnu poveznicu iz pozivnice ili odaberi „Prvi pristup” i upiši kod. Nakon aktivacije spremi korisničko ime i lozinku u upravitelj lozinki.</p>
        <p>Za izgubljenu pozivnicu ili lozinku obrati se uredniku koji ti je poslao pozivnicu. Lozinku ne šalji nikome.</p>
      </details>
    </form>
  </section>;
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
  const [saving,setSaving]=useState(false);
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

  const profile=data?.printProfile ?? {whatsapp:'',email:'',webshop:''};
  async function save(profile:PrintProfile){
    if (busy||saving||pending||!data) throw Error();
    setSaving(true);
    try {
      const updated=await savePrintProfile(profile);
      setData(previous=>previous && {...previous, printProfile:updated});
    } finally {setSaving(false);}
  }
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
    <Helmet><title>Prijava za autore · ZadarIQ</title><meta name="robots" content="noindex,nofollow"/><meta name="referrer" content="no-referrer"/></Helmet>
    <main className="iq-wrap au" lang="hr">
      <div className="au-top">
        <Link to="/autori"><ArrowLeft size={17}/> Izložbe autora</Link>
        {data && <button type="button" onClick={signOut} disabled={pending||busy||saving}><LogOut size={16}/> Odjava</button>}
      </div>
      {notice && <p className="au-note" role="status">{notice}</p>}
      {error && <div className="au-error" role="alert">{error} <button type="button" onClick={()=>setRefresh(r=>r+1)}>Pokušaj ponovno</button></div>}
      {loading ? <p role="status">Provjeravam prijavu…</p> :
        !data ? <Login key={invite} invite={invite} onLogin={value=>{setData(value);setInvite('');setError('');setNotice('Prijava je uspjela. Za sljedeći posjet spremi korisničko ime „'+value.username+'”.');}}/> :
        <>
          <div className="au-welcome">
            <div><span className="au-eyebrow">Privatni atelje</span><h1>{data.author}<span>.</span></h1>
              <p>Korisničko ime <b>{data.username}</b></p>
            </div>
            <div className="au-tools">
              {(defaultPortfolio(data.author) || data.photos.some(item=>item.status==='published' && item.publishedAt && Date.parse(item.publishedAt)<=Date.now())) &&
                <Link to={authorPath(data.author)} target="_blank" rel="noopener noreferrer">Moja izložba <ArrowUpRight size={16}/></Link>}
              <a href="#moje">Moje fotografije ({data.photos.length}) <ChevronDown size={16}/></a>
            </div>
          </div>
          <DownloadStats photos={data.photos}/>
          <ProfileContacts key={data.username} profile={profile} save={save} disabled={pending||busy||saving}/>
          <Composer profile={profile} save={save} saving={saving||pending} key={data.username+'-'+version} author={data.author} onDone={done} onBusy={setBusy}/>
          <section className="au-list" id="moje">
            <div className="au-row"><h2>Moje fotografije</h2>
              <button type="button" disabled={pending||busy||saving} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={15}/> Osvježi</button>
            </div>
            {data.photos.length===0 && <p>Ovdje će se pojaviti prva fotografija nakon slanja.</p>}
            {data.photos.map(item=><article key={item.id}>
              {item.status!=='withdrawn' && (item.desktop||item.mobile) && <img src={item.desktop||item.mobile} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
              <div><h3>{item.title || 'Naslov bira uredništvo'}</h3><span data-state={item.status}>{statusLabel(item)}</span>
                <WorkStats item={item}/>
              </div>
              {item.status!=='withdrawn' && (confirm===item.id ? <div className="au-ask">
                <p>Povući fotografiju? To neće ukloniti već preuzete kopije.</p>
                <button type="button" disabled={busy||pending||saving} onClick={()=>setConfirm(null)}>Odustani</button>
                <button type="button" disabled={busy||pending||saving} onClick={()=>withdraw(item.id)}>Da, povuci</button>
              </div> : <button type="button" disabled={busy||pending||saving} onClick={()=>setConfirm(item.id)}><X size={15}/> Povuci</button>)}
            </article>)}
          </section>
        </>}
    </main>
    <Footer/>
  </>;
}
