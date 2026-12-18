import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft, Search, Building2, CheckCircle } from 'lucide-react';
import { ClaimModal } from '@/components/ClaimModal';
import { businesses } from '@/data/mockData';
import type { Business } from '@/data/types';
import { normalized, publicDirectory } from '@/lib/locations/navigation';
import { loadAllPlaces } from '@/lib/radar/places';

export default function OwnerClaim() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [places,setPlaces] = useState<Business[]>([]);
  const [loading,setLoading] = useState(true);
  const [partial,setPartial] = useState(false);
  const [selected,setSelected] = useState<Business | null>(null);
  const [claimed,setClaimed] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    loadAllPlaces().catch(() => {
      if (alive) setPartial(true);
      return publicDirectory(businesses);
    }).then(data => {
      if (!alive) return;
      setPlaces(data);
      setLoading(false);
      const item = data.find(b => b.id === params.get('id'));
      if (item) { setSelected(item); setQuery(item.name); setSearched(item.name); }
    });
    return () => { alive = false; };
  },[params]);

  const search = () => setSearched(query.trim());
  const term = normalized(searched);
  const results = term.length >= 2 ? places.filter(b => normalized(b.name + ' ' + b.address).includes(term)).slice(0,15) : [];
  return (
    <div className="city-workspace">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <button onClick={() => navigate('/owner/dashboard')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h1 className="font-bold text-sm">Preuzmi profil objekta</h1>
            <p className="text-[10px] text-muted-foreground">Pronađi svoj objekt u bazi</p>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <div className="workspace-body">
        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 mb-6">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Pretražite bazu ZadarIQ objekata. Ako pronađete svoj objekt, možete zatražiti preuzimanje profila. 
            Uredništvo pregledava zahtjev prije odluke.
          </p>
        </div>

        {partial && <p role="status" className="text-sm mb-3">Dio imenika trenutačno nije dostupan.</p>}
        {selected && <ClaimModal open businessId={selected.id} businessName={selected.name} businessAddress={selected.address}
          onSubmitted={() => setClaimed(c => [...c,selected.id])}
          onClose={() => {setSelected(null); if (params.has('id')) setParams({}, {replace:true});}} />}
        {/* Search */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              aria-label="Naziv objekta ili adresa" onChange={e => {setQuery(e.target.value); setSearched('');}}
              onKeyDown={e => e.key === 'Enter' && search()}
              placeholder="Naziv objekta..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <button onClick={search} disabled={loading || query.trim().length < 2}
            className="px-4 py-3 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
            {loading ? '...' : 'Traži'}
          </button>
        </div>

        {/* Results */}
        <div className="space-y-2">
          {results.map(biz => (
            <div key={biz.id} className="p-4 rounded-2xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm truncate">{biz.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{biz.address}</p>
                  <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground">{biz.category}</span>
                </div>
                {claimed.includes(biz.id) ? (
                  <div className="shrink-0 flex items-center gap-1 text-green-400 text-xs">
                    <CheckCircle className="h-4 w-4" />
                    Zatraženo
                  </div>
                ) : (
                  <button
                    onClick={() => setSelected(biz)}
                    className="shrink-0 px-3 py-2 rounded-xl bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
                  >
                    Preuzmi
                  </button>
                )}
              </div>
            </div>
          ))}

          {results.length === 0 && term.length >= 2 && !loading && !partial && (
            <div className="text-center py-8">
              <p className="text-muted-foreground text-sm mb-2">Objekt nije pronađen u bazi</p>
              <button onClick={() => navigate('/owner/create')}
                className="text-primary text-sm underline">
                Dodajte novi objekt →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
