// Node 24. Export only public guide data. Source-specific layer labels are retained.
import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { venueMarker } from '../../src/data/events/markers.ts';
import { trips } from '../../src/data/guides/trips.ts';
import { tripPoints } from '../../src/data/guides/tripsPoints.ts';
import { lunches } from '../../src/data/guides/marenda.ts';
import lunchPoints from '../../src/data/guides/lunchPoints.json' with {type:'json'};
import entries from '../../src/data/events/calendar.json' with {type:'json'};
const work=process.argv[2];
const rows=JSON.parse(await readFile(join(work,'review.json'),'utf8')).filter(v=>v.group!=='event');
function add(id,group,name,address,point,source,dir=false){
  const coords=point?.slice(0,2);
  if(coords && (!coords.every(Number.isFinite)||coords[0]<42||coords[0]>47||coords[1]<12||coords[1]>20))throw Error(id);
  const target=coords?.join(',') || (group==='izlet' ? [name,address,'Hrvatska'].join(', ') : '');
  const link=target ? 'https://www.google.com/maps/' + (dir?'dir/?api=1&destination=':'search/?api=1&query=') + encodeURIComponent(target) : '';
  rows.push({id,group,name,address,mode:dir?'access':coords?'marker':target?'search-only':'description',ref:coords,link,source});
}
for(const v of entries)add(v.id,'event',v.title,[v.venue,v.location].filter(Boolean).join(', '),v.coords||venueMarker(v),v.url);
for(const p of trips)p.stops.forEach(([name,place],i)=>{
  const point=tripPoints[name+', '+place];
  const ref=point?.[2];
  const source=ref?.startsWith('https:')?ref:ref?.startsWith('DGU/')?'https://geoportal.dgu.hr/services/atom/ad/xml':ref?'https://www.openstreetmap.org/'+ref:p.sources[0][1];
  add(p.slug+'-'+i,'izlet',name,place,point,source,!i && !!point?.[3]);
});
for(const p of lunches){
  const m=lunchPoints.find(v=>v.slug===p.slug && v.address===p.address);
  if(!m)throw Error(p.slug);
  add(p.slug,'marenda',p.name,p.address,[m.lat,m.lng],m.source);
}
await writeFile(join(work,'public-places.json'),JSON.stringify(rows,null,2));
console.log('Public items',rows.length,'with link',rows.filter(x=>x.link).length,'unique links',new Set(rows.filter(x=>x.link).map(x=>x.link)).size);
const results=JSON.parse(await readFile(join(work,'maps-status.json'),'utf8').catch(()=>'{}'));
const protect=v=>'"'+(/^[\s]*[=@+\-]/.test(String(v))?"'":'')+String(v??'').replaceAll('"','""')+'"';
const columns=['Oznaka','Skupina','Naziv','Adresa ili mjesto','Vrsta provjere','Odredište','Prethodna točka','Razlika u metrima','Povezani zapis','Izvor','Karta','HTTP'];
const values=rows.map(r=>[r.id,r.group,r.name,r.address,r.mode,r.ref,r.old,r.distance,r.alias,r.source,r.link,results[r.link]]);
const csv=[columns,...values].map(line=>line.map(protect).join(';')).join('\r\n');
await writeFile(join(work,'public-places.csv'),'\ufeff'+csv+'\r\n');
console.log('Verified HTTP',values.filter(r=>r[11]===200).length);
