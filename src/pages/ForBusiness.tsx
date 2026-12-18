import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Megaphone, Store } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Footer } from '@/components/Footer';

const features = [
  { icon: MapPin, hr: ['Vaš objekt na karti', 'Dodajte adresu i kontakt ili zatražite pristup postojećem profilu.'], en: ['Your place on the map', 'Add a location or request access to a listing.'], de: ['Ihr Standort', 'Ort hinzufügen oder Zugang zum Eintrag beantragen.'], it: ['Sulla mappa', 'Aggiungi il tuo locale o richiedi un profilo esistente.'] },
  { icon: Clock, hr: ['Radno vrijeme', 'Uredite raspored kako bi gosti mogli planirati dolazak.'], en: ['Opening hours', 'Keep your hours up to date so guests can plan a visit.'], de: ['Öffnungszeiten', 'Halten Sie die Öffnungszeiten für Ihre Gäste aktuell.'], it: ['Orari di apertura', 'Aggiorna gli orari per i tuoi ospiti.'] },
  { icon: Megaphone, hr: ['Posebne ponude', 'Unesite što nudite i do kada ponuda vrijedi. Uredništvo zasebno bira otkrića za naslovnicu.'], en: ['Special offers', 'Describe your offer and its dates. Homepage stories are selected separately.'], de: ['Angebote', 'Beschreiben Sie das Angebot und die Termine. Die Redaktion wählt die Beiträge für die Startseite.'], it: ['Offerte', 'Indica i dettagli e le date. La redazione sceglie separatamente le storie in evidenza.'] },
];
const labels = {
  hr: ['Neka vas gosti lakše pronađu.', 'Prijava za vlasnike'],
  en: ['Help guests find you.', 'Owner login'],
  de: ['Helfen Sie Gästen, Sie zu finden.', 'Anmelden'],
  it: ['Fatti trovare dagli ospiti.', 'Accedi'],
};

export default function ForBusiness() {
  const { t, language } = useLanguage();
  return (
    <div className="city-page">
      <main className="city-content">
        <section className="city-partner">
          <div>
            <span className="iq-tag"><Store size={18} />{t('forbiz.title')}</span>
            <h1 className="city-display">{labels[language][0]}</h1>
            <div className="flex items-center flex-wrap gap-5">
              <Link to="/join" className="iq-btn iq-yellow">{t('forbiz.cta')} <ArrowRight size={18} /></Link>
              <Link to="/owner/login" className="font-bold text-sm underline underline-offset-4">{labels[language][1]}</Link>
            </div>
          </div>
        </section>
        <div className="city-grid">
          {features.map(({ icon: Icon, ...text }) => (
            <section className="bg-card border" key={text.hr[0]}>
              <span className="city-icon"><Icon size={22} /></span>
              <h2>{text[language][0]}</h2>
              <p className="text-muted-foreground mt-3">{text[language][1]}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
