import { supabase } from '@/integrations/supabase/client';
import type { RadarLayer } from '../types';
import { loadAllPlaces, placeToPin } from '../places';
import { normalized } from '@/lib/locations/navigation';
import { zagrebDate } from '../calendar';

export const pharmacyLayer: RadarLayer = {
  id:'pharmacy',label:{hr:'Ljekarne',en:'Pharmacies'},icon:'💊',color:'#0ea5e9',defaultOn:false,
  async load() {
    const today=zagrebDate();
    const [places,duty]=await Promise.all([
      loadAllPlaces(),
      supabase.from('duty_services').select('name,address,phone').eq('type','pharmacy')
        .eq('enabled',true).lte('valid_from',today).gte('valid_until',today),
    ]);
    if(duty.error) throw duty.error;
    return places.filter(p=>p.category==='pharmacy').map(p=>{
      const pin=placeToPin(p,'pharmacy');
      const dutyMatch=duty.data?.some(d=>normalized(d.name)===normalized(p.name) &&
        d.address && normalized(d.address)===normalized(p.address));
      if(dutyMatch) pin.status='duty';
      if(['ph1','ph2','ph3','ph4','ph5'].includes(p.id)) {
        pin.source='Ljekarna Zadar';
        pin.sourceUrl='https://ljekarna-zadar.hr/lokacije/';
      }
      return pin;
    });
  },
};
