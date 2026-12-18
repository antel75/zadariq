import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ChevronDown, Crosshair, List, LoaderCircle, Map, Search, X } from 'lucide-react';
import type { Map as LeafletMap } from 'leaflet';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { PageSEO } from '@/components/PageSEO';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { RadarList } from '@/components/radar/RadarList';
import { addDays, upcomingSunday, validSunday, zagrebDate } from '@/lib/radar/calendar';
const RadarMap = lazy(() => import('@/components/radar/RadarMap').then(m => ({ default: m.RadarMap })));
import { RadarSheet, SheetSnap } from '@/components/radar/RadarSheet';
import { LayerChips } from '@/components/radar/LayerChips';
import { getLayer, loadStoredLayers, storeLayers } from '@/lib/radar';
import { RadarPin } from '@/lib/radar/types';
import { isOpen } from '@/components/radar/placeDisplay';
import '@/components/radar/Radar.css';

function getDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function CityRadar() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();

  const previewParam = searchParams.get('preview');
  const layerParam = searchParams.get('layer');
  const editMode = !!previewParam && isAdmin;

  const [now, setNow] = useState(() => new Date());
  const [chosenSunday, setChosenSunday] = useState<string | null>(null);
  const firstSunday = upcomingSunday(now);
  const sundayDate = validSunday(previewParam)
    ? previewParam
    : chosenSunday && chosenSunday >= firstSunday ? chosenSunday : firstSunday;
  const dayState = { sundayDate, isLiveSunday: !previewParam && sundayDate === zagrebDate(now) };
  const [view, setView] = useState<'list' | 'map'>(previewParam ? 'map' : 'list');
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // A link in the site menu can change the layer without unmounting this page.
  const [chosenLayers, setChosenLayers] = useState(loadStoredLayers);
  const activeLayers = useMemo(() =>
    layerParam && getLayer(layerParam) ? [layerParam] : chosenLayers,
    [layerParam, chosenLayers],
  );
  const hasSunday = activeLayers.includes('sunday');
  const sundayOnly = hasSunday && activeLayers.length === 1;
  const planned = hasSunday && !dayState.isLiveSunday;
  const showOpenFilter = !(sundayOnly && planned);
  const filterOpen = showOpenFilter && onlyOpen;
  // Keep the list in place during the minute refresh, but never mix dates or layer selections.
  const selection = [sundayDate, dayState.isLiveSunday, ...activeLayers].join('/');
  const [result, setResult] = useState<{
    selection: string;
    layers: Record<string, RadarPin[]>;
    failed: string[];
  } | null>(null);
  const loading = result?.selection !== selection;
  const pinsByLayer = loading ? null : result.layers;
  const failedLayers = loading ? [] : result.failed;
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState<SheetSnap>('peek');
  const mapInstance = useRef<LeafletMap | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (layerParam) {
      setOnlyOpen(false);
      setQuery('');
      setSelectedId(null);
      setSnap('peek');
    }
  }, [layerParam]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.error(isEn ? 'Location is unavailable in this browser.' : 'Lokacija nije dostupna u ovom pregledniku.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => { setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false); },
      () => { setLocating(false); toast.error(isEn ? 'Location unavailable. You can still search by address.' : 'Lokacija nije dostupna. I dalje možeš pretraživati po adresi.'); },
      { maximumAge: 60000, timeout: 8000 }
    );
  };

  // Load active layers
  useEffect(() => {
    let cancelled = false;
    const ctx = { sundayDate: dayState.sundayDate, isLiveSunday: dayState.isLiveSunday };
    const failed: string[] = [];
    Promise.all(
      activeLayers.map(async id => {
        const layer = getLayer(id);
        if (!layer) return [id, [] as RadarPin[]] as const;
        try {
          return [id, await layer.load(ctx)] as const;
        } catch {
          failed.push(id);
          return [id, [] as RadarPin[]] as const;
        }
      })
    ).then(results => {
      if (cancelled) return;
      const next: Record<string, RadarPin[]> = {};
      results.forEach(([id, pins]) => { next[id] = pins; });
      setResult({ selection, layers: next, failed });
    });
    return () => { cancelled = true; };
  }, [activeLayers, dayState.sundayDate, dayState.isLiveSunday, now, refresh, selection]);

  const pins = useMemo(() => {
    if (!pinsByLayer) return [];
    const bySource = new globalThis.Map<string, RadarPin>();
    activeLayers.flatMap(id => pinsByLayer[id] || []).forEach(pin => {
      const previous = bySource.get(pin.sourceId);
      if (!previous || (pin.layerId === 'sunday' && dayState.isLiveSunday) || pin.status === 'duty') bySource.set(pin.sourceId, pin);
    });
    const term = query.toLocaleLowerCase().trim();
    const all = [...bySource.values()].filter(pin =>
      (!term || `${pin.name} ${pin.address}`.toLocaleLowerCase().includes(term)) &&
      (!filterOpen || isOpen(pin))
    );
    const withDistance = all.map(p =>
      userLocation && p.lat != null && p.lng != null
        ? { ...p, distance: getDistance(userLocation.lat, userLocation.lng, p.lat, p.lng) }
        : p
    );
    return withDistance.sort((a, b) => {
      const rank = (p: RadarPin) => isOpen(p) ? 0 : p.status === 'unknown' ? 1 : 2;
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      if (a.distance != null && b.distance != null) return a.distance - b.distance;
      if (a.distance != null) return -1;
      if (b.distance != null) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [activeLayers, pinsByLayer, userLocation, query, filterOpen, dayState.isLiveSunday]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    Object.entries(pinsByLayer || {}).forEach(([id, list]) => { c[id] = list.length; });
    return c;
  }, [pinsByLayer]);

  const openCount = pins.filter(isOpen).length;

  const toggleLayer = (id: string) => {
    const next = activeLayers.includes(id) ? activeLayers.filter(x => x !== id) : [...activeLayers, id];
    setChosenLayers(next);
    if (next.length === 1 && next[0] === 'sunday') setOnlyOpen(false);
    storeLayers(next);
    if (layerParam) {
      const params = new URLSearchParams(searchParams);
      params.delete('layer');
      setSearchParams(params, { replace: true });
    }
  };

  const onMapReady = useCallback((map: LeafletMap | null) => { mapInstance.current = map; }, []);

  const handleSelect = useCallback((pin: RadarPin) => {
    setSelectedId(pin.id);
    setSnap(prev => (prev === 'peek' ? 'half' : prev));
  }, []);

  const handlePinMoved = useCallback(async (pin: RadarPin, lat: number, lng: number) => {
    if (!pin.draggableId) {
      toast.error(`${pin.name}: nije custom mjesto (ne mogu spremiti)`);
      return;
    }
    setResult(prev => {
      if (!prev) return prev;
      const layers: Record<string, RadarPin[]> = {};
      Object.entries(prev.layers).forEach(([id, list]) => {
        layers[id] = list.map(p => (p.id === pin.id ? { ...p, lat, lng } : p));
      });
      return { ...prev, layers };
    });
    const { error } = await supabase.from('pending_places').update({ lat, lng }).eq('id', pin.draggableId);
    if (error) toast.error(`Greška: ${error.message}`);
    else toast.success(`✓ ${pin.name}: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
  }, []);

  const title = sundayOnly ? 'Sunday Radar' : isEn ? 'Zadar Radar' : 'Radar Zadar';
  const sundayLabel = new Date(`${sundayDate}T12:00Z`).toLocaleDateString(isEn ? 'en-GB' : 'hr-HR', {
    timeZone: 'Europe/Zagreb', weekday: 'short', day: 'numeric', month: 'short',
  });
  const allFailed = activeLayers.length > 0 && activeLayers.every(id => failedLayers.includes(id));
  const mapView = view === 'map';

  return (
    <main className="rd-app iq-wrap" data-view={view} lang={isEn ? 'en' : 'hr'}>
      <PageSEO
        title={`${title} | ZadarIQ`}
        description={isEn
          ? 'Check Sunday schedules, pharmacies, fuel and parking in Zadar on the map or in a list.'
          : 'Pronađi otvorena mjesta u Zadru. Radne nedjelje, ljekarne, gorivo i parking u preglednom popisu ili na karti.'}
        path="/radar"
      />

      <div className="rd-title">
        <h1>{title}<span aria-hidden>.</span></h1>
        <div className="rd-switch" role="group" aria-label={isEn ? 'Display' : 'Prikaz'}>
          <button onClick={() => setView('list')} aria-pressed={!mapView} aria-label={isEn ? 'List' : 'Popis'}>
            <List size={18} aria-hidden /><span>{isEn ? 'List' : 'Popis'}</span>
          </button>
          <button onClick={() => setView('map')} aria-pressed={mapView} aria-label={isEn ? 'Map' : 'Karta'}>
            <Map size={18} aria-hidden /><span>{isEn ? 'Map' : 'Karta'}</span>
          </button>
        </div>
      </div>
      {!mapView && (
        <p className="rd-intro">
          {sundayOnly
            ? (isEn ? 'Choose a Sunday to check shop hours in Zadar.' : 'Odaberi nedjelju i provjeri radno vrijeme trgovina u Zadru.')
            : (isEn ? 'Find a place, check its hours and get directions.' : 'Pronađi mjesto, provjeri radno vrijeme i kreni.')}
        </p>
      )}

      <div className="rd-tools">
        <div className="rd-search">
          <Search size={20} aria-hidden />
          <input
            aria-label={isEn ? 'Search name or address' : 'Pretraži naziv ili adresu'}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={isEn ? 'Name, street, neighbourhood…' : 'Naziv, ulica, kvart…'}
          />
          {query && <button aria-label={isEn ? 'Clear search' : 'Obriši pretragu'} onClick={() => setQuery('')}>
            <X size={19} aria-hidden />
          </button>}
        </div>
        {hasSunday && (
          <label className="rd-date">
            <CalendarDays size={18} aria-hidden />
            <select
              aria-label={isEn ? 'Sunday date' : 'Datum nedjelje'}
              value={sundayDate}
              disabled={!!previewParam}
              onChange={e => { setChosenSunday(e.target.value); setOnlyOpen(false); }}
            >
              {[...new Set([sundayDate, ...Array.from({ length: 4 }, (_, i) => addDays(firstSunday, i * 7))])]
                .sort().map(date => (
                  <option key={date} value={date}>
                    {new Date(`${date}T12:00:00Z`).toLocaleDateString(isEn ? 'en-GB' : 'hr-HR', {
                      timeZone: 'Europe/Zagreb', day: 'numeric', month: 'long', year: 'numeric',
                    })}
                  </option>
                ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </label>
        )}
        <button className="rd-action rd-location" onClick={requestLocation} disabled={locating}>
          {locating ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Crosshair size={18} aria-hidden />}
          <span>
            {locating
              ? (isEn ? 'Locating…' : 'Tražim lokaciju…')
              : userLocation
                ? (isEn ? 'Update location' : 'Osvježi lokaciju')
                : (isEn ? 'Near me' : 'U mojoj blizini')}
          </span>
        </button>
      </div>
      <LayerChips active={activeLayers} counts={counts} isEn={isEn} onToggle={toggleLayer} />

      {previewParam && (
        <p className="rd-alert">
          {isEn ? 'Preview' : 'Pregled'} <strong>{previewParam}</strong> · {editMode
            ? (isEn ? 'Dragged pins save automatically.' : 'Pomicanje oznake automatski se sprema.')
            : (isEn ? 'Sign in as an admin to edit.' : 'Za uređivanje se prijavi kao administrator.')}
        </p>
      )}
      {!loading && failedLayers.length > 0 && (
        <div role="alert" className="rd-alert">
          {isEn ? 'Could not load ' : 'Ne mogu učitati '}
          {failedLayers.map(id => getLayer(id)?.label[isEn ? 'en' : 'hr']).join(', ')}.
          {' '}<button onClick={() => { setResult(null); setRefresh(n => n + 1); }}>{isEn ? 'Try again' : 'Pokušaj ponovno'}</button>
        </div>
      )}

      {!allFailed && (
        <div className="rd-results">
          <p aria-live="polite">
            {loading ? (isEn ? 'Loading…' : 'Učitavanje…') : (
              <>
                <strong>{isEn ? 'Results' : 'Rezultati'} <span>{pins.length}</span></strong>
                {(!sundayOnly || dayState.isLiveSunday) && <span className="rd-total">{openCount} {isEn ? 'open now' : 'otvoreno sada'}</span>}
              </>
            )}
          </p>
          {showOpenFilter && (
            <label>
              <input type="checkbox" checked={filterOpen} onChange={e => setOnlyOpen(e.target.checked)} />
              <span aria-hidden />
              {isEn ? 'Open now only' : 'Samo otvoreno sada'}
            </label>
          )}
        </div>
      )}

      {!mapView ? (
        !allFailed && <>
          <RadarList
            pins={pins}
            isEn={isEn}
            loading={loading}
            planned={planned}
            sundayDate={hasSunday ? sundayLabel : undefined}
            onClear={query || filterOpen ? () => { setQuery(''); setOnlyOpen(false); } : undefined}
          />
          {pins.length > 0 && <p className="rd-note rd-footnote">
            {isEn
              ? 'Hours and availability follow published data. Check with the venue before travelling.'
              : 'Prikazujemo objavljene rasporede i statuse. Prije polaska provjeri kod objekta.'}
          </p>}
        </>
      ) : (
        <div className="rd-map" data-snap={snap}>
          <Suspense fallback={<p role="status" className="rd-empty">{isEn ? 'Loading map…' : 'Učitavam kartu…'}</p>}>
            <RadarMap
              pins={pins}
              userLocation={userLocation}
              selectedId={selectedId}
              isEn={isEn}
              planned={planned}
              editMode={editMode}
              onSelect={handleSelect}
              onPinMoved={handlePinMoved}
              onMapReady={onMapReady}
            />
          </Suspense>
          {userLocation && snap !== 'full' && (
            <button
              onClick={() => mapInstance.current?.setView([userLocation.lat, userLocation.lng], 15, { animate: true })}
              className="rd-recenter"
              aria-label={isEn ? 'Center on me' : 'Centriraj na mene'}
            >
              <Crosshair size={20} aria-hidden />
            </button>
          )}
          <RadarSheet
            pins={pins}
            snap={snap}
            selectedId={selectedId}
            isEn={isEn}
            planned={planned}
            loading={loading}
            onSnapChange={setSnap}
            onSelect={handleSelect}
          />
        </div>
      )}
    </main>
  );
}
