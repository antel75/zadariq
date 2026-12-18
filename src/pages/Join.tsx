import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { ArrowRight, BadgeCheck, Store, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ArrowLeft, Building2, Mail, Lock, User, Phone, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Step = 'landing' | 'register' | 'otp' | 'success';

export default function Join() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [step, setStep] = useState<Step>('landing');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tosAccepted, setTosAccepted] = useState(false);
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tosAccepted) { setError('Morate prihvatiti uvjete korištenja'); return; }
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { 
            full_name: form.full_name, 
            phone: form.phone,
            tos_accepted_at: new Date().toISOString(),
          },
          emailRedirectTo: 'https://zadariq.city/email-confirmed'
        }
      });
      if (error) throw error;

      await supabase.functions.invoke('send-email', {
        body: {
          to: form.email,
          subject: 'ZadarIQ — Potvrdite vašu email adresu',
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#0f0f1a;color:#ffffff">
              <div style="text-align:center;margin-bottom:32px">
                <h1 style="color:#ffffff;font-size:24px;margin:0">ZadarIQ</h1>
                <p style="color:#888;font-size:14px;margin:4px 0">Pametni gradski asistent</p>
              </div>
              <div style="background:#1a1a2e;border-radius:16px;padding:32px;margin-bottom:24px">
                <h2 style="color:#ffffff;font-size:20px;margin:0 0 16px">Dobrodošli, ${form.full_name}! 👋</h2>
                <p style="color:#aaa;line-height:1.6">Hvala što ste se pridružili ZadarIQ zajednici. Da biste aktivirali profil, molimo potvrdite vašu email adresu klikom na link u emailu koji ste primili od nas.</p>
              </div>
              <div style="background:#1a2a1a;border-radius:12px;padding:20px;margin-bottom:24px;border:1px solid #2a4a2a">
                <p style="color:#4ade80;font-size:13px;margin:0">✓ Registracija uspješna</p>
                <p style="color:#4ade80;font-size:13px;margin:4px 0">✓ Uvjeti korištenja prihvaćeni</p>
                <p style="color:#888;font-size:13px;margin:4px 0">⏳ Email potvrda — na čekanju</p>
              </div>
              <p style="color:#555;font-size:12px;text-align:center">ZadarIQ · zadariq.city · noreply@zadariq.city</p>
            </div>
          `
        }
      });

      // Save to owner_profiles
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('owner_profiles').upsert({
          user_id: user.id,
          email: form.email,
          full_name: form.full_name,
          phone: form.phone,
        });
      }

      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri registraciji');
    }
    setLoading(false);
  };

  if (step === 'landing') return (
    <div className="city-page medium">
      <CityHeading title="Vaš objekt na ZadarIQ-u" back="/for-business" section="Za tvrtke" actions={<LanguageSelector />} />
      <main className="city-content">
        <div className="city-join">
          <div>
            <h2>Već imate račun?</h2>
            <p>Prijavite se kako biste uredili postojeći profil ili dodali još jedan objekt.</p>
            <button onClick={() => navigate('/owner/login')} className="iq-btn">Prijavite se <ArrowRight size={17} /></button>
          </div>
          <div>
            <h2>Prvi put ste ovdje?</h2>
            <p>Otvorite račun i zatražite pristup postojećem objektu ili predložite novi.</p>
            <button onClick={() => setStep('register')} className="iq-btn iq-yellow">Dodaj svoj objekt <ArrowRight size={17} /></button>
          </div>
        </div>
        <h2 className="mt-10 mb-5">Kako se provjerava profil?</h2>
        <div className="city-grid city-levels">
          {([
            [Store, 'Registrirani', 'Unijeli ste podatke za profil i potvrdili adresu e-pošte.'],
            [BadgeCheck, 'Verificirani', 'OIB tvrtke ili obrta provjeren je u javnom registru.'],
            [ShieldCheck, 'Pouzdani partner', 'Uredništvo je pregledalo dokumente o vlasništvu.'],
          ] as const).map(([Icon, title, description]) => (
            <section key={title} className="bg-card border">
              <span className="city-icon"><Icon size={22} /></span>
              <h3>{title}</h3>
              <p className="text-sm text-muted-foreground mt-3">{description}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );

  // REGISTER
  if (step === 'register') return (
    <div className="city-workspace">
      <header className="workspace-header">
        <div className="workspace-toolbar">
          <button onClick={() => setStep('landing')} aria-label="Natrag" className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h1 className="font-bold text-sm">Kreirajte račun</h1>
            <p className="text-[10px] text-muted-foreground">Korak 1 od 2</p>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <div className="workspace-body">
        <div className="text-center mb-6">
          <Building2 className="h-10 w-10 text-primary mx-auto mb-3" />
          <h2 className="text-xl font-bold text-foreground">Vaši podaci</h2>
          <p className="text-xs text-muted-foreground mt-1">Ovi podaci su privatni i vidljivi samo vama i adminu</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="join-name" className="text-xs text-muted-foreground mb-1 block">Ime i prezime *</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="join-name" type="text" required value={form.full_name}
                onChange={e => setForm(f => ({...f, full_name: e.target.value}))}
                placeholder="Ime Prezime"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          <div>
            <label htmlFor="join-email" className="text-xs text-muted-foreground mb-1 block">Email adresa *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="join-email" type="email" required value={form.email}
                onChange={e => setForm(f => ({...f, email: e.target.value}))}
                placeholder="email@primjer.hr"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          <div>
            <label htmlFor="join-phone" className="text-xs text-muted-foreground mb-1 block">Telefon</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="join-phone" type="tel" value={form.phone}
                onChange={e => setForm(f => ({...f, phone: e.target.value}))}
                placeholder="+385 9X XXX XXXX"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          <div>
            <label htmlFor="join-password" className="text-xs text-muted-foreground mb-1 block">Lozinka * (min. 8 znakova)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input id="join-password" type="password" required minLength={8} value={form.password}
                onChange={e => setForm(f => ({...f, password: e.target.value}))}
                placeholder="Minimum 8 znakova"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground text-sm focus:outline-none focus:border-primary" />
            </div>
          </div>

          {/* ToS Checkbox */}
          <div className="p-4 rounded-xl bg-secondary border border-border">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={tosAccepted}
                onChange={e => setTosAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-primary shrink-0" />
              <span className="text-xs text-muted-foreground leading-relaxed">
                Prihvaćam{' '}
                <button type="button" onClick={() => navigate('/terms')} className="text-primary underline">uvjete korištenja</button>
                {' '}i{' '}
                <button type="button" onClick={() => navigate('/privacy')} className="text-primary underline">politiku privatnosti</button>
                . Potvrđujem da sam ovlašteni predstavnik navedenog objekta i da su uneseni podaci točni.
                <span className="block mt-1 text-[10px] text-muted-foreground/60">
                  Lažno predstavljanje je kazneno djelo. ZadarIQ bilježi IP adrese i surađuje s nadležnim tijelima.
                </span>
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || !tosAccepted}
            className="w-full py-4 rounded-2xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors disabled:opacity-40">
            {loading ? 'Kreiranje računa...' : 'Kreiraj račun →'}
          </button>
        </form>
      </div>
    </div>
  );

  // SUCCESS
  return (
    <div className="city-auth">
      <div className="max-w-sm w-full text-center">
        <div className="text-6xl mb-6">📧</div>
        <h2 className="text-xl font-bold text-foreground mb-3">Provjerite email!</h2>
        <p className="text-muted-foreground mb-2">Poslali smo potvrdu na:</p>
        <p className="font-semibold text-primary mb-6">{form.email}</p>
        <div className="p-4 rounded-2xl bg-card border border-border mb-6 text-left space-y-2">
          <p className="text-xs text-muted-foreground">✓ Kliknite link u emailu da potvrdite račun</p>
          <p className="text-xs text-muted-foreground">✓ Nakon potvrde prijavite se</p>
          <p className="text-xs text-muted-foreground">✓ Dodajte profil svog objekta</p>
        </div>
        <button onClick={() => navigate('/')}
          className="w-full py-4 rounded-2xl bg-primary text-white font-bold hover:bg-primary/90 transition-colors">
          Natrag na početnu →
        </button>
      </div>
    </div>
  );
}
