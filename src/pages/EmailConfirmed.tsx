import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CircleCheck, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function EmailConfirmed() {
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState<boolean | undefined>();
  useEffect(()=>{
    let active=true;
    const url=new URL(location.href);
    const failed=url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error');
    supabase.auth.getUser().then(({data,error})=>{
      if(active)setConfirmed(!failed && !error && !!data.user?.email_confirmed_at);
    }).catch(()=>{if(active)setConfirmed(false);});
    return ()=>{active=false;};
  },[]);
  const Icon=confirmed?CircleCheck:Mail;

  return (
    <div className="city-auth">
      <div className="max-w-sm w-full text-center">
        <Icon size={52} className="mx-auto mb-6" />
        <h1 className="text-xl font-bold text-foreground mb-3">{confirmed === undefined?'Provjera adrese…':confirmed?'E-pošta je potvrđena':'Provjerite svoju prijavu'}</h1>
        <p className="text-muted-foreground mb-8">
          {confirmed === false ? 'Ova poveznica ne potvrđuje aktivnu sesiju. Prijavite se ili otvorite najnoviju poruku za potvrdu.' : confirmed?'Možete urediti svoj profil.':''}
        </p>
        <button
          onClick={() => navigate(confirmed?'/owner/dashboard':'/owner/login')}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-lg hover:bg-primary/90 transition-colors"
        >
          {confirmed?'Otvori moj profil':'Prijavi se'} →
        </button>
      </div>
    </div>
  );
}
