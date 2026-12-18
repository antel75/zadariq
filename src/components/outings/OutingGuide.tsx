import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Compass, LoaderCircle, RotateCw, type LucideIcon } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageSelector } from '@/components/LanguageSelector';
import './Outings.css';

type Motif = 'city' | 'quest' | 'film' | 'event';

function Illustration({ motif }: { motif: Motif }) {
  return (
    <svg aria-hidden="true" focusable="false" className="outing-print" viewBox="0 0 310 150" fill="none"
      stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="185" cy="79" r="67" fill="#ffd039" stroke="none" />
      {motif === 'film' ? (
        <g transform="translate(85 15)">
          <path d="M-25 119h216M80 114h46q19 0 19-16" />
          <circle cx="82" cy="63" r="51" fill="#fbf8ee" />
          <circle cx="82" cy="63" r="5" />
          {[0, 72, 144, 216, 288].map(d =>
            <circle key={d} cx="82" cy="33" r="12" transform={`rotate(${d} 82 63)`} fill="currentColor" />)}
          <g transform="rotate(-12 135 100)">
            <path d="M100 58h86v15a10 10 0 0 0 0 20v15h-86V93a10 10 0 0 0 0-20Z" fill="#ffd039" />
            <path d="M158 60v46" strokeDasharray="3 5" />
            <path d="m134 71 3 8 9 1-7 6 2 9-7-5-8 5 2-9-7-6 10-1Z" fill="currentColor" />
          </g>
          <path d="M-5 50h20M5 40v20M164 14h18m-9-9v18" />
        </g>
      ) : motif === 'event' ? (
        <g transform="rotate(-9 160 80)">
          <path d="M85 35h128a9 9 0 0 1 9 9v74a9 9 0 0 1-9 9H85a9 9 0 0 1-9-9V44a9 9 0 0 1 9-9Z" fill="#fbf8ee" />
          <path d="M76 59h146M102 25v20m47-20v20m47-20v20" strokeWidth="5" />
          <path d="M107 74h13m19 0h13m19 0h13M107 90h13m19 0h13M107 106h13m19 0h13" strokeWidth="5" />
          <circle cx="204" cy="111" r="29" fill="#ffd039" />
          <path d="m191 112 9 9 18-21M45 71h14m-7-7v14M257 64h21m-10-10v20" strokeWidth="4" />
        </g>
      ) : (
        <>
          <path d="M24 120h272M72 131h38m14 0h90m9 0h20M51 31q9-2 14 6 2-7 12-10M87 18q6-1 10 4 2-5 9-6" />
          <path d="M64 120V97l21-13 22 13v23m-33-10v-6m21 6v-6" fill="#fbf8ee" />
          <path d="M103 120V57l-4-7h38l-4 7v63Z" fill="#fbf8ee" />
          <path d="m104 50 14-35 14 35m-14-35V6m-4 4h8m-19 49h30m-30 20h30m-30 18h30" />
          <path d="M112 70v-4m12 4v-4m-12 24v-4m12 4v-4m-6 25v-6" strokeWidth="4" />
          <path d="M148 95V63l36-14 36 14v32Z" fill="#fbf8ee" />
          <path d="M148 63q34 9 72 0m-61 14v4m15-3v4m17-4v4m16-5v4" />
          <path d="M137 120V94q47-14 94 0v26Z" fill="#fbf8ee" />
          <path d="M137 94q47 12 94 0m-84 10v12m15-9v11m43-11v11m15-14v12m-43 4v-8a7 7 0 0 1 14 0v8" />
          {motif === 'quest' ?
            <g transform="translate(236 22)">
              <path d="M18 54S-3 32-3 19a21 21 0 0 1 42 0c0 13-21 35-21 35Z" fill="#ffd039" />
              <circle cx="18" cy="19" r="7" fill="#fbf8ee" />
              <path d="M18 65q33 0 15 26" strokeDasharray="4 6" />
            </g>
            : <path d="M242 120V94l14-10 15 10v26m-18-14v-5m9 5v-5" fill="#fbf8ee" />}
        </>
      )}
    </svg>
  );
}

interface HeadingProps {
  motif: Motif;
  title: string;
  caption?: ReactNode;
  children?: ReactNode;
}

export function OutingHeading({ motif, title, caption, children }: HeadingProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/grad');
  }

  return (
    <>
      <div className="outing-tools">
        <button className="outing-link" onClick={goBack}>
          <ArrowLeft size={17} />{t('action.back')}
        </button>
        <LanguageSelector />
      </div>
      <header className="outing-heading">
        <div>
          <h1>{title}<span className="city-period" aria-hidden>.</span></h1>
          {caption && <p>{caption}</p>}
          {children}
        </div>
        <Illustration motif={motif} />
      </header>
    </>
  );
}

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  if (!/^https?:\/\//i.test(href)) return null;
  return <a className="outing-link" href={href} target="_blank" rel="noopener noreferrer">
    {children}<ArrowUpRight size={17} />
  </a>;
}

export function OutingStatus({ loading, retry, icon: Icon = Compass, title, children }: {
  loading?: boolean; retry?: () => void; icon?: LucideIcon; title: string; children?: ReactNode;
}) {
  const { language } = useLanguage();
  const statuses = {
    hr: ['Učitavanje…', 'Podatke nije moguće učitati.', 'Pokušaj ponovno'],
    en: ['Loading…', 'Unable to load data.', 'Retry'],
    de: ['Laden…', 'Daten konnten nicht geladen werden.', 'Erneut versuchen'],
    it: ['Caricamento…', 'Impossibile caricare i dati.', 'Riprova'],
  }[language];
  if (loading) return (
    <div role="status" className="outing-empty">
      <LoaderCircle size={26} className="animate-spin" />{statuses[0]}
    </div>
  );
  return (
    <section role="status" className="outing-card outing-empty">
      <Icon aria-hidden size={30} />
      <h2>{retry ? statuses[1] : title}</h2>
      {retry ?
        <button onClick={() => retry()} className="outing-cta"><RotateCw size={17} />{statuses[2]}</button>
        : children}
    </section>
  );
}

export function GuideLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="outing-cta" to={to}>{children}</Link>;
}
