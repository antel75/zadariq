import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { useWeather } from '@/hooks/useWeather';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { PushOptInBanner } from '@/components/PushOptInBanner';
import { OutdoorAdviceBanner } from '@/components/dashboard/OutdoorAdviceBanner';
import { TodayAlerts } from '@/components/dashboard/TodayAlerts';
import { DailyPollCard } from '@/components/dashboard/DailyPollCard';
import { OutingHeading, SourceLink } from '@/components/outings/OutingGuide';
import { displayDay, useOutingDates } from '@/components/outings/calendar';
import {
  ArrowRight, Sunrise, Sunset, Pill, CalendarDays, ShoppingCart, Phone, MapPin, Thermometer, Wind,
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

  const events = useQuery({
    queryKey: ['danas-events', today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('city_events')
        .select('id, title, venue, location, category, website_url, event_date_from, event_date_to')
        .lte('event_date_from', today)
        .or(`event_date_to.gte.${today},and(event_date_to.is.null,event_date_from.eq.${today})`)
        .eq('region', 'zadar')
        .limit(4);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const sundayShops = useQuery({
    queryKey: ['danas-sunday', sunday],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shop_sunday_schedule')
        .select('business_id')
        .eq('sunday_date', sunday);
      if (error) throw error;
      return new Set(data.map(row => row.business_id)).size;
    },
    staleTime: 30 * 60 * 1000,
  });

  return { pharmacy, events, sundayShops };
}


export default function ZadarDanas() {
  const { language } = useLanguage();
  const hr = language === 'hr';
  const weather = useWeather();
  const { today, sunday, hour } = useOutingDates();
  const { pharmacy, events, sundayShops } = useBriefData(today, sunday);
  const dateLabel = displayDay(today, language, { weekday: 'long', day: 'numeric', month: 'long' });
  const greeting = hour < 11 ? (hr ? 'Dobro jutro' : 'Good morning')
    : hour < 18 ? (hr ? 'Dobar dan' : 'Good afternoon') : (hr ? 'Dobra večer' : 'Good evening');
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
            <section className="outing-card outing-body brief-weather">
              <div className="outing-row">
                <h2 className="outing-title">{greeting}, {hr ? 'Zadre' : 'Zadar'}!</h2>
                {weather.data && <strong><Thermometer size={21} />{weather.data.tempC}°C</strong>}
              </div>
              {weather.data ? (
                <div className="outing-details">
                  <span><Wind size={17} />{weather.data.windKmh} km/h</span>
                  <span><Sunrise size={17} /><span className="sr-only">{hr ? 'Izlazak sunca' : 'Sunrise'}</span>{weather.data.sunrise}</span>
                  <span><Sunset size={17} /><span className="sr-only">{hr ? 'Zalazak sunca' : 'Sunset'}</span>{weather.data.sunset}</span>
                </div>
              ) : <p>{weather.loading ? loading : unavailable}</p>}
              <OutdoorAdviceBanner />
            </section>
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
                  {pharmacy.data.phone &&
                    <a href={'tel:' + pharmacy.data.phone} className="outing-cta"><Phone size={16} />{pharmacy.data.phone}</a>}
                </>
              ) : (
                <>
                  <p>{pharmacy.isLoading ? loading : pharmacy.isError ? unavailable :
                    (hr ? 'Za danas nema podatka o dežurstvu.' : 'No duty pharmacy listed for today.')}</p>
                  <Link className="outing-link" to="/category/pharmacy?open=1">{hr ? 'Pogledaj otvorene ljekarne' : 'See open pharmacies'}<ArrowRight size={17} /></Link>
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
                      {e.website_url && /^https?:\/\//i.test(e.website_url)
                        ? <SourceLink href={e.website_url}>{e.title}</SourceLink>
                        : <strong>{e.title}</strong>}
                      {(e.venue || e.location) && <div className="outing-details">{e.venue || e.location}</div>}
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
                    ? (hr ? 'Broj trgovina u rasporedu' : 'Shops on the schedule') + ' ' + sundayShops.data
                    : (hr ? 'Još nema upisanih trgovina.' : 'No shops listed yet.')}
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
