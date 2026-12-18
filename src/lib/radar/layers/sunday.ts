import { supabase } from '@/integrations/supabase/client';
import { businesses } from '@/data/mockData';
import { loadSchedule } from '@/lib/sunday/load';
import { sundayStatus, sundayLocation } from '@/lib/sunday/schedule';
import type { RadarLayer, RadarPin } from '../types';

type Shop = { name: string; address: string; lat?: number | null; lng?: number | null };

async function approvedShops(ids: string[]) {
  const found = new Map<string, Shop>();
  if (!ids.length) return found;
  const { data, error } = await supabase.from('pending_places')
    .select('id,proposed_name,proposed_address')
    .eq('status', 'approved').in('id', ids);
  if (error) throw error;
  for (const shop of data || []) {
    // Unreviewed coordinates from the old automatic geocoder must not guide users to a wrong pin.
    found.set('ap_' + shop.id, { name: shop.proposed_name, address: shop.proposed_address || '' });
  }
  return found;
}

export const sundayLayer: RadarLayer = {
  id: 'sunday',
  label: { hr: 'Radna nedjelja', en: 'Sunday' },
  icon: '🛒',
  color: '#22c55e',
  defaultOn: false,
  async load(ctx) {
    const entries = await loadSchedule(ctx.sundayDate);
    const needsLookup = entries
      .filter(e => e.business_id.startsWith('ap_') && !sundayLocation(e.business_id))
      .map(e => e.business_id.slice(3));
    const places = await approvedShops(needsLookup).catch(error => {
      if (needsLookup.length === entries.length) throw error;
      return new Map<string, Shop>();
    });
    const pins: RadarPin[] = [];
    const at = new Date();
    for (const entry of entries) {
      const id = entry.business_id;
      const verified = sundayLocation(id);
      const info = verified || places.get(id) || businesses.find(b => b.id === id);
      if (!info) continue;
      const live = ctx.isLiveSunday && entry.evidence !== 'unconfirmed';
      pins.push({
        id: 'sunday:' + id, layerId: 'sunday', sourceId: id,
        name: info.address==='Zadarska ulica 24, Zadar' ? info.name+' · Murvica' : info.name, address: info.address,
        lat: info.lat ?? null, lng: info.lng ?? null,
        status: live ? sundayStatus(entry, at) : 'unknown',
        subtitle: entry.open_time && entry.close_time ? entry.open_time + '–' + entry.close_time : undefined,
        source: entry.source || 'ZadarIQ', sourceUrl: entry.source_url,
        fetchedAt: entry.fetched_at, sundayEvidence: entry.evidence,
        draggableId: !verified && id.startsWith('ap_') ? id.slice(3) : null,
      });
    }
    return pins;
  },
};
