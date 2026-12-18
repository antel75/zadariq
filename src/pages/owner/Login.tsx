import { useState } from 'react';
import { afterLogin } from './forms';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft, Mail, Lock, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';


export default function OwnerLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const destination = afterLogin(params.get('claim'));
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || loading) return;
    setNotice('');
    setLoading(true);
    setError('');
    try {
      const { data,error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      });
      if (error) throw error;
      if (!data.session) throw new Error('session');
      navigate(destination,{replace:true});
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Greška pri prijavi';
      setError(reason === 'Invalid login credentials' ? 'Pogrešna adresa e-pošte ili lozinka.'
        : reason === 'Email not confirmed' ? 'Prvo potvrdite adresu e-pošte.' : 'Prijava nije uspjela. Pokušajte ponovno.');
    }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (busy || loading) return;
    setError('');
    setNotice('');
    const email = form.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Upišite valjanu adresu e-pošte.'); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/owner/reset-password',
      });
      if (error) throw error;
      setNotice('Ako postoji račun za tu adresu, provjerite dolaznu poštu i neželjenu poštu.');
    } catch { setError('Slanje poveznice nije potvrđeno. Pokušajte ponovno.'); }
    finally { setBusy(false); }
  };

  const oauth = async (provider: 'google'|'apple') => {
    if (busy || loading) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider, options: { redirectTo: window.location.origin + destination },
      });
      if (error) throw error;
    } catch { setError('Vanjska prijava nije uspjela. Pokušajte e-poštom.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="city-workspace owner-login">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <button onClick={() => navigate('/for-business')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-bold">Prijava</h1>
          <LanguageSelector />
        </div>
      </header>

      <div className="workspace-body">
        <div className="text-center mb-8">
          <Building2 className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground">Dobro došli natrag</h2>
          <p className="text-sm text-muted-foreground mt-1">Upravljajte svojim objektom na ZadarIQ-u.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="owner-email" className="text-xs text-muted-foreground mb-1 block">Email adresa</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="owner-email" autoComplete="email" type="email" required value={form.email}
                onChange={e => setForm(f => ({...f, email: e.target.value}))}
                placeholder="email@primjer.hr"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          <div>
            <label htmlFor="owner-password" className="text-xs text-muted-foreground mb-1 block">Lozinka</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="owner-password" autoComplete="current-password" type="password" required value={form.password}
                onChange={e => setForm(f => ({...f, password: e.target.value}))}
                placeholder="Vaša lozinka"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          <div className="text-right">
            <button type="button" disabled={busy || loading} onClick={handleForgotPassword}
              className="text-xs text-primary hover:underline">
              Zaboravili ste lozinku?
            </button>
          </div>

          {notice && <p role="status" className="text-sm">{notice}</p>}
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={busy || loading}
            className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors disabled:opacity-50">
            {loading ? 'Prijava...' : 'Prijavi se →'}
          </button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">ili</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <div className="space-y-3">
          <button
            disabled={busy || loading} onClick={() => oauth('google')}
            className="w-full py-3 rounded-xl border border-border bg-card text-foreground font-medium text-sm flex items-center justify-center gap-3 hover:bg-secondary transition-colors"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Prijavi se s Google
          </button>

          <button
            disabled={busy || loading} onClick={() => oauth('apple')}
            className="w-full py-3 rounded-xl border border-border bg-card text-foreground font-medium text-sm flex items-center justify-center gap-3 hover:bg-secondary transition-colors"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
            Prijavi se s Apple
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Nemate račun?{' '}
          <button onClick={() => navigate('/join')} className="text-primary underline">
            Registrirajte se
          </button>
        </p>
      </div>
    </div>
  );
}
