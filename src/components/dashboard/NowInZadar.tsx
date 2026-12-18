import { useState, useEffect } from 'react';
import { zagrebDate } from '@/lib/radar/calendar';
import { type AppMode } from '@/hooks/useAppMode';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Pill, Stethoscope, Ship, Car, CloudRain, Zap, Droplets, AlertTriangle, Sunset, Sunrise, Phone, MapPin, Fuel, ShieldAlert, Coffee, UtensilsCrossed, Film, ShoppingBag, Landmark, Trophy, WifiOff } from 'lucide-react';
import { useSmartFerry, formatTime, getTimeRemaining } from '@/hooks/useTransportSchedules';
import { getParkingStatus } from '@/data/parkingData';
import { useIsHoliday } from '@/hooks/useIsHoliday';
import { useWeather, getWindType } from '@/hooks/useWeather';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { type SituationalMode, getZadarHour } from '@/hooks/useSituationalMode';

// ── Types ──

interface NowCard {
  icon: React.ElementType;
  iconColor: string;
  label: string;
  answer: string;
  action: () => void;
  priority: number;
  isActionable: boolean;
  pinFirst?: boolean; // Lock to position #1 (live sport, critical alerts)
}

// ── Helpers ──

function getWeatherAdvice(
  weatherCode: number, tempC: number, windKmh: number, t: (k: string) => string
): string {
  const windType = getWindType(windKmh);
  if (weatherCode >= 80) return t('advice.stormStayIn');
  if (weatherCode >= 51) return t('advice.rainUmbrella');
  if (weatherCode >= 40 && weatherCode <= 48) return t('advice.fogCareful');
  if (windType === 'bura') return t('advice.buraWind');
  if (tempC >= 32) return t('advice.hotSunscreen');
  if (tempC <= 5) return t('advice.coldJacket');
  if (tempC >= 18 && weatherCode <= 3) return t('advice.niceDay');
  return t('advice.warmNoJacket');
}

const isNightHour = (h: number) => h >= 0 && h < 6;
const isEveningOrNight = (h: number) => h >= 20 || h < 6;

// ── Data hooks ──

function useDutyPharmacy() {
  const today = zagrebDate();
  return useQuery({
    queryKey: ['duty-pharmacy', today],
    queryFn: async () => {
      const { data } = await supabase
        .from('duty_services')
        .select('name, phone, address, notes')
        .eq('type', 'pharmacy')
        .eq('enabled', true)
        .lte('valid_from', today)
        .gte('valid_until', today)
        .limit(1);
      return data && data.length > 0 ? data[0] : null;
    },
    staleTime: 10 * 60 * 1000,
  });
}

