import { GuideNav } from '@/components/GuideNav';
import { MapPinned } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useUserMode } from '@/hooks/useUserMode';
import { useSituationalMode } from '@/hooks/useSituationalMode';
import { useAppMode } from '@/hooks/useAppMode';
import { businesses, isBusinessOpen } from '@/data/mockData';
import type { Business } from '@/data/types';
import { FeaturedNearby } from '@/components/FeaturedNearby';
import { SearchBar } from '@/components/SearchBar';
import { BusinessCard } from '@/components/BusinessCard';
import { ModePillSwitch } from './ModePillSwitch';
import { NowInZadar } from './NowInZadar';
import { MatchModeHeader } from './MatchModeHeader';
import { ModeIndicator } from './ModeIndicator';
import { ZadarClock } from './ZadarClock';
import { TodayAlerts } from './TodayAlerts';
import { QuickActions } from './QuickActions';
import { ForYouSection } from './ForYouSection';
import { TransportWidget } from './TransportWidget';
import { EvChargerWidget } from './EvChargerWidget';
import { WeatherSummary } from '@/components/weather/WeatherSummary';
import { CityPulseSection } from './CityPulseSection';
import { DailyPollCard } from './DailyPollCard';
import { WhatIsHappeningToday } from './WhatIsHappeningToday';
import { EventsWidget } from './EventsWidget';
import { HomeRadarBanner } from './HomeRadarBanner';
import { DanasBanner } from './DanasBanner';

const copy = {
  hr: { guide: 'Gradski vodič', title: 'Što tražiš u Zadru?', shortcuts: 'Po gradu', places: 'Mjesta u Zadru' },
  en: { guide: 'City guide', title: 'What do you need in Zadar?', shortcuts: 'Around town', places: 'Places in Zadar' },
  de: { guide: 'Stadtführer', title: 'Was suchst du in Zadar?', shortcuts: 'In der Stadt', places: 'Orte in Zadar' },
  it: { guide: 'Guida della città', title: 'Cosa cerchi a Zara?', shortcuts: 'In città', places: 'Luoghi a Zara' },
};

export function HomeDashboard({ onReportTarget }: { onReportTarget: (business: Business) => void }) {
  const { language } = useLanguage();
  const { mode, setManualMode } = useUserMode();
  const config = useSituationalMode();
  const app = useAppMode();
  const show = config.showSections;
  const labels = copy[language];
  const places = show.nearbyOpen ? businesses.filter(b => isBusinessOpen(b)).slice(0, 4) : [];

  return (
    <>
      <section className="city-hero">
        <img src="/otkrica/zadar.jpg" alt="" className="city-photo" />
        <div className="city-search">
          <div className="city-kicker"><MapPinned size={17} />{labels.guide}</div>
          <h1>{labels.title}</h1>
          {show.search && <SearchBar />}
        </div>
        <ZadarClock />
      </section>

      <div className="city-leads">
        <HomeRadarBanner />
        <DanasBanner />
      </div>

      <GuideNav />
      <section className="city-directory" aria-labelledby="city-shortcuts">
        <div className="city-row">
          <h2 id="city-shortcuts">{labels.shortcuts}<span>.</span></h2>
          <ModePillSwitch mode={mode} onToggle={setManualMode} />
        </div>
        {(show.quickActions || show.categories) && <QuickActions mode={mode} />}
      </section>

      {app.mode !== 'normal' && app.match && <MatchModeHeader mode={app.mode} match={app.match} />}
      <div className="city-now">
        <ModeIndicator config={config} />
        <NowInZadar mode={config.mode} appMode={app.mode} />
      </div>
      <div className="city-columns">
        <div className="city-stack">
          {show.alerts && <TodayAlerts />}
          <EventsWidget />
          <WhatIsHappeningToday />
          {show.forYou && <ForYouSection onReport={onReportTarget} />}
          {show.featuredNearby && <FeaturedNearby />}
        </div>
        <div className="city-stack city-side">
          <WeatherSummary />
          {show.transport && <TransportWidget />}
          <EvChargerWidget />
          <CityPulseSection />
          <DailyPollCard />
        </div>
      </div>
      {places.length > 0 && (
        <section className="city-places">
          <h2>{labels.places}<span>.</span></h2>
          <div>{places.map(b => <BusinessCard key={b.id} business={b} onReport={onReportTarget} />)}</div>
        </section>
      )}
    </>
  );
}
