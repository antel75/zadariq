import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { FieldReportButton } from '@/components/FieldReportButton';
import { Footer } from '@/components/Footer';
import { ReportModal } from '@/components/ReportModal';
import { HomeDashboard } from '@/components/dashboard/HomeDashboard';
import { PushOptInBanner } from '@/components/PushOptInBanner';
import { PageSEO } from '@/components/PageSEO';
import type { Business } from '@/data/types';
import '@/components/dashboard/CityGuide.css';

export default function Index() {
  const { language } = useLanguage();
  const [reportTarget, setReportTarget] = useState<Business | null>(null);

  return (
    <div className="city-guide" lang={language}>
      <PageSEO
        title="Gradski vodič za Zadar · ZadarIQ"
        description="Pronađi ljekarne, trgovine, prijevoz, parking i događanja u Zadru. Istraži gradski radar i provjeri što radi u nedjelju."
        path="/grad"
      />
      <main className="iq-wrap">
        <HomeDashboard onReportTarget={setReportTarget} />
        <div className="city-opt-in">
          <PushOptInBanner />
        </div>
        <div className="city-report"><FieldReportButton /></div>
      </main>
      <ReportModal business={reportTarget} open={!!reportTarget} onClose={() => setReportTarget(null)} />
      <Footer />
    </div>
  );
}
