import { useSearchParams } from 'react-router-dom';
import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { CityPulseSection } from '@/components/dashboard/CityPulseSection';
import { useLanguage } from '@/contexts/LanguageContext';
import { zoneFrom } from '@/lib/pulse';
import { pulseLabels } from '@/lib/pulse/labels';

export default function Puls() {
  const { language } = useLanguage();
  const l = pulseLabels(language);
  const [params, setParams] = useSearchParams();
  const zone = zoneFrom(params.get('zona')) ?? 'poluotok';
  return (
    <div className="city-page medium">
      <PageSEO title="Puls grada · Ima li gužve u Zadru? | ZadarIQ"
        description="Dojave građana u posljednjih sat vremena. Odaberi Poluotok, Rivu, Borik, Višnjik ili Gaženicu i javi kako je tamo." path="/puls" />
      <CityHeading title={l('title')} subtitle={l('subtitle')} />
      <main className="city-content">
        <CityPulseSection zone={zone} choose={id => setParams({ zona: id }, { replace: true })} />
      </main>
      <Footer />
    </div>
  );
}
