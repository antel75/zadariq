import { CircleCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function EmailConfirmed() {
  const navigate = useNavigate();

  return (
    <div className="city-auth">
      <div className="max-w-sm w-full text-center">
        <CircleCheck size={52} className="mx-auto mb-6 text-status-open" />
        <h1 className="text-xl font-bold text-foreground mb-3">Email potvrđen!</h1>
        <p className="text-muted-foreground mb-8">
          Hvala što ste se pridružili ZadarIQ zajednici.
        </p>
        <button
          onClick={() => navigate('/owner/login')}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-bold text-lg hover:bg-primary/90 transition-colors"
        >
          Prijavi se i postavi profil →
        </button>
      </div>
    </div>
  );
}
