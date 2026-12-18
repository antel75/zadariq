import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Masthead } from './discover/Masthead';
import { Panels, type Panel } from './discover/Panels';
import { savedStories } from '@/lib/discover/guide';
import { useLanguage } from '@/contexts/LanguageContext';
import { LegalNoticeBar } from './LegalNoticeBar';
import './CityShell.css';

export function CityShell() {
  const { pathname, hash, search } = useLocation();
  const [panel, setPanel] = useState<Panel | null>(null);
  const { language } = useLanguage();
  useEffect(() => {
    setPanel(null);
  }, [pathname, hash, search]);
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  // A consent screen is deliberately self-contained, including its own wordmark.
  const consent = pathname === '/.lovable/oauth/consent';
  return (
    <div className="city-shell" lang={language}>
      {!consent && <Masthead count={savedStories().length} open={setPanel} />}
      <Outlet />
      {!consent && <LegalNoticeBar />}
      {panel && <Panels panel={panel} close={() => setPanel(null)} open={setPanel} />}
    </div>
  );
}

type HeadingProps = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  back?: string;
  section?: string;
};

export function CityHeading({ title, subtitle, actions, back = '/grad', section }: HeadingProps) {
  const { language } = useLanguage();
  const name = { hr: 'Gradski vodič', en: 'City guide', it: 'Guida della città', de: 'Stadtführer' };
  return (
    <header className="city-heading">
      <div className="city-heading-line">
        <Link to={back}><ArrowLeft size={17} />{section || name[language]}</Link>
        {actions}
      </div>
      <h1>{title}<span className="city-period" aria-hidden>.</span></h1>
      {subtitle && <div className="city-subtitle">{subtitle}</div>}
    </header>
  );
}
