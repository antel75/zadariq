import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUpRight, HeartPulse, Phone, Siren } from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { LanguageSelector } from '@/components/LanguageSelector';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { useLanguage } from '@/contexts/LanguageContext';
import { avdCitySource, avdLocations } from '@/data/avd';
import { emergencyContacts } from '@/data/mockData';
import './Emergency.css';

const copy = {
  hr: ['Jedinstveni broj za hitne službe', 'Ostali kontakti', 'Centrala bolnice', 'Policijska uprava zadarska'],
  en: ['European emergency number', 'Other contacts', 'Hospital switchboard', 'Zadar Police Department'],
  de: ['Europäischer Notruf', 'Weitere Kontakte', 'Krankenhauszentrale', 'Polizeidirektion Zadar'],
  it: ['Numero unico di emergenza', 'Altri contatti', 'Centralino ospedale', 'Polizia di Zara'],
};

const avdCopy = {
  hr: {
    title: 'Defibrilatori na Poluotoku (AVD)',
    note: 'Grad navodi ove orijentire. Točan položaj uređaja i trenutačna dostupnost nisu potvrđeni.',
    source: 'Grad Zadar · 1. 12. 2026.', share: 'Podijeli lokacije',
  },
  en: {
    title: 'Defibrillators on the Zadar peninsula (AED)',
    note: 'The city lists these landmarks. Exact device positions and current availability are unconfirmed.',
    source: 'City of Zadar · 1 Dec 2026', share: 'Share locations',
  },
  de: {
    title: 'Defibrillatoren auf der Halbinsel von Zadar (AED)',
    note: 'Die Stadt nennt diese Orientierungspunkte. Die genauen Standorte und die aktuelle Verfügbarkeit der Geräte sind nicht bestätigt.',
    source: 'Stadt Zadar · 1. Dezember 2026', share: 'Standorte teilen',
  },
  it: {
    title: 'Defibrillatori sulla penisola di Zara (DAE)',
    note: 'Il Comune indica questi punti di riferimento. La posizione esatta e la disponibilità attuale dei dispositivi non sono confermate.',
    source: 'Città di Zara · 1 dicembre 2026', share: 'Condividi le posizioni',
  },
};

function Defibrillators() {
  const { language, t } = useLanguage();
  const { hash } = useLocation();
  const section = useRef<HTMLElement>(null);
  const labels = avdCopy[language];
  const locations = avdLocations[language];

  useEffect(() => {
    if (hash === '#avd' && section.current) {
      section.current.focus({ preventScroll: true });
      section.current.scrollIntoView?.({ block: 'start' });
    }
  }, [hash]);

  return (
    <section className="emergency-avd" id="avd" aria-labelledby="avd-title" tabIndex={-1} ref={section}>
      <div className="avd-heading">
        <HeartPulse size={25} aria-hidden />
        <h2 id="avd-title">{labels.title}</h2>
      </div>
      {hash === '#avd' && <div className="avd-calls">
        <a href="tel:112" aria-label={copy[language][0] + ' 112'}><Phone size={16} aria-hidden />112</a>
        <a href="tel:194" aria-label={t('emergency.ambulance') + ' 194'}><Phone size={16} aria-hidden />194</a>
      </div>}
      <ol>
        {locations.map((location, i) => <li key={location}>
          <span aria-hidden>{i + 1}</span>{location}
        </li>)}
      </ol>
      <p>{labels.note}</p>
      <div className="avd-actions">
        <a href={avdCitySource} target="_blank" rel="noopener noreferrer">
          {labels.source}<ArrowUpRight size={16} aria-hidden />
        </a>
        <ShareAction path="/emergency#avd" title={labels.title} label={labels.share}
          text={[labels.title, ...locations, labels.note, labels.source].join('\n')} />
      </div>
    </section>
  );
}

export default function Emergency() {
  const { t, language } = useLanguage();
  const labels = copy[language];
  const services = emergencyContacts.filter(({ id }) => ['police', 'ambulance', 'fire'].includes(id));
  const contacts = [{ name: labels[0], number: '112' }, ...services.map(item => ({
    name: t(item.nameKey), number: item.number,
  }))];
  return (
    <div className="city-page medium">
      <PageSEO title="Hitne službe i defibrilatori u Zadru · ZadarIQ"
        description="Brojevi hitnih službi, četiri lokacije defibrilatora na zadarskom Poluotoku i službeni kontakti."
        path="/emergency"
        jsonLd={{
          '@context': 'https://schema.org', '@type': 'ItemList', name: t('emergency.title'),
          itemListElement: contacts.map(({ name, number }, i) => ({
            '@type': 'ListItem', position: i + 1, item: { '@type': 'Organization', name, telephone: number },
          })),
        }}
      />
      <CityHeading title={t('emergency.title')} actions={<LanguageSelector />} />
      <main className="city-content">
        <div className="emergency-grid">
          {contacts.map(({ name, number }) => (
            <a key={number} href={'tel:' + number}>
              <span>{number === '112' && <Siren aria-hidden />}{name}</span>
              <strong><Phone size={20} aria-hidden />{number}</strong>
            </a>
          ))}
        </div>
        <Defibrillators />
        <h2 className="mt-8 mb-4">{labels[1]}</h2>
        <div className="city-contact-links">
          <a href="tel:+38523505505">{labels[2]} · 023 505 505</a>
          <a href="https://www.bolnica-zadar.hr/o-nama/kontakt/">Opća bolnica Zadar ↗</a>
          <a href="https://zadarska-policija.gov.hr/kontakti/14221">{labels[3]} ↗</a>
          <a href="https://gov.hr/hr/hitne-sluzbe/338">gov.hr · {t('emergency.title')} ↗</a>
        </div>
      </main>
      <Footer />
    </div>
  );
}
