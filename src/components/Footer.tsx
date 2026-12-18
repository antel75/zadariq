import { Link, useLocation } from 'react-router-dom';
import { Wordmark } from '@/components/discover/Masthead';
import { radarLinks, isDiscovery } from '@/lib/discover/guide';

export function Footer() {
  const { pathname } = useLocation();
  const photoPage = /^\/(pozadine|autori)(?:\/|$)/.test(pathname);
  return (
    <footer className="iq-footer">
      <div className="iq-wrap">
        <Wordmark />
        <div className="iq-footer-links">
          <Link to="/grad">Gradski vodič</Link>
          <Link to={radarLinks().path}>Radar</Link>
          <Link to="/for-business">Za tvrtke</Link>
          <Link to="/data-sources">Izvori podataka</Link>
          <Link to="/pravne-informacije">Pravne informacije</Link>
          <Link to="/privacy">Privatnost</Link>
        </div>
        <p>
          {photoPage
            ? 'Fotografije iz galerije namijenjene su osobnoj upotrebi. Zadrži potpis autora na svakoj pozadini.'
            : isDiscovery(pathname)
            ? 'Izvori su uz svako otkriće. Cijene, dostupnost i radno vrijeme mogu se promijeniti. Ilustracije uz priče izradili smo uz pomoć AI-ja.'
            : 'ZadarIQ je nezavisni gradski vodič. Podaci iz javnih izvora i zajednice mogu se promijeniti. Provjeri ih prije polaska. Panorama Zadra je AI ilustracija.'}
        </p>
      </div>
    </footer>
  );
}
