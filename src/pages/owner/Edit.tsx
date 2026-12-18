import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

import { DAYS, emptyHours, contactError, decodeNotes, type Details } from './forms';
import { currentOwner } from './service';
import { businesses } from '@/data/mockData';
import { submitTip } from '@/components/community/tips';

export default function OwnerEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [original, setOriginal] = useState<{id:string; userId:string; form:Details} | null>(null);
  const [form,setForm] = useState<Details>({
    name:'',address:'',phone:'',website:'',description:'',forte:'',hours:{...emptyHours},
  });

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setOriginal(null);
    setError('');
    setSaved(false);
    async function load() {
      const { data:{user} } = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) {navigate('/owner/login',{replace:true}); return;}
      if (!id || !await currentOwner(id,user.id)) {
        if (alive) navigate('/owner/dashboard',{replace:true});
        return;
      }
      let initial: Details;
      if (id.startsWith('ap_')) {
        const { data:place, error } = await supabase.from('pending_places')
          .select('proposed_name, proposed_address, phone, website, notes')
          .eq('id',id.slice(3)).eq('status','approved').maybeSingle();
        if (error || !place) throw Error();
        initial = {name:place.proposed_name,address:place.proposed_address,phone:place.phone || '',
          website:place.website || '', ...decodeNotes(place.notes)};
      } else {
        const item = businesses.find(b => b.id === id);
        if (!item) throw Error();
        initial = {name:item.name,address:item.address,phone:item.phone === '—' ? '' : item.phone,
          website:item.website || '',description:'',forte:'',hours:{...item.workingHours}};
      }
      if (!alive) return;
      setForm(initial);
      setOriginal({id,userId:user.id,form:initial});
    }
    load().catch(() => {if(alive)setError('Podaci objekta nisu dostupni. Vratite se na popis i pokušajte ponovno.');})
      .finally(() => {if(alive)setLoading(false);});
    return () => {alive=false;};
  }, [id,navigate]);

  const handleSave = async () => {
    if (!original || original.id !== id || saving || saved) return;
    setError('');
    const issue=contactError(form);
    if (issue) {setError(issue);return;}
    const changes: string[] = [];
    const change=(title:string,value:string,old:string) => {
      if (old.trim() !== value.trim()) changes.push(title + ' → ' + (value.trim() || 'ukloniti'));
    };
    change('Naziv',form.name,original.form.name);
    change('Adresa',form.address,original.form.address);
    change('Poslovni telefon',form.phone,original.form.phone);
    change('Web',form.website,original.form.website);
    change('Opis',form.description,original.form.description);
    change('Prednost',form.forte,original.form.forte);
    for(const {key,label} of DAYS)change(label,form.hours[key],original.form.hours[key]);
    if (!changes.length) {setError('Nema izmjena za slanje.');return;}
    const message = ['Prijedlog izmjena objekta ' + id, ...changes].join('\n');
    if (message.length > 900) {setError('Skratite prijedlog ili pošaljite izmjene u više dijelova.');return;}
    setSaving(true);
    try {
      const { data:{user} } = await supabase.auth.getUser();
      if (user?.id !== original.userId || !await currentOwner(id,user.id)) throw Error();
      const received = await submitTip({id:crypto.randomUUID(),topic:'mjesto',name:original.form.name.slice(0,140),message,url:''});
      if (!received) {setError('Prijedlog je već zaprimljen ili je trenutačno previše dojava.');return;}
      setSaved(true);
    } catch {setError('Ne možemo potvrditi slanje izmjena. Provjerite prijavu i pokušajte ponovno.');}
    finally {setSaving(false);}
  };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Učitavanje...</p></div>;

  if (!original || original.id !== id) return <div className="city-workspace"><main>
    <p role="alert">{error}</p><button onClick={()=>navigate('/owner/dashboard')}>Moji objekti</button>
  </main></div>;

  return (
    <div className="city-workspace">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <button onClick={() => navigate('/owner/dashboard')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h1 className="font-bold text-sm">Uredi profil</h1>
            <p className="text-[10px] text-muted-foreground">{id}</p>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <fieldset disabled={saving} onChange={()=>setSaved(false)} className="workspace-body space-y-4 min-w-0">

        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          Uredništvo pregledava prijedlog prije objave. Unesite samo javne poslovne podatke, bez osobnih podataka.
        </div>

        {/* Basic info */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-foreground">Osnovni podaci</h3>
          {([
            { key: 'name', label: 'Naziv objekta', placeholder: 'Naziv...' },
            { key: 'address', label: 'Adresa', placeholder: 'Ulica i broj...' },
            { key: 'phone', label: 'Telefon', placeholder: '+385...' },
            { key: 'website', label: 'Web / Instagram', placeholder: 'https://...' },
          ] as const).map(f => (
            <div key={f.key}>
              <label className="text-xs text-muted-foreground mb-1 block">{f.label}</label>
              <input type="text" aria-label={f.label} value={form[f.key]}
                onChange={e => setForm(prev => ({...prev, [f.key]: e.target.value}))}
                placeholder={f.placeholder}
                className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          ))}
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Kratki opis</label>
            <textarea aria-label="Kratki opis" value={form.description}
              onChange={e => setForm(f => ({...f, description: e.target.value}))}
              rows={2} placeholder="Opis objekta..."
              className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary resize-none" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Po čemu ste posebni?</label>
            <input type="text" aria-label="Po čemu ste posebni" value={form.forte}
              onChange={e => setForm(f => ({...f, forte: e.target.value}))}
              placeholder="Vaša prednost..."
              className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
          </div>
        </div>

        {/* Hours */}
        <div className="space-y-2">
          <h3 className="font-semibold text-sm text-foreground">Radno vrijeme</h3>
          {DAYS.map(({key:day,label}) => (
            <div key={day} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-24 shrink-0">{label}</span>
              <input type="text"
                aria-label={label} value={form.hours[day]}
                onChange={e => setForm(f => ({...f, hours: {...f.hours, [day]: e.target.value}}))}
                placeholder="08:00-16:00 ili —"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-secondary border border-border text-foreground text-xs focus:outline-none focus:border-primary" />
            </div>
          ))}
        </div>

        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

        {saved && (
          <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm text-center">
            ✓ Promjene poslane na pregled!
          </div>
        )}

        <button onClick={handleSave} disabled={saving || saved}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2">
          <Save className="h-4 w-4" />
          {saving ? 'Spremanje...' : 'Pošalji promjene na pregled'}
        </button>

      </fieldset>
    </div>
  );
}