function useOpenNowPlaces() {
  return useQuery({
    queryKey: ['open-now-places'],
    queryFn: async () => {
      const { data } = await supabase
        .from('open_now_places')
        .select('*')
        .eq('enabled', true);
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });
}

function useCityContacts() {
  return useQuery({
    queryKey: ['city-contacts'],
    queryFn: async () => {
      const { data } = await supabase
        .from('city_contacts')
        .select('*')
        .eq('enabled', true);
      return data || [];
    },
    staleTime: 30 * 60 * 1000,
  });
}

function useTodayOutages() {
  const today = zagrebDate();
  const power = useQuery({
    queryKey: ['power-outages-today', today],
    queryFn: async () => {
      const { data } = await supabase.from('power_outages').select('area, time_from, time_until').eq('outage_date', today);
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });
  const water = useQuery({
    queryKey: ['water-outages-today', today],
    queryFn: async () => {
      const { data } = await supabase.from('water_outages').select('area, time_from, time_until').eq('outage_date', today);
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });
  return { powerOutages: power.data || [], waterOutages: water.data || [] };
}

function useSportsForNow() {
  return useQuery({
    queryKey: ['sports-now-in-zadar'],
    queryFn: async () => {
      const now = new Date().toISOString();

      // 1) Live (never stale)
      const { data: live } = await supabase
        .from('sports_events').select('*').eq('match_status', 'live').order('start_time', { ascending: true });
      if (live && live.length > 0) return { events: live, tier: 'live' as const };

      // 2) Today (next 24h upcoming, non-stale)
      const next24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const { data: today } = await supabase
        .from('sports_events').select('*').eq('match_status', 'upcoming').eq('is_stale', false)
        .gte('start_time', now).lte('start_time', next24h).order('start_time', { ascending: true });
      const todayFiltered = (today || []).filter(e => e.team_tag !== 'f1');
      if (todayFiltered.length > 0) return { events: todayFiltered, tier: 'today' as const };

      // 3) Next match (non-stale)
      const { data: next } = await supabase
        .from('sports_events').select('*').eq('match_status', 'upcoming').eq('is_stale', false)
        .gte('start_time', now).order('start_time', { ascending: true }).limit(6);
      const nextFiltered = (next || []).filter(e => e.team_tag !== 'f1');
      if (nextFiltered.length > 0) return { events: [nextFiltered[0]], tier: 'next' as const };

      // 4) Last result (non-stale only — within 7 days)
      const { data: last } = await supabase
        .from('sports_events').select('*').eq('match_status', 'finished').eq('is_stale', false).neq('team_tag', 'f1')
        .order('start_time', { ascending: false }).limit(1);
      if (last && last.length > 0) return { events: last, tier: 'last' as const };

      return { events: [], tier: 'none' as const };
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

function useSportsFetchStatus() {
  return useQuery({
    queryKey: ['sports-fetch-status'],
    queryFn: async () => {
      const { data } = await supabase
        .from('sports_fetch_status')
        .select('*')
        .eq('id', 'fetch-sports')
        .maybeSingle();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

function useMeteoAlerts() {
  return useQuery({
    queryKey: ['meteoalarm-zadar'],
    queryFn: async () => {
      const res = await supabase.functions.invoke('meteoalarm');
      if (res.error) throw res.error;
      return (res.data?.alerts || []) as Array<{ title: string; level: string; levelNum: number; type: string; description: string }>;
    },
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

// ── Mode-aware priority boosts ──
// Each mode has categories it prioritizes

function getModePriorityBoost(mode: SituationalMode, cardType: string): number {
  const boosts: Record<SituationalMode, Record<string, number>> = {
    morning: {
      transport: 30,
      weatherAdvice: 25,
      parking: 20,
      bakery: 20,
      cafe: 15,
    },
    day: {
      shops: 20,
      institutions: 20,
      weatherAdvice: 15,
      events: 15,
      parking: 10,
    },
    evening: {
      restaurants: 25,
      cinema: 25,
      lastTransport: 30,
      parking: 20,
      events: 15,
    },
    night: {
      pharmacy: 30,
      emergency: 30,
      taxi: 25,
      open247: 25,
    },
    bad_weather: {
      weatherAlert: 40,
      weatherAdvice: 35,
      indoor: 20,
      pharmacy: 15,
      transport: 10,
    },
  };

  return boosts[mode]?.[cardType] || 0;
}

// ── Priority Selection Algorithm ──

function selectTopCards(
  candidates: NowCard[],
  fallbacks: NowCard[],
  hour: number
): NowCard[] {
  // Separate pinned cards (live sport, critical alerts) from the rest
  const pinned = candidates.filter(c => c.pinFirst);
  const rest = candidates.filter(c => !c.pinFirst);

  // Sort rest by priority desc
  rest.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return (b.isActionable ? 1 : 0) - (a.isActionable ? 1 : 0);
  });

  // If >4 in rest, prefer actionable
  const slotsForRest = 4 - pinned.length;
  let pool = rest;
  if (pool.length > slotsForRest) {
    const actionable = pool.filter(c => c.isActionable);
    const informational = pool.filter(c => !c.isActionable);
    pool = [...actionable, ...informational].slice(0, slotsForRest);
  }

  // Pinned first (sorted by priority), then rest
  pinned.sort((a, b) => b.priority - a.priority);
  pool.sort((a, b) => b.priority - a.priority);
  const result = [...pinned, ...pool];

  // Guarantee exactly 4: fill with fallbacks
  if (result.length < 4) {
    for (const fb of fallbacks) {
      if (result.length >= 4) break;
      if (!result.some(c => c.label === fb.label)) {
        result.push(fb);
      }
    }
  }

  return result.slice(0, 4);
}

// ── Component ──

interface NowInZadarProps {
  mode?: SituationalMode;
  appMode?: AppMode;
}

export function NowInZadar({ mode = 'day', appMode = 'normal' }: NowInZadarProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const hour = getZadarHour();

  // DB data
  const { data: dutyPharmacy } = useDutyPharmacy();
  const { data: openNowPlaces } = useOpenNowPlaces();
  const { data: cityContacts } = useCityContacts();
  const { ferry, firstFerry, isToday, isLoading: ferryLoading } = useSmartFerry();
  const { data: weather } = useWeather();
  const { powerOutages, waterOutages } = useTodayOutages();
  const { data: meteoAlerts } = useMeteoAlerts();
  const { data: sportsEvents } = useSportsForNow();
  const { data: fetchStatus } = useSportsFetchStatus();
  const { data: holidayInfo } = useIsHoliday();
  const parkingStatus = getParkingStatus(new Date(), holidayInfo?.isHoliday ?? false);
  const apiDown = fetchStatus && fetchStatus.ok === false;

  // Derived contacts from DB
  const taxiContact = cityContacts?.find(c => c.type === 'taxi');
  const emergencyContact = cityContacts?.find(c => c.type === 'emergency');
  const all247Places = openNowPlaces?.filter(p => p.open_247) || [];

  // Rotate through all 0-24 places every 10 seconds
  const [open247Index, setOpen247Index] = useState(0);
  useEffect(() => {
    if (all247Places.length <= 1) return;
    const interval = setInterval(() => {
      setOpen247Index(prev => (prev + 1) % all247Places.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [all247Places.length]);

  const open247Place = all247Places.length > 0 ? all247Places[open247Index % all247Places.length] : undefined;

  const candidates: NowCard[] = [];

  // ── CRITICAL ALERTS (110+) — always highest ──

  if (meteoAlerts && meteoAlerts.length > 0) {
    const top = meteoAlerts[0];
    const levelEmoji = top.level === 'red' ? '🔴' : top.level === 'orange' ? '🟠' : '🟡';
    const typeLabel = t(`meteo.type.${top.type}`) !== `meteo.type.${top.type}` ? t(`meteo.type.${top.type}`) : t('now.meteoAlert');
    candidates.push({
      icon: AlertTriangle,
      iconColor: top.level === 'red' ? 'text-destructive' : top.level === 'orange' ? 'text-orange-500' : 'text-yellow-500',
      label: t('now.meteoAlert'),
      answer: `${levelEmoji} ${typeLabel}${meteoAlerts.length > 1 ? ` +${meteoAlerts.length - 1}` : ''}`,
      action: () => window.open('https://meteoalarm.org/en/live/', '_blank'),
      priority: 115 + getModePriorityBoost(mode, 'weatherAlert'),
      isActionable: true,
    });
  }

  // Filter power outages to only show active ones (time_until not yet passed)
  const localTime = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit' });
  const activePowerOutages = powerOutages.filter(o => {
    if (!o.time_until) return true;
    return o.time_until.slice(0, 5) > localTime;
  });

  if (activePowerOutages.length > 0) {
    const first = activePowerOutages[0];
    const timeRange = first.time_from && first.time_until ? `${first.time_from}–${first.time_until}` : '';
    const shortArea = first.area.length > 60 ? first.area.substring(0, 57) + '…' : first.area;
    candidates.push({
      icon: Zap, iconColor: 'text-yellow-400', label: t('now.powerOutage'),
      answer: activePowerOutages.length > 1
        ? `⚡ ${activePowerOutages.length} ${t('now.areasAffected')}`
        : `⚡ ${shortArea}${timeRange ? ` ${timeRange}` : ''}`,
      action: () => navigate('/utility-companies'),
      priority: 112, isActionable: true,
    });
  }

  // Filter water outages to only show active ones (time_until not yet passed)
  const activeWaterOutages = waterOutages.filter(o => {
    if (!o.time_until) return true;
    return o.time_until.slice(0, 5) > localTime;
  });

  if (activeWaterOutages.length > 0) {
    const areaText = activeWaterOutages[0].area;
    const timeRange = activeWaterOutages[0].time_from && activeWaterOutages[0].time_until
      ? `${activeWaterOutages[0].time_from}–${activeWaterOutages[0].time_until}`
      : '';
    const shortArea = areaText.length > 60 ? areaText.substring(0, 57) + '…' : areaText;
    candidates.push({
      icon: Droplets, iconColor: 'text-blue-400', label: t('now.waterOutage'),
      answer: activeWaterOutages.length > 1
        ? `💧 ${activeWaterOutages.length} ${t('now.areasAffected')}`
        : `💧 ${shortArea}${timeRange ? ` ${timeRange}` : ''}`,
      action: () => navigate('/utility-companies'),
      priority: 112, isActionable: true,
    });
  }

  // ── SPORT CARDS (always show at least one) ──

  if (sportsEvents && sportsEvents.events.length > 0) {
    const tier = sportsEvents.tier;
    for (const ev of sportsEvents.events) {
      const emoji = ev.team_tag === 'f1' ? '🏎️' : ev.team_tag?.includes('basketball') || ev.team_tag === 'kk_zadar' ? '🏀' : ev.team_tag === 'ucl' ? '⚽🏆' : ev.team_tag === 'croatia_nt' ? '🇭🇷⚽' : '⚽';
      const isF1 = ev.team_tag === 'f1';

      if (tier === 'live') {
        candidates.push({
          icon: Trophy,
          iconColor: 'text-destructive',
          label: `${emoji} ${t('happening.liveMatch')}`,
          answer: `${ev.home_team} ${ev.home_score ?? 0}:${ev.away_score ?? 0} ${ev.away_team}${ev.match_minute ? ` (${ev.match_minute}')` : ''}`,
          action: () => ev.link_url ? window.open(ev.link_url, '_blank') : window.open('https://www.sofascore.com/', '_blank'),
          priority: 120,
          isActionable: true,
          pinFirst: true,
        });
      } else if (tier === 'today') {
        const eventDate = new Date(ev.start_time);
        const todayDate = new Date();
        const isTomorrow = zagrebDate(eventDate) !== zagrebDate(todayDate);
        const teamLabel = ev.is_local_team
          ? t(isTomorrow ? 'happening.tomorrowPlays' : 'happening.todayPlays')
          : ev.team_tag === 'hajduk'
            ? t(isTomorrow ? 'happening.tomorrowPlaysHajduk' : 'happening.todayPlaysHajduk')
            : ev.team_tag === 'croatia_football' || ev.team_tag === 'croatia_nt'
              ? t(isTomorrow ? 'happening.tomorrowPlaysCroatia' : 'happening.todayPlaysCroatia')
              : t(isTomorrow ? 'happening.tomorrowMatchGeneric' : 'happening.todayMatchGeneric');
        candidates.push({
          icon: Trophy,
          iconColor: 'text-[hsl(var(--status-warning))]',
          label: `${emoji} ${isF1 ? t('happening.nextRace') : teamLabel}`,
          answer: `${ev.home_team} – ${ev.away_team} ${t('happening.at')} ${new Date(ev.start_time).toLocaleTimeString('hr-HR', { timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit' })}`,
          action: () => ev.link_url ? window.open(ev.link_url, '_blank') : window.open('https://www.sofascore.com/', '_blank'),
          priority: 116,
          isActionable: true,
        });
      } else if (tier === 'next') {
        const date = new Date(ev.start_time);
        const dayStr = date.toLocaleDateString('hr-HR', { timeZone: 'Europe/Zagreb', weekday: 'short', day: 'numeric', month: 'short' });
        const timeStr = date.toLocaleTimeString('hr-HR', { timeZone: 'Europe/Zagreb', hour: '2-digit', minute: '2-digit' });
        candidates.push({
          icon: Trophy,
          iconColor: 'text-muted-foreground',
          label: `${emoji} ${t('happening.nextMatch')}`,
          answer: `${ev.home_team} – ${ev.away_team} · ${dayStr} ${timeStr}`,
          action: () => {},
          priority: 50,
          isActionable: false,
        });
      } else if (tier === 'last') {
        candidates.push({
          icon: Trophy,
          iconColor: 'text-[hsl(var(--status-open))]',
          label: `${emoji} ${t('happening.lastResult')}`,
          answer: `${ev.home_team} ${ev.home_score ?? 0}:${ev.away_score ?? 0} ${ev.away_team}`,
          action: () => {},
          priority: 40,
          isActionable: false,
        });
      }
    }
  } else if (apiDown) {
    // API is down, no sport data at all
    candidates.push({
      icon: WifiOff,
      iconColor: 'text-muted-foreground',
      label: `⚽ ${t('happening.autoUpdateDown')}`,
      answer: t('happening.apiUnavailable'),
      action: () => {},
      priority: 15,
      isActionable: false,
    });
  }


  if (emergencyContact) {
    candidates.push({
      icon: ShieldAlert, iconColor: 'text-destructive',
      label: t('now.emergencyMedical'),
      answer: `${emergencyContact.name} — ${emergencyContact.phone}`,
      action: () => navigate('/emergency'),
      priority: 50 + getModePriorityBoost(mode, 'emergency'),
      isActionable: true,
    });
  }

  if (dutyPharmacy) {
    const pharmacyLabel = `${dutyPharmacy.name}${dutyPharmacy.notes ? ` — ${dutyPharmacy.notes}` : ''}`;
    candidates.push({
      icon: Pill, iconColor: 'text-[hsl(var(--status-open))]',
      label: t('now.pharmacy'),
      answer: pharmacyLabel,
      action: () => {
        if (dutyPharmacy.phone) window.open(`tel:${dutyPharmacy.phone}`);
        else navigate('/category/pharmacy?open=1');
      },
      priority: (mode === 'night' ? 105 : 80) + getModePriorityBoost(mode, 'pharmacy'),
      isActionable: true,
    });
  }

  // ── Movement ──

  if (taxiContact) {
    candidates.push({
      icon: Phone, iconColor: 'text-accent',
      label: t('now.taxi'),
      answer: t('now.taxiGoogleSearch'),
      action: () => window.open('https://www.google.com/search?q=taxi+zadar', '_blank'),
      priority: (isEveningOrNight(hour) ? 75 : 40) + getModePriorityBoost(mode, 'taxi'),
      isActionable: true,
    });
  }

  if (open247Place) {
    candidates.push({
      icon: Fuel, iconColor: 'text-accent',
      label: t('now.open247'),
      answer: open247Place.name,
      action: () => {
        if (open247Place.maps_url) window.open(open247Place.maps_url, '_blank');
      },
      priority: (isEveningOrNight(hour) ? 70 : 50) + getModePriorityBoost(mode, 'open247'),
      isActionable: true,
    });
  }

  // ── Transport (mode-aware) ──

  if (!ferryLoading) {
    if (isToday && ferry) {
      const isLate = hour >= 18;
      const cardType = isLate ? 'lastTransport' : 'transport';
      candidates.push({
        icon: Ship, iconColor: isLate ? 'text-orange-400' : 'text-accent',
        label: isLate ? t('now.lastFerry') : t('now.nextFerry'),
        answer: `${ferry.destination || ferry.route} — ${formatTime(ferry.departure_time)} (${getTimeRemaining(ferry.departure_time)})`,
        action: () => navigate('/transport'),
        priority: 70 + getModePriorityBoost(mode, cardType),
        isActionable: true,
      });
    } else if (firstFerry) {
      candidates.push({
        icon: Ship, iconColor: 'text-accent',
        label: t('now.firstFerry'),
        answer: `${firstFerry.destination || firstFerry.route} — ${formatTime(firstFerry.departure_time)}`,
        action: () => navigate('/transport'),
        priority: 60 + getModePriorityBoost(mode, 'transport'),
        isActionable: true,
      });
    }
  }

  // ── City navigation ──

  candidates.push({
    icon: Car,
    iconColor: parkingStatus === 'free' ? 'text-[hsl(var(--status-open))]' : 'text-primary',
    label: t('now.parking'),
    answer: parkingStatus === 'free' ? t('now.parkingFree') : t('now.parkingPaid'),
    action: () => navigate('/parking'),
    priority: 50 + getModePriorityBoost(mode, 'parking'),
    isActionable: true,
  });

  const crowdLevel = hour < 9 || hour >= 22 ? t('now.oldTownQuiet') : t('now.oldTownBusy');
  candidates.push({
    icon: MapPin, iconColor: 'text-[hsl(var(--status-open))]',
    label: t('now.oldTown'), answer: crowdLevel,
    action: () => {}, priority: (hour >= 8 && hour < 20) ? 50 : 20,
    isActionable: false,
  });

  // ── Mode-specific contextual cards ──

  // Morning: bakeries & cafes
  if (mode === 'morning') {
    candidates.push({
      icon: Coffee, iconColor: 'text-orange-400',
      label: t('mode.morningCafe'),
      answer: t('mode.morningCafeAnswer'),
      action: () => navigate('/category/cafes?open=1'),
      priority: 75 + getModePriorityBoost(mode, 'cafe'),
      isActionable: true,
    });
  }

  // Day: shops & institutions
  if (mode === 'day') {
    candidates.push({
      icon: ShoppingBag, iconColor: 'text-accent',
      label: t('mode.shopsOpen'),
      answer: t('mode.shopsOpenAnswer'),
      action: () => navigate('/category/shops?open=1'),
      priority: 55 + getModePriorityBoost(mode, 'shops'),
      isActionable: true,
    });
    candidates.push({
      icon: Landmark, iconColor: 'text-primary',
      label: t('mode.institutions'),
      answer: t('mode.institutionsAnswer'),
      action: () => navigate('/public-services'),
      priority: 50 + getModePriorityBoost(mode, 'institutions'),
      isActionable: true,
    });
  }

  // Evening: restaurants & cinema
  if (mode === 'evening') {
    candidates.push({
      icon: UtensilsCrossed, iconColor: 'text-orange-400',
      label: t('mode.restaurants'),
      answer: t('mode.restaurantsAnswer'),
      action: () => navigate('/category/restaurants?open=1'),
      priority: 75 + getModePriorityBoost(mode, 'restaurants'),
      isActionable: true,
    });
    candidates.push({
      icon: Film, iconColor: 'text-accent',
      label: t('mode.cinemaTonight'),
      answer: t('mode.cinemaTonightAnswer'),
      action: () => navigate('/cinema'),
      priority: 70 + getModePriorityBoost(mode, 'cinema'),
      isActionable: true,
    });
  }

  // Bad weather: indoor recommendation
  if (mode === 'bad_weather') {
    candidates.push({
      icon: Film, iconColor: 'text-accent',
      label: t('mode.indoorActivity'),
      answer: t('mode.indoorActivityAnswer'),
      action: () => navigate('/cinema'),
      priority: 80 + getModePriorityBoost(mode, 'indoor'),
      isActionable: true,
    });
  }

  // ── Informational ──

  if (weather) {
    candidates.push({
      icon: weather.weatherCode > 60 ? CloudRain : (hour < 12 ? Sunrise : Sunset),
      iconColor: 'text-accent',
      label: t('now.weatherAdvice'),
      answer: getWeatherAdvice(weather.weatherCode, weather.tempC, weather.windKmh, t),
      action: () => {}, 
      priority: 30 + getModePriorityBoost(mode, 'weatherAdvice'),
      isActionable: false,
    });
  }

  if (weather && hour >= 14 && hour < 21) {
    candidates.push({
      icon: Sunset, iconColor: 'text-orange-400',
      label: t('now.sunset'), answer: `🌅 ${weather.sunset}`,
      action: () => {}, priority: 35, isActionable: false,
    });
  }

  // ── Fallbacks (guaranteed fill to 4) ──
  const fallbacks: NowCard[] = [
    {
      icon: ShieldAlert, iconColor: 'text-destructive',
      label: t('now.emergencyMedical'),
      answer: emergencyContact ? `${emergencyContact.name} — ${emergencyContact.phone}` : '194',
      action: () => navigate('/emergency'),
      priority: 110, isActionable: true,
    },
    {
      icon: Pill, iconColor: 'text-muted-foreground',
      label: t('now.pharmacy'),
      answer: dutyPharmacy ? `${dutyPharmacy.name}` : t('now.pharmacyNoData'),
      action: () => navigate('/category/pharmacy?open=1'),
      priority: 100, isActionable: true,
    },
    {
      icon: Phone, iconColor: 'text-accent',
      label: t('now.taxi'),
      answer: t('now.taxiGoogleSearch'),
      action: () => window.open('https://www.google.com/search?q=taxi+zadar', '_blank'),
      priority: 90, isActionable: true,
    },
    {
      icon: Fuel, iconColor: 'text-accent',
      label: t('now.open247'),
      answer: open247Place?.name || t('now.gasStation'),
      action: () => { if (open247Place?.maps_url) window.open(open247Place.maps_url, '_blank'); },
      priority: 80, isActionable: true,
    },
  ];

  const topCards = selectTopCards(candidates, fallbacks, hour);

  return (
    <div>
      {appMode === 'normal' && (
        <h2 className="text-sm font-bold text-foreground mb-2 uppercase tracking-wide">
          {t('now.title')}
        </h2>
      )}
      <div className="grid grid-cols-2 gap-2">
        {topCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <button
              key={i}
              onClick={card.action}
              disabled={!card.isActionable}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border hover:border-accent/40 transition-colors text-left"
            >
              <div className="p-1.5 rounded-lg bg-muted/50 shrink-0">
                <Icon className={`h-4 w-4 ${card.iconColor}`} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{card.label}</p>
                <p className="text-xs font-semibold text-foreground mt-0.5 leading-tight">{card.answer}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
