import { Link } from 'react-router-dom';
import { Compass, ArrowRight } from 'lucide-react';
import { Footer } from '@/components/Footer';

export default function NotFound() {
  return (
    <div className="city-page">
      <main className="city-empty">
        <Compass size={48} aria-hidden />
        <p>404</p>
        <h1 className="city-display">Ovdje nema stranice<span className="city-period">.</span></h1>
        <Link to="/" className="iq-btn iq-yellow">Pogledaj otkrića <ArrowRight size={18}/></Link>
        <Link to="/grad" className="font-bold text-sm">Gradski vodič</Link>
      </main>
      <Footer />
    </div>
  );
}
