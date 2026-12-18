import { CityHeading } from '@/components/CityShell';
import { directions, phoneLink } from '@/components/radar/placeDisplay';
import { useState, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useLanguage } from '@/contexts/LanguageContext';
import { businesses, isBusinessOpen, getTodayHours } from '@/data/mockData';
import { ReportModal } from '@/components/ReportModal';
import { CorrectionPopup } from '@/components/CorrectionPopup';
import { ClaimModal } from '@/components/ClaimModal';
import { FollowButton } from '@/components/FollowButton';
import { SmokingReportForm } from '@/components/SmokingReportForm';
import {
  Phone, Navigation, AlertTriangle,
  UserCheck, Clock, Activity, Tag, Megaphone, CalendarClock, Settings, Star,
} from 'lucide-react';
import { Footer } from '@/components/Footer';
import { useHealthPlaces, healthPlaceToBusiness } from '@/hooks/useHealthPlaces';
import { useApprovedPlaces } from '@/hooks/useApprovedPlaces';

const dayKeys = ['days.mon', 'days.tue', 'days.wed', 'days.thu', 'days.fri', 'days.sat', 'days.sun'] as const;
const hourKeys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export default function BusinessDetail() {
  const { id } = useParams();
  const { t } = useLanguage();
  const from = useLocation().state?.from;
  const back = typeof from === 'string' && /^\/(?:search|radar|category\/[a-zA-Z]+)(?:\?|$)/.test(from)
    ? from : undefined;
  const section = back?.startsWith('/search') ? t('search.results') : back ? t('action.back') : undefined;
  const navigate = useNavigate();
  const [showReport, setShowReport] = useState(false);
  const [showClaim, setShowClaim] = useState(false);
  const { data: approvedPlaces, isLoading } = useApprovedPlaces();

  const healthProfile = Boolean(id?.startsWith('hp-'));
  const { data: health, loading: fetchingHealth } = useHealthPlaces(healthProfile);
  const business = useMemo(() => {
    if (healthProfile) {
      const match = health.find(p => 'hp-' + p.id === id && p.enabled);
      return match ? healthPlaceToBusiness(match) : null;
    }
    const fromMock = businesses.find(b => b.id === id);
    if (fromMock) return fromMock;
    return approvedPlaces?.find(b => b.id === id) ?? null;
  }, [id, approvedPlaces, health, healthProfile]);

  if (!business) return <div className="city-page medium"><CityHeading back={back} section={section} title={(healthProfile ? fetchingHealth : isLoading) ? 'Učitavanje…' : t('search.noResults')} /><Footer /></div>;

  const open = isBusinessOpen(business);
  const route = directions(business);
  const call = phoneLink(business);
  const hideOpenBadge = business.reportCount >= 5;

  const canonical = `https://www.zadariq.city/business/${business.id}`;
  const metaTitle = `${business.name} — ${business.category} u Zadru | ZadarIQ`.slice(0, 60);
  const metaDesc = `${business.name}${business.address ? `, ${business.address}` : ''} — radno vrijeme i kontakt na ZadarIQ.`.slice(0, 160);
  const ldJson: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    url: canonical,
  };
  if (business.address) ldJson.address = { '@type': 'PostalAddress', streetAddress: business.address, addressLocality: 'Zadar', addressCountry: 'HR' };
  if (call) ldJson.telephone = business.phone;
  if (business.lat && business.lng) ldJson.geo = { '@type': 'GeoCoordinates', latitude: business.lat, longitude: business.lng };

  return (
    <div className="city-page medium">
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDesc} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(ldJson)}</script>
      </Helmet>
      <CityHeading back={back} section={section} title={<CorrectionPopup entityType="business" entityId={business.id} fieldName="name" currentValue={business.name}><button className="text-left">{business.name}</button></CorrectionPopup>} />

      <main className="city-content city-business">
        {/* Status */}
        <div className="city-full flex items-center gap-3 flex-wrap">
          {hideOpenBadge ? (
            <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-status-warning/20 text-status-warning">
              ⚠ {t('trust.warningHidden')}
            </span>
          ) : open !== null ? (
            <span className={`px-4 py-1.5 rounded-full text-sm font-bold ${
              open ? 'bg-status-open text-status-open-foreground' : 'bg-status-closed text-status-closed-foreground'
            }`}>
              {open ? t('status.open') : t('status.closed')}
            </span>
          ) : null}

          <CorrectionPopup entityType="business" entityId={business.id} fieldName="workingHours" currentValue={getTodayHours(business)}>
            <span className="text-sm text-muted-foreground cursor-pointer hover:text-accent transition-colors">{getTodayHours(business)}</span>
          </CorrectionPopup>
          <div className="ml-auto">
            <FollowButton businessId={business.id} businessName={business.name} />
          </div>
        </div>

        {/* Warning */}
        {business.reportCount >= 3 && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-status-warning/10 border border-status-warning/30">
            <AlertTriangle className="h-4 w-4 text-status-warning" />
            <span className="text-sm font-medium text-foreground">{t('status.possiblyIncorrect')}</span>
            <span className="text-xs text-muted-foreground ml-auto">{business.reportCount} reports</span>
          </div>
        )}

        {/* Address + Actions */}
        <div className="business-contact p-4 rounded-2xl bg-card border border-border">
          <CorrectionPopup entityType="business" entityId={business.id} fieldName="address" currentValue={business.address}>
            <p className="text-sm text-foreground mb-3 cursor-pointer hover:text-accent transition-colors">{business.address}</p>
          </CorrectionPopup>
          <div className="flex gap-2">
            {call && <a
              href={call}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors"
            >
              <Phone className="h-4 w-4" />
              {t('action.call')}
            </a>}
            {route && <a
              href={route}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-accent text-accent-foreground font-medium text-sm hover:bg-accent/90 transition-colors"
            >
              <Navigation className="h-4 w-4" />
              {t('action.navigate')}
            </a>}
          </div>
          {business.category === 'restaurants' && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.name + ', ' + business.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-2 py-3 rounded-xl bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 font-medium text-sm hover:bg-yellow-500/25 transition-colors"
            >
              <Star className="h-4 w-4" />
              Google Recenzije
            </a>
          )}
        </div>

        {/* Working hours */}
        <div className="business-hours p-4 rounded-2xl bg-card border border-border">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-foreground">{t('detail.workingHours')}</h2>
          </div>
          <div className="space-y-2.5">
            {dayKeys.map((dk, i) => (
              <div key={dk} className="flex justify-between text-sm">
                <span className="text-muted-foreground font-medium">{t(dk)}</span>
                <span className="text-foreground">{business.workingHours[hourKeys[i]]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* For customers today */}
        {(business.occupancy || business.dailyOffer || business.announcement || business.nextAppointment || business.waitTime) && (
          <div className="p-4 rounded-2xl bg-card border border-accent/20">
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-accent" />
              {t('biz.forCustomers')}
            </h2>
            <div className="space-y-2.5">
              {business.occupancy && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t('biz.liveOccupancy')}</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    business.occupancy === 'quiet' ? 'bg-status-open/20 text-status-open' :
                    business.occupancy === 'busy' ? 'bg-destructive/20 text-destructive' :
                    'bg-accent/20 text-accent'
                  }`}>
                    {t(`biz.occupancy.${business.occupancy}`)}
                  </span>
                </div>
              )}
              {business.waitTime && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t('biz.waitTime')}</span>
                  <span className="text-xs font-medium text-foreground">{business.waitTime}</span>
                </div>
              )}
              {business.nextAppointment && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <CalendarClock className="h-3 w-3" />
                    {t('biz.nextAppt')}
                  </span>
                  <span className="text-xs font-medium text-foreground">{business.nextAppointment}</span>
                </div>
              )}
              {business.dailyOffer && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-accent/5 border border-accent/10">
                  <Tag className="h-3.5 w-3.5 text-accent flex-shrink-0" />
                  <span className="text-xs text-foreground">{business.dailyOffer}</span>
                </div>
              )}
              {business.announcement && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-primary/5 border border-primary/10">
                  <Megaphone className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                  <span className="text-xs text-foreground">{business.announcement}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Smoking status - only for cafes */}
        {business.category === 'cafes' && (
          <SmokingReportForm businessId={business.id} />
        )}

        <div className="flex flex-col gap-2 city-full">
          <button
            onClick={() => setShowReport(true)}
            className="w-full py-3 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            {t('action.report')}
          </button>
          <button
            onClick={() => setShowClaim(true)}
            className="w-full py-3 rounded-xl border border-accent text-sm font-medium text-accent hover:bg-accent/10 transition-colors flex items-center justify-center gap-2"
          >
            <UserCheck className="h-4 w-4" />
            {t('action.claimOwner')}
          </button>
          {business.verificationStatus === 'owner' && (
            <button
              onClick={() => navigate(`/business/${business.id}/panel`)}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
            >
              <Settings className="h-4 w-4" />
              {t('biz.panel')}
            </button>
          )}
        </div>
      </main>
      <Footer />
      <ReportModal business={showReport ? business : null} open={showReport} onClose={() => setShowReport(false)} />
      <ClaimModal businessId={business.id} businessName={business.name} open={showClaim} onClose={() => setShowClaim(false)} />
    </div>
  );
}
