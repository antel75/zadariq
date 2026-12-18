import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Navigation, Phone } from 'lucide-react';
import type { RadarPin } from '@/lib/radar/types';
import { LayerIcon } from './LayerChips';
import { directions, distanceLabel, phoneLink, pinInfo, pinLabel } from './placeDisplay';

export type SheetSnap = 'peek' | 'half' | 'full';

interface Props {
  pins: RadarPin[];
  snap: SheetSnap;
  selectedId: string | null;
  isEn: boolean;
  planned: boolean;
  loading: boolean;
  onSnapChange: (snap: SheetSnap) => void;
  onSelect: (pin: RadarPin) => void;
}

export function RadarSheet({ pins, snap, selectedId, isEn, planned, loading, onSnapChange, onSelect }: Props) {
  const startY = useRef<number | null>(null);
  const dragged = useRef(false);
  const selectedRow = useRef<HTMLDivElement>(null);

  // Show the selected result inside the sheet without scrolling the surrounding page.
  useEffect(() => {
    const row = selectedRow.current;
    if (row && row.parentElement) row.parentElement.scrollTop = row.offsetTop;
  }, [selectedId]);

  function finishGesture(e: React.PointerEvent) {
    if (startY.current == null) return;
    const dy = e.clientY - startY.current;
    startY.current = null;
    if (Math.abs(dy) < 24) return;
    dragged.current = true;
    const order: SheetSnap[] = ['peek', 'half', 'full'];
    onSnapChange(order[Math.min(2, Math.max(0, order.indexOf(snap) + (dy < 0 ? 1 : -1)))]);
  }

  return (
    <div className="rd-sheet" data-snap={snap}>
      <button
        className="rd-grab"
        aria-expanded={snap !== 'peek'}
        aria-controls="rd-map-list"
        onClick={e => {
          if (!dragged.current || e.detail === 0) onSnapChange(snap === 'peek' ? 'half' : snap === 'half' ? 'full' : 'peek');
          dragged.current = false;
        }}
        onPointerDown={e => {
          dragged.current = false;
          startY.current = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={finishGesture}
        onPointerCancel={() => { startY.current = null; }}
      >
        {loading
          ? (isEn ? 'Loading…' : 'Učitavanje…')
          : <>{isEn ? 'Results' : 'Rezultati'} <strong>{pins.length}</strong></>}
        {snap === 'full' ? <ChevronDown size={18} aria-hidden /> : <ChevronUp size={18} aria-hidden />}
      </button>
      <div id="rd-map-list" >
        {!loading && pins.length === 0 && (
          <p className="rd-empty">
            {isEn ? 'No places for the selected filters.' : 'Nema mjesta za odabrane filtre.'}
          </p>
        )}
        {pins.map(pin => {
          const selected = selectedId === pin.id;
          const destination = directions(pin);
          const phone = phoneLink(pin);
          return (
            <div key={pin.id} ref={selected ? selectedRow : null} data-selected={selected} className="rd-row">
              <button onClick={() => onSelect(pin)} aria-pressed={selected}>
                <LayerIcon id={pin.layerId} size={20} />
                <span>
                  <strong>{pin.name}</strong>
                  {pin.address && <span>{pin.address}</span>}
                  {pin.lat == null && <span>{isEn ? 'Address only' : 'Samo adresa'}</span>}
                  <span>{pinLabel(pin, isEn, planned)} · {pinInfo(pin, isEn)}
                    {pin.distance != null && <> · {distanceLabel(pin.distance, isEn)}</>}
                  </span>
                </span>
              </button>
              {phone && <a href={phone} aria-label={(isEn ? 'Call ' : 'Nazovi ') + pin.name}>
                <Phone size={16} aria-hidden />
              </a>}
              {destination && <a
                href={destination}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={!destination.includes('/dir/') ? (isEn ? 'Find address ' : 'Pronađi adresu ')+pin.name : (isEn ? 'Directions to ' : 'Odvedi me do ') + pin.name}
              >
                <Navigation size={17} aria-hidden />
              </a>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
