import { useEffect, useRef, useState } from 'react';
import type { LayerGroup, Map as LeafletMap, Marker } from 'leaflet';
import type { RadarPin } from '@/lib/radar/types';
import { pinLabel } from './placeDisplay';

interface Props {
  pins: RadarPin[];
  userLocation: { lat: number; lng: number } | null;
  selectedId: string | null;
  isEn: boolean;
  planned: boolean;
  editMode?: boolean;
  onSelect: (pin: RadarPin) => void;
  onPinMoved?: (pin: RadarPin, lat: number, lng: number) => void;
  onMapReady: (map: LeafletMap | null) => void;
}

type Cluster = LayerGroup & {
  zoomToShowLayer: (marker: Marker, ready: () => void) => void;
};

type Leaflet = typeof import('leaflet') & {
  markerClusterGroup: (options: {
    showCoverageOnHover: boolean;
    maxClusterRadius: number;
    spiderfyOnMaxZoom: boolean;
  }) => Cluster;
};

function loaded(lib: typeof import('leaflet') | undefined): lib is Leaflet {
  return !!lib && typeof Reflect.get(lib, 'markerClusterGroup') === 'function';
}
const ZADAR_CENTER = { lat: 44.1194, lng: 15.2314 };
const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
const CLUSTERS = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/';

function script(src: string) {
  return new Promise<void>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = src;
    element.onload = () => resolve();
    element.onerror = reject;
    document.head.appendChild(element);
  });
}

// Share in-flight requests when a user quickly switches between list and map.
let pending: Promise<Leaflet> | undefined;
async function loadLeaflet(): Promise<Leaflet> {
  for (const href of [LEAFLET + 'leaflet.css', CLUSTERS + 'MarkerCluster.css']) {
    if (document.querySelector(`link[href="${href}"]`)) continue;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }
  if (!window.L) await script(LEAFLET + 'leaflet.js');
  if (!loaded(window.L)) await script(CLUSTERS + 'leaflet.markercluster.js');
  const lib = window.L;
  if (!loaded(lib)) throw new Error('Leaflet unavailable');
  return lib;
}

export function RadarMap({
  pins, userLocation, selectedId, isEn, planned, editMode, onSelect, onPinMoved, onMapReady,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const clusterRef = useRef<Cluster | null>(null);
  const markerIndex = useRef(new Map<string, Marker>());
  const userMarker = useRef<Marker | null>(null);
  const [leaflet, setLeaflet] = useState<Leaflet | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    pending ??= loadLeaflet();
    pending.then(lib => {
      if (!cancelled) setLeaflet(lib);
    }).catch(() => {
      pending = undefined;
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!leaflet || !containerRef.current) return;
    const map = leaflet.map(containerRef.current, { zoomControl: false }).setView(ZADAR_CENTER, 14);
    leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.attributionControl.setPosition('topleft');
    leaflet.control.zoom({ position: 'topright' }).addTo(map);
    mapRef.current = map;
    onMapReady(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      userMarker.current = null;
      onMapReady(null);
    };
  }, [leaflet, onMapReady]);

  useEffect(() => {
    if (!mapRef.current || !userLocation || !leaflet) return;
    if (userMarker.current) {
      userMarker.current.setLatLng(userLocation);
    } else {
      const icon = leaflet.divIcon({ iconSize: [18, 18], className: 'rd-user-pin' });
      userMarker.current = leaflet.marker(userLocation, { icon, zIndexOffset: 1000 }).addTo(mapRef.current);
    }
    mapRef.current.setView(userLocation, 14);
  }, [userLocation, leaflet]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !leaflet) return;
    if (clusterRef.current) map.removeLayer(clusterRef.current);
    const cluster = leaflet.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 45,
      spiderfyOnMaxZoom: true,
    });
    markerIndex.current.clear();

    for (const pin of pins) {
      if (pin.lat == null || pin.lng == null) continue;
      const draggable = !!(editMode && pin.draggableId);
      const state = planned && pin.layerId === 'sunday' ? 'scheduled' : pin.status;
      const icon = leaflet.divIcon({
        className: `rd-pin rd-pin-${state}${draggable ? ' rd-draggable' : ''}`,
        iconSize: [24, 24],
      });
      const marker = leaflet.marker([pin.lat, pin.lng], { icon, draggable, title: pin.name });
      marker.on('click', () => onSelect(pin));
      if (draggable && onPinMoved) {
        marker.on('dragend', () => {
          const { lat, lng } = marker.getLatLng();
          onPinMoved(pin, lat, lng);
        });
      }
      const tooltip = document.createElement('span');
      tooltip.textContent = pin.name + ' · ' + pinLabel(pin, isEn, planned);
      marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -14] });
      cluster.addLayer(marker);
      markerIndex.current.set(pin.id, marker);
    }
    cluster.addTo(map);
    clusterRef.current = cluster;
  }, [pins, leaflet, editMode, isEn, planned, onSelect, onPinMoved]);

  useEffect(() => {
    const map = mapRef.current;
    if (!selectedId || !map || !leaflet) return;
    const marker = markerIndex.current.get(selectedId);
    if (!marker) return;
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16), { animate: true });
    clusterRef.current?.zoomToShowLayer(marker, () => marker.openTooltip());
  }, [selectedId, leaflet]);

  return (
    <div className="rd-canvas">
      <div ref={containerRef} className="h-full w-full" />
      {!leaflet && (
        <p className="rd-map-message" role="status">
          {failed
            ? (isEn ? 'Map unavailable. Switch to the list to see places.' : 'Karta nije dostupna. Mjesta možeš pregledati u popisu.')
            : (isEn ? 'Loading map…' : 'Učitavanje karte…')}
        </p>
      )}
    </div>
  );
}
