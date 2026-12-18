import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft, Plus, Trash2, Calendar, Tag } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

import { zagrebDate } from '@/lib/radar/calendar';
import { currentOwner, type Offer } from './service';
import { offerDates } from './forms';
import { businesses as directory } from '@/data/mockData';

const empty = () => ({business_id:'',title:'',description:'',valid_from:zagrebDate(),valid_to:''});
const label = (id:string) => directory.find(b=>b.id === id)?.name || id;
export default function OwnerOffers() {
  const navigate = useNavigate();
  const [offers,setOffers] = useState<Offer[]>([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [showForm,setShowForm] = useState(false);
  const [ownerId,setOwnerId] = useState('');
  const [businesses,setBusinesses] = useState<string[]>([]);
  const [form,setForm] = useState(empty);

  useEffect(() => {
    let alive = true;
    async function read() {
      const {data:{user}} = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) {navigate('/owner/login',{replace:true});return;}
      const [owned,existing] = await Promise.all([
        supabase.from('business_ownership').select('business_id').eq('owner_user_id',user.id)
          .eq('verified',true).gte('verification_level',2),
        supabase.from('business_offers').select('*').eq('owner_user_id',user.id)
          .order('created_at',{ascending:false}),
      ]);
      if (owned.error || existing.error) throw Error();
      if (!alive) return;
      setOwnerId(user.id);
      setBusinesses(owned.data.map(b=>b.business_id));
      setOffers(existing.data);
    }
    read().catch(()=>{if(alive)setError('Ponude trenutačno nisu dostupne. Pokušajte ponovno.');})
      .finally(()=>{if(alive)setLoading(false);});
    return ()=>{alive=false;};
  },[navigate]);

  async function allowed(id:string) {
    if (!businesses.includes(id)) return false;
    const {data:{user}} = await supabase.auth.getUser();
    if (!user || ownerId !== user.id) return false;
    const place = await currentOwner(id,user.id);
    return (place?.verification_level || 0) >= 2;
  }
  async function handleSave() {
    if (saving || loading) return;
    if (!form.title.trim() || !form.business_id) {setError('Unesite naziv i odaberite objekt.');return;}
    if (!offerDates(form.valid_from,form.valid_to)) {setError('Provjerite početak i završetak ponude.');return;}
    setSaving(true);
    setError('');
    try {
      if (!await allowed(form.business_id)) throw Error();
      const {data,error} = await supabase.from('business_offers').insert({
        ...form, title:form.title.trim(), description:form.description.trim() || null, owner_user_id:ownerId, active:true,
      }).select('*').single();
      if (error || !data?.id) throw Error();
      setOffers(prev=>[data,...prev]);
      setShowForm(false);
      setForm(empty());
    } catch {setError('Ne možemo potvrditi spremanje. Provjerite status objekta i pokušajte ponovno.');}
    finally {setSaving(false);}
  }
  async function change(offer:Offer, remove=false) {
    if (saving || !ownerId || offer.owner_user_id !== ownerId) return;
    if (remove && !window.confirm('Izbrisati ponudu „' + offer.title + '”?')) return;
    setSaving(true);
    setError('');
    try {
      if (!remove && !offer.active && !await allowed(offer.business_id)) throw Error();
      const table = supabase.from('business_offers');
      const action = remove ? table.delete() : table.update({active:!offer.active});
      const { data,error } = await action.eq('id',offer.id).eq('owner_user_id',ownerId).eq('active',offer.active)
        .select('id').single();
      if (error || data?.id !== offer.id) throw Error();
      setOffers(prev=> remove ? prev.filter(o=>o.id !== offer.id)
        : prev.map(o=>o.id === offer.id ? {...o,active:!offer.active} : o));
    } catch {setError('Promjena nije potvrđena. Osvježite ponude i provjerite status objekta.');}
    finally {setSaving(false);}
  }

  return (
    <div className="city-workspace">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <button onClick={() => navigate('/owner/dashboard')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h1 className="font-bold text-sm">Moje ponude</h1>
            <p className="text-[10px] text-muted-foreground">Tjedne i dnevne promocije</p>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <div className="workspace-body space-y-4">

        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground leading-relaxed">
          Objavljivanje ponuda dostupno je za potvrđene profile druge i treće razine.
        </div>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!loading && !error && !businesses.length && <button className="text-primary underline" onClick={()=>navigate('/owner/verify')}>Provjeri status profila</button>}
        <button disabled={saving || !businesses.length || showForm} onClick={() => setShowForm(true)}
          className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-medium flex items-center justify-center gap-2 hover:bg-primary/90">
          <Plus className="h-4 w-4" />
          Dodaj novu ponudu
        </button>

        {showForm && (
          <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground text-sm">Nova ponuda</h3>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Objekt *</label>
              <select aria-label="Objekt" value={form.business_id}
                onChange={e => setForm(f => ({...f, business_id: e.target.value}))}
                className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary">
                <option value="">Odaberite objekt...</option>
                {businesses.map(b => (
                  <option key={b} value={b}>{label(b)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Naziv ponude *</label>
              <input type="text" aria-label="Naziv ponude" maxLength={140} value={form.title}
                onChange={e => setForm(f => ({...f, title: e.target.value}))}
                placeholder="npr. Happy hour 17-19h — 20% popust"
                className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Opis (opcionalno)</label>
              <textarea aria-label="Opis ponude" maxLength={1200} value={form.description}
                onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Dodatne informacije o ponudi..."
                rows={2}
                className="w-full px-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Od *</label>
                <input type="date" aria-label="Ponuda od" value={form.valid_from}
                  onChange={e => setForm(f => ({...f, valid_from: e.target.value}))}
                  className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Do *</label>
                <input type="date" aria-label="Ponuda do" min={form.valid_from} value={form.valid_to}
                  onChange={e => setForm(f => ({...f, valid_to: e.target.value}))}
                  className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
              </div>
            </div>



            <div className="flex gap-3">
              <button disabled={saving} onClick={() => {setShowForm(false);setError('');}}
                className="flex-1 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm font-medium">
                Odustani
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                {saving ? 'Spremanje...' : 'Objavi ponudu'}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-center text-muted-foreground text-sm py-8">Učitavanje...</p>
        ) : error && !offers.length ? null : offers.length === 0 ? (
          <div className="text-center py-8">
            <Tag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Još nemate aktivnih ponuda</p>
          </div>
        ) : (
          <div className="space-y-3">
            {offers.map(offer => (
              <div key={offer.id} className={`p-4 rounded-2xl bg-card border transition-colors ${offer.active ? 'border-primary/30' : 'border-border opacity-60'}`}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm">{offer.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{label(offer.business_id)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button disabled={saving} aria-label={offer.active ? 'Isključi ponudu' : 'Aktiviraj ponudu'} onClick={() => change(offer)}
                      className={`text-[10px] px-2 py-1 rounded-full border font-medium ${offer.active ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-secondary text-muted-foreground border-border'}`}>
                      {offer.active ? 'Aktivno' : 'Neaktivno'}
                    </button>
                    <button disabled={saving} aria-label="Izbriši ponudu" onClick={() => change(offer,true)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {offer.description && <p className="text-xs text-muted-foreground mb-2">{offer.description}</p>}
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {offer.valid_from} → {offer.valid_to}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
