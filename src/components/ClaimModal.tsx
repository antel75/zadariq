import { useState } from 'react';
import { submitTip } from '@/components/community/tips';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UserCheck, ShieldCheck, Loader2, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ClaimModalProps {
  businessId: string;
  businessName: string;
  businessAddress?: string;
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

export function ClaimModal(props: ClaimModalProps) {
  const { user, loading } = useAuth();
  if (!props.open || loading) return null;
  return <ClaimForm key={props.businessId + ':' + user?.id} {...props} />;
}

function ClaimForm({ businessId, businessName, businessAddress, open, onClose, onSubmitted }: ClaimModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [sent, setSent] = useState(false);
  const [tosAccepted, setTosAccepted] = useState(false);
  const [error, setError] = useState('');

  const [notice, setNotice] = useState('');
  const handleClaim = async () => {
    if (loading || !user?.email || !confirmed || !tosAccepted) return;
    setLoading(true);
    setError('');
    try {
      const current = await supabase.auth.getUser();
      if (current.error || current.data.user?.id !== user.id) throw Error();
      const {data:existing,error:readError} = await supabase.from('ownership_claim_requests')
        .select('id').eq('business_id',businessId).eq('requester_user_id',user.id)
        .eq('status','pending').gt('expires_at',new Date().toISOString()).limit(1);
      if (readError) throw readError;
      let ticket = existing?.[0]?.id;
      if (!ticket) {
        const {data,error} = await supabase.from('ownership_claim_requests').insert({
          business_id: businessId, email: user.email, status:'pending', requester_user_id:user.id,
          code_hash: crypto.randomUUID(), expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        }).select('id').single();
        if (error || !data?.id) throw error || Error();
        ticket = data.id;
      }
      // Ownership is granted only after review. The editor sees a reference, never the email or code.
      const notified = await submitTip({
        id: ticket, topic:'mjesto', name:('Zahtjev za preuzimanje · ' + businessName).slice(0,140),
        message:['Objekt ' + businessId,'Zahtjev ' + ticket, businessAddress].filter(Boolean).join(' · ').slice(0,900),
        url:'',
      }).catch(() => false);
      setNotice(!notified ? 'Nemamo potvrdu uredničke obavijesti. Zahtjev je spremljen.'
        : existing?.length ? 'Zahtjev je već na pregledu.' : 'Uredništvo će provjeriti zahtjev.');
      setSent(true);
      onSubmitted?.();
    } catch {
      setError('Ne možemo potvrditi spremanje zahtjeva. Provjerite prijavu i pokušajte ponovno.');
    } finally { setLoading(false); }
  };

  const handleClose = () => {
    if (!loading) onClose();
  };

  // Not logged in
  if (!user) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-accent" />
              Preuzimanje profila
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Za preuzimanje profila objekta potrebno je kreirati ZadarIQ račun.
            </p>
            <button onClick={() => { handleClose(); navigate('/join'); }}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90">
              Kreiraj račun →
            </button>
            <button onClick={() => { handleClose(); navigate('/owner/login?claim=' + encodeURIComponent(businessId)); }}
              className="w-full py-3 rounded-xl bg-secondary border border-border text-foreground font-medium text-sm hover:bg-secondary/80">
              Već imam račun — prijavi se
            </button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Success
  if (sent) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <div className="py-8 text-center flex flex-col items-center gap-3">
            <ShieldCheck className="h-12 w-12 text-green-400" />
            <DialogTitle>Zahtjev za preuzimanje</DialogTitle>
            <p className="text-sm text-muted-foreground text-center">
              {notice}
            </p>
            <button onClick={handleClose}
              className="mt-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90">
              Zatvori
            </button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Confirmation step
  if (!confirmed) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-accent" />
              Potvrda preuzimanja
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">Provjerite da ste odabrali svoj objekt.</p>
            <div className="p-4 rounded-xl bg-secondary border border-border">
              <p className="font-bold text-foreground">{businessName}</p>
              {businessAddress && <p className="text-xs text-muted-foreground mt-1">{businessAddress}</p>}
            </div>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200 mb-1">⚠️ Važno!</p>
              <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Zahtjev može poslati vlasnik objekta ili njegov ovlašteni predstavnik.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={handleClose}
                className="flex-1 py-3 rounded-xl bg-secondary border border-border text-foreground font-medium text-sm hover:bg-secondary/80">
                ✗ Nije točno
              </button>
              <button onClick={() => setConfirmed(true)}
                className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90">
                ✓ Da, to sam ja
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Main claim form
  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-accent" />
            Preuzimanje profila
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="p-3 rounded-xl bg-secondary border border-border">
            <p className="text-sm font-medium text-foreground">{businessName}</p>
            {businessAddress && <p className="text-xs text-muted-foreground mt-0.5">{businessAddress}</p>}
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              Zahtjev ide na pregled. Pristup profilu dobit ćete nakon odobrenja.
            </p>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={tosAccepted}
              onChange={e => setTosAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-primary shrink-0" />
            <span className="text-xs text-muted-foreground leading-relaxed">
              Potvrđujem da sam ovlašteni predstavnik ovog objekta i prihvaćam{' '}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary underline">uvjete korištenja</a>. ZadarIQ zadržava pravo ukinuti pristup u slučaju kršenja uvjeta.
            </span>
          </label>

          {!user.email && <p role="alert">Za preuzimanje je potrebna prijava s adresom e-pošte.</p>}
          {error && (
            <p role="alert" className="text-xs text-destructive">{error}</p>
          )}

          <button onClick={handleClaim} disabled={loading || !tosAccepted || !user.email}
            className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Slanje zahtjeva...' : 'Pošalji zahtjev za preuzimanje'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
