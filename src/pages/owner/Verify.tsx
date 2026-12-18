import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { submitTip } from '@/components/community/tips';
import { businesses } from '@/data/mockData';

export default function OwnerVerify() {
  const navigate = useNavigate();
  const [sites,setSites] = useState<string[]>([]);
  const [id,setId] = useState('');
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [sent,setSent] = useState('');
  const [error,setError] = useState('');

  useEffect(() => {
    let alive=true;
    async function read() {
      const {data:{user}} = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) {navigate('/owner/login',{replace:true});return;}
      const {data,error} = await supabase.from('business_ownership').select('business_id').eq('owner_user_id',user.id);
      if (error) throw error;
      if (!alive) return;
      setSites(data.map(s=>s.business_id));
      if (data.length === 1) setId(data[0].business_id);
    }
    read().catch(()=>{if(alive)setError('Popis objekata nije dostupan. Pokušajte ponovno.');})
      .finally(()=>{if(alive)setLoading(false);});
    return ()=>{alive=false;};
  },[navigate]);

  async function request(kind:string) {
    if (!sites.includes(id) || busy || sent) return;
    setBusy(true);
    setError('');
    try {
      const {data:{user}} = await supabase.auth.getUser();
      if (!user) {navigate('/owner/login',{replace:true});return;}
      const {data,error} = await supabase.from('business_ownership').select('id')
        .eq('business_id',id).eq('owner_user_id',user.id).maybeSingle();
      if (error || !data) throw Error();
      const received=await submitTip({id:crypto.randomUUID(),topic:'mjesto',name:'Provjera profila · ' + kind,
        message:'Zahtjev za upute · objekt ' + id + ' · zapis o vlasništvu ' + data.id, url:''});
      if (received) setSent(kind);
      else setError('Zahtjev je već zaprimljen ili je trenutačno previše dojava.');
    } catch {setError('Nema potvrde primitka. Provjerite prijavu i pokušajte ponovno.');}
    finally {setBusy(false);}
  }

  return <div className="city-workspace">
    <header className="workspace-header">
      <div className="workspace-toolbar">
        <button onClick={() => navigate('/owner/dashboard')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-bold text-sm">Provjera profila</h1>
        <LanguageSelector />
      </div>
    </header>
    <div className="workspace-body space-y-4">
      {loading ? <p role="status">Učitavanje…</p> : sites.length ? <>
        <label className="block text-sm">Objekt
          <select className="w-full mt-1 p-3 rounded-xl bg-secondary" value={id}
            disabled={busy} onChange={e=>{setId(e.target.value);setError('');setSent('');}}>
            <option value="">Odaberite objekt</option>
            {sites.map(key=><option key={key} value={key}>{businesses.find(b=>b.id===key)?.name || key}</option>)}
          </select>
        </label>
        <p className="text-sm text-muted-foreground">Uredništvu šaljemo zahtjev za upute. Ovdje ne upisujte OIB niti šaljite dokumente.</p>
        {['OIB obrta ili tvrtke','Dokumentacija'].map(kind=><div key={kind} className="p-5 rounded-2xl bg-card border border-border">
          <h2 className="font-semibold text-sm">{kind}</h2>
          <button onClick={()=>request(kind)} disabled={!id || busy || !!sent}
            className="w-full mt-3 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm disabled:opacity-50">
            Zatraži upute za provjeru
          </button>
        </div>)}
        {sent && <p role="status">Zahtjev je zaprimljen. Provjera profila još nije dovršena.</p>}
      </> : !error && <button className="text-primary underline" onClick={()=>navigate('/owner/claim')}>Pošalji zahtjev za preuzimanje objekta</button>}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
    </div>
  </div>;
}
