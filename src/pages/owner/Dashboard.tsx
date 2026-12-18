import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import type { Ownership } from './service';
import { businesses } from '@/data/mockData';
import { LanguageSelector } from '@/components/LanguageSelector';
import { LogOut, Plus, Search, Star, Building2, ChevronRight, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Footer } from '@/components/Footer';

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const {state} = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('');
  const [ownedBusinesses, setOwnedBusinesses] = useState<Ownership[]>([]);
  const [requests, setRequests] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,setError] = useState('');
  useEffect(() => {
    let alive = true;
    async function read() {
      const {data:{user}} = await supabase.auth.getUser();
      if (!alive) return;
      if (!user) {navigate('/owner/login',{replace:true});return;}
      setUser(user);
      const [profile, owned, pending] = await Promise.all([
        supabase.from('owner_profiles').select('full_name').eq('user_id',user.id).maybeSingle(),
        supabase.from('business_ownership').select('id,business_id,verified,verification_level').eq('owner_user_id',user.id),
        supabase.from('ownership_claim_requests').select('business_id').eq('requester_user_id',user.id)
          .eq('status','pending').gt('expires_at',new Date().toISOString()),
      ]);
      if (!alive) return;
      setFullName(profile.data?.full_name || (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : ''));
      if (owned.error || pending.error) setError('Nije moguće prikazati sve objekte i zahtjeve. Osvježite stranicu.');
      setOwnedBusinesses(owned.data || []);
      setRequests([...new Set((pending.data || []).map(p=>p.business_id))].filter(id=>!owned.data?.some(o=>o.business_id === id)));
    }
    read().catch(()=>{if(alive)setError('Podaci profila nisu dostupni. Pokušajte ponovno.');})
      .finally(()=>{if(alive)setLoading(false);});
    return () => {alive=false;};
  }, [navigate]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setError('Odjava nije uspjela. Pokušajte ponovno.');
    else navigate('/',{replace:true});
  };

  const getVerificationBadge = (level: number | null) => '⭐'.repeat(Math.max(1,Math.min(3,level || 1)));
  const label = (id:string) => businesses.find(b=>b.id === id)?.name || id;
  const verified = ownedBusinesses.filter(o=>o.verified);
  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-muted-foreground">Učitavanje...</div>
    </div>
  );

  return (
    <div className="city-workspace owner-overview">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <div>
            <h1 className="font-bold text-foreground">Moji objekti</h1>
            <p className="text-[10px] text-muted-foreground">Upravljanje profilom</p>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <button aria-label="Odjava" onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="workspace-body space-y-6">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {state?.submitted && <p role="status">Prijedlog novog objekta poslan je na pregled.</p>}
        {requests.length > 0 && <div>
          <h2 className="font-semibold">Zahtjevi na pregledu</h2>
          {requests.map(id=><p key={id} className="text-sm">{label(id)}</p>)}
        </div>}
        {/* Welcome */}
        <div className="p-4 rounded-2xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xl">👤</span>
            </div>
            <div>
              <p className="font-bold text-foreground">{fullName || user?.email}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              {user?.email_confirmed_at && (
                <span className="text-[10px] text-green-400">✓ Email potvrđen</span>
              )}
            </div>
          </div>
        </div>

        {/* My businesses */}
        <div>
          <h2 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Moji objekti ({ownedBusinesses.length})
          </h2>

          {error && !ownedBusinesses.length ? null : ownedBusinesses.length === 0 ? (
            <div className="p-6 rounded-2xl bg-card border border-border text-center">
              <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">Još nemate dodanih objekata</p>
              <p className="text-xs text-muted-foreground mb-4">Pronađite vaš objekt u bazi ili dodajte novi</p>
              <div className="flex gap-2">
                <button onClick={() => navigate('/owner/claim')}
                  className="flex-1 py-3 rounded-xl bg-secondary border border-border text-sm font-medium text-foreground flex items-center justify-center gap-2 hover:bg-secondary/80">
                  <Search className="h-4 w-4" />
                  Preuzmi postojeći
                </button>
                <button onClick={() => navigate('/owner/create')}
                  className="flex-1 py-3 rounded-xl bg-primary text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-primary/90">
                  <Plus className="h-4 w-4" />
                  Dodaj novi
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {ownedBusinesses.map(biz => (
                <button key={biz.id} disabled={!biz.verified} onClick={() => navigate('/owner/edit/' + encodeURIComponent(biz.business_id))}
                  className="w-full text-left p-4 rounded-2xl bg-card border border-border flex items-center gap-3 cursor-pointer hover:border-primary/50 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm truncate">{label(biz.business_id)}</p>
                    <p className="text-xs text-muted-foreground">{biz.verified ? getVerificationBadge(biz.verification_level) : 'Čeka potvrdu'}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              ))}
              <button onClick={() => navigate('/owner/claim')}
                className="w-full py-3 rounded-xl border border-dashed border-border text-sm text-muted-foreground flex items-center justify-center gap-2 hover:border-primary/50 hover:text-primary transition-colors">
                <Plus className="h-4 w-4" />
                Dodaj još jedan objekt
              </button>
            </div>
          )}
        </div>

        {/* Verification status */}
        <div className="p-4 rounded-2xl bg-card border border-border">
          <h3 className="font-semibold text-foreground text-sm mb-3 flex items-center gap-2">
            <Star className="h-4 w-4 text-yellow-400" />
            Status verifikacije
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">⭐ Email potvrđen</span>
              <span className={`text-xs ${user?.email_confirmed_at ? 'text-green-400' : 'text-muted-foreground'}`}>
                {user?.email_confirmed_at ? '✓ Dovršeno' : '⏳ Na čekanju'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Potvrđeni objekti · {verified.length}</p>
          </div>
          {verified.some(o => (o.verification_level || 0) >= 2) &&
            <button onClick={() => navigate('/owner/offers')} className="w-full mt-3 py-2.5 rounded-xl bg-primary/10 text-primary text-xs font-medium">
              Moje ponude
            </button>}
          <button onClick={() => navigate('/owner/verify')}
            className="w-full mt-3 py-2.5 rounded-xl bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors">
            Zatraži provjeru profila →
          </button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
