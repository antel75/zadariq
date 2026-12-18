import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCityEvents, eventPath } from '@/lib/events';
import { useSundayCount } from '@/hooks/useShopSundaySchedule';
import { WeatherSummary } from '@/components/weather/WeatherSummary';
import { ShareAction } from '@/components/ShareAction';
import { directions, phoneLink } from '@/components/radar/placeDisplay';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { PushOptInBanner } from '@/components/PushOptInBanner';
import { TodayAlerts } from '@/components/dashboard/TodayAlerts';
import { DailyPollCard } from '@/components/dashboard/DailyPollCard';
import { OutingHeading, SourceLink } from '@/components/outings/OutingGuide';
import { displayDay, useOutingDates } from '@/components/outings/calendar';
import {
  ArrowRight, Pill, CalendarDays, ShoppingCart, Phone, MapPin,
} from 'lucide-react';

function useBriefData(today: string, sunday: string) {
  const pharmacy = useQuery({
    queryKey: ['danas-pharmacy', today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('duty_services')
        .select('name, phone, address, notes, type')
        .eq('enabled', true)
        .lte('valid_from', today)
        .gte('valid_until', today)
        .eq('type', 'pharmacy')
        .limit(1);
      if (error) throw error;
      return data?.[0] ?? null;
    },
    staleTime: 10 * 60 * 1000,
  });

  const events = useCityEvents({ from: today, to: today, region: 'zadar', limit: 4 });

  const sundayShops = useSundayCount(sunday);

  return { pharmacy, events, sundayShops };
}


export default function ZadarDanas() {
  const { language, t } = useLanguage();
  const hr = language === 'hr';
  const { today, sunday } = useOutingDates();
  const { pharmacy, events, sundayShops } = useBriefData(today, sunday);
  const dateLabel = displayDay(today, language, { weekday: 'long', day: 'numeric', month: 'long' });
  const phone = pharmacy.data ? phoneLink(pharmacy.data) : null;
  const route = directions(pharmacy.data ?? {
    id: 'ph1', name: 'Ljekarna Jadran', address: 'Put Murvice 2, Zadar',
  });
  const loading = hr ? 'Učitavanje…' : 'Loading…';
  const unavailable = hr ? 'Podaci trenutačno nisu dostupni.' : 'Data currently unavailable.';

  return (
    <>
      <PageSEO title="Zadar danas — vrijeme, ljekarna, događanja | ZadarIQ" path="/danas"
        description="Vrijeme i savjet za boravak na otvorenom, dežurna ljekarna, današnja događanja i raspored za nedjelju u Zadru." />
      <main className="iq-wrap outing">
        <OutingHeading title={hr ? 'Zadar danas' : 'Zadar today'} motif="city" caption={
          <><CalendarDays size={17} /><time dateTime={today} className="first-letter:uppercase">{dateLabel}</time></>
        } />
        <div className="outing-stack">
          <div className="outing-grid outing-grid-wide">
            <WeatherSummary />
            <section className="outing-card outing-body">
              <div className="outing-row">
                <h2 className="outing-title">{hr ? 'Dežurna ljekarna' : 'Duty pharmacy'}</h2>
                <span className="outing-icon"><Pill size={22} /></span>
              </div>
              {pharmacy.data ? (
                <>
                  <strong>{pharmacy.data.name}</strong>
                  {pharmacy.data.address &&
                    <div className="outing-details"><MapPin size={16} />{pharmacy.data.address}</div>}
                  {phone && <a href={phone} className="outing-cta"><Phone size={16} />{pharmacy.data.phone}</a>}
                  {route && <a className="outing-link" href={route} target="_blank" rel="noopener noreferrer">
                    {t('action.navigate')}<ArrowRight size={17} />
                  </a>}
                </>
              ) : (
                <>
                  {pharmacy.isLoading ? <p>{loading}</p> : <>
                    <strong>Ljekarna Jadran · 0–24</strong>
                    <div className="outing-details"><MapPin size={16} />Put Murvice 2, Zadar</div>
                    {route && <a className="outing-link" href={route} target="_blank" rel="noopener noreferrer">
                      {t('action.navigate')}<ArrowRight size={17} />
                    </a>}
                    <a href="tel:+38523211743" className="outing-cta"><Phone size={16} />023 211 743</a>
                    <div className="outing-foot">
                      <SourceLink href="https://ljekarna-zadar.hr/cesta-pitanja/">Ljekarna Zadar · 18. 12. 2026.</SourceLink>
                      <Link className="outing-link" to="/category/pharmacy">{hr ? 'Sve ljekarne' : 'All pharmacies'}<ArrowRight size={17} /></Link>
                    </div>
                  </>}
                </>
              )}
            </section>
          </div>
          <TodayAlerts />
          <div className="outing-grid outing-grid-wide">
            <section className="outing-card outing-body">
              <div className="outing-row">
                <h2 className="outing-title">{hr ? 'Danas u gradu' : 'Today in town'}</h2>
                <span className="outing-icon"><CalendarDays size={22} /></span>
              </div>
              {events.data?.length ? (
                <ul className="brief-events">
                  {events.data.map(e => (
                    <li key={e.id}>
                      <div className="flex items-center justify-between gap-3">
                        <Link className="outing-link" to={eventPath(e)}>{e.title}<ArrowRight size={16} /></Link>
                        <ShareAction compact title={e.title} text={[e.title, dateLabel, e.time, e.venue || e.location].filter(Boolean).join(' · ')} path={eventPath(e)} />
                      </div>
                      <div className="outing-details">{[e.time, e.venue || e.location].filter(Boolean).join(' · ')}</div>
                    </li>
                  ))}
                </ul>
              ) : <p>{events.isLoading ? loading : events.isError ? unavailable :
                (hr ? 'Za danas nema upisanih događanja.' : 'No events listed for today.')}</p>}
              <div className="outing-foot">
                <Link className="outing-link" to="/events">{hr ? 'Sva događanja' : 'All events'}<ArrowRight size={17} /></Link>
                <Link className="outing-link" to="/cinema">{hr ? 'Kino program' : 'Cinema listings'}<ArrowRight size={17} /></Link>
              </div>
            </section>
            <div className="outing-stack">
              <section className="outing-card outing-body">
                <div className="outing-row">
                  <h2 className="outing-title">{hr ? 'Radna nedjelja' : 'Sunday shopping'}</h2>
                  <span className="outing-icon"><ShoppingCart size={22} /></span>
                </div>
                <p>
                  <time dateTime={sunday}>{displayDay(sunday, language, { day: 'numeric', month: 'long' })}</time> · {' '}
                  {sundayShops.isLoading ? loading : sundayShops.isError ? unavailable : sundayShops.data
                    ? (hr ? 'Broj potvrđenih poslovnica' : 'Shops with confirmed hours') + ' ' + sundayShops.data
                    : (hr ? 'Još nema potvrđenih sati rada.' : 'No confirmed hours yet.')}
                </p>
                <Link className="outing-link" to="/radar?layer=sunday">
                  {hr ? 'Otvori nedjeljni radar' : 'Open Sunday radar'}<ArrowRight size={17} />
                </Link>
              </section>
              <DailyPollCard />
            </div>
          </div>
        </div>
      </main>
      <PushOptInBanner />
      <Footer />
    </>
  );
}
