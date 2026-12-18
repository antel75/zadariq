import { CircleParking, Clock3, Fuel, MapPin, Pill, PlugZap, ShoppingBag, type LucideIcon } from 'lucide-react';
import { RADAR_LAYERS } from '@/lib/radar';

const icons: Record<string, LucideIcon> = {
  'open-now': Clock3,
  sunday: ShoppingBag,
  pharmacy: Pill,
  gas: Fuel,
  ev: PlugZap,
  parking: CircleParking,
};

export function LayerIcon({ id, size = 17 }: { id: string; size?: number }) {
  const Icon = icons[id] ?? MapPin;
  return <Icon size={size} aria-hidden />;
}

interface Props {
  active: string[];
  counts: Record<string, number>;
  isEn: boolean;
  onToggle: (id: string) => void;
}

export function LayerChips({ active, counts, isEn, onToggle }: Props) {
  return (
    <div className="rd-filters" role="group" aria-label={isEn ? 'Categories' : 'Kategorije'}>
      {RADAR_LAYERS.map(layer => {
        const on = active.includes(layer.id);
        const count = counts[layer.id];
        return (
          <button key={layer.id} aria-pressed={on} onClick={() => onToggle(layer.id)}>
            <LayerIcon id={layer.id} />
            {isEn ? layer.label.en : layer.label.hr}
            {on && count != null && <span>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
