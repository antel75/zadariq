import { Phone, Siren } from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { LanguageSelector } from '@/components/LanguageSelector';
import { PageSEO } from '@/components/PageSEO';
import { useLanguage } from '@/contexts/LanguageContext';
import { emergencyContacts } from '@/data/mockData';

const copy = {
  hr: ['Jedinstveni broj za hitne službe', 'Ostali kontakti', 'Centrala bolnice', 'Policijska uprava zadarska'],
  en: ['European emergency number', 'Other contacts', 'Hospital switchboard', 'Zadar Police Department'],
  de: ['Europäischer Notruf', 'Weitere Kontakte', 'Krankenhauszentrale', 'Polizeidirektion Zadar'],
  it: ['Numero unico di emergenza', 'Altri contatti', 'Centralino ospedale', 'Polizia di Zara'],
};

export default function Emergency() {
  const { t, language } = useLanguage();
  const labels = copy[language];
  const services = emergencyContacts.filter(({ id }) => ['police', 'ambulance', 'fire'].includes(id));
  const contacts = [{ name: labels[0], number: '112' }, ...services.map(item => ({
    name: t(item.nameKey), number: item.number,
  }))];
  return (
    <div className="city-page medium">
      <PageSEO title="Hitne službe u Zadru · ZadarIQ"
        description="Brojevi hitnih službi i poveznice na službene kontakte u Zadru."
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
