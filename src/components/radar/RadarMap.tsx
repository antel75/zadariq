import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { RadarPin } from '@/lib/radar/types';
import { pinLabel } from './placeDisplay';
import { validPoint } from '@/lib/locations/navigation';
import { LocateFixed } from 'lucide-react';

interface Props {
  pins: RadarPin[];
  userLocation: { lat: number; lng: number } | null;
  selectedId: string | null;
  isEn: boolean;
  planned: boolean;
  editMode?: boolean;
  onSelect: (pin: RadarPin) => void;
  onPinMoved?: (pin: RadarPin, lat: number, lng: number) => void;
  onMapReady: (map: L.Map | null) => void;
}
const xy = (p: RadarPin): L.LatLngTuple => [p.lat!, p.lng!];

function frame(map: L.Map, pins: RadarPin[]) {
  const values = pins.filter(p => validPoint(p.lat,p.lng));
  if (values.length) map.fitBounds(values.map(xy), { padding: [35,35], maxZoom:16, animate:false });
}

export function RadarMap({ pins,userLocation,selectedId,isEn,planned,editMode,onSelect,onPinMoved,onMapReady }: Props) {
  const host=useRef<HTMLDivElement>(null);
  const [map,setMap]=useState<L.Map | null>(null);
  const [zoom,setZoom]=useState(14);
  const [failed,setFailed]=useState(false);
  const previousSet=useRef('');
  const selected=pins.find(pin=>pin.id===selectedId);

  useEffect(()=>{
    if (!host.current) return;
    const instance=L.map(host.current,{ zoomControl:false, maxZoom:19, minZoom:7, scrollWheelZoom:false })
      .setView([44.115,15.238],14);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    });
    let loaded=0,errors=0;
    tiles.on('tileload',()=>{loaded++;setFailed(false);});
    tiles.on('tileerror',()=>{errors++;if(errors>=3 && !loaded)setFailed(true);});
    tiles.on('loading',()=>{errors=loaded=0;});
    tiles.addTo(instance);
    L.control.zoom({position:'topright'}).addTo(instance);
    instance.on('zoomend',()=>setZoom(instance.getZoom()));
    setMap(instance);
    onMapReady(instance);
    const observer=new ResizeObserver(()=>instance.invalidateSize({pan:true,animate:false}));
    observer.observe(host.current);
    return ()=>{observer.disconnect();tiles.off();instance.remove();onMapReady(null);};
  },[onMapReady]);

  useEffect(()=>{
    if (!map) return;
    const signature=pins.map(p=>[p.id,p.lat,p.lng].join('/')).sort().join('|');
    if(signature!==previousSet.current && !selectedId && !editMode) frame(map,pins);
    previousSet.current=signature;
  },[map,pins,selectedId,editMode]);

  useEffect(()=>{
    if (!map || !userLocation) return;
    const marker=L.marker(userLocation,{icon:L.divIcon({iconSize:[18,18],className:'rd-user-pin'}),zIndexOffset:1000, title:isEn?'Your position':'Tvoja lokacija'}).addTo(map);
    if(validPoint(userLocation.lat,userLocation.lng))map.setView(userLocation,14);
    return ()=>{marker.remove();};
  },[map,userLocation,isEn]);

  useEffect(()=>{
    if(!map) return;
    const group=L.layerGroup().addTo(map);
    const clusters: {point:L.Point; members:RadarPin[]}[]=[];
    for(const pin of pins) {
      if(!validPoint(pin.lat,pin.lng)) continue;
      const point=map.project(xy(pin),zoom);
      const near=!editMode && clusters.find(c=>point.distanceTo(c.point)<39);
      if(near) near.members.push(pin);
      else clusters.push({point,members:[pin]});
    }
    for(const {members} of clusters) {
      const current=members.find(p=>p.id===selectedId);
      const pin=current||members[0];
      const count=members.length;
      const state=planned && pin.layerId==='sunday'?'scheduled':pin.status;
      const draggable=!!(editMode && pin.draggableId);
      const name=count>1 ? count + (isEn?' places':' mjesta') : pin.name + ' · ' + pinLabel(pin,isEn,planned);
      const badge=document.createElement('span');
      badge.textContent=count>1 ? String(count) : pin.name.slice(0,1).toLocaleUpperCase();
      const icon=L.divIcon({
        className:'rd-pin rd-pin-'+state+(draggable?' rd-draggable':'')+(current?' rd-chosen':'')+(count>1?' rd-group':''),
        html:badge, iconSize:[count>1?38:32,count>1?38:32],
      });
      const marker=L.marker(xy(pin),{icon,title:name,draggable,alt:name}).addTo(group);
      marker.on('click',()=>{
        if (count>1 && zoom<19 && members.some(m=>m.lat!==pin.lat || m.lng!==pin.lng)) {
          map.setView(xy(pin),Math.min(19,zoom+2));
        } else {
          onSelect(current ? members[(members.indexOf(current)+1)%count] : pin);
        }
      });
      if(draggable && onPinMoved)marker.on('dragend',()=>{
        const {lat,lng}=marker.getLatLng();onPinMoved(pin,lat,lng);
      });
      const tooltip=document.createElement('span');
      tooltip.textContent=count>1 ? members.slice(0,3).map(p=>p.name).join(' · ') + (count>3?'…':'') : name;
      marker.bindTooltip(tooltip,{direction:'top',offset:[0,-14]});
    }
    return ()=>{group.remove();};
  },[map,pins,selectedId,zoom,isEn,planned,editMode,onSelect,onPinMoved]);

  const lat=selected?.lat,lng=selected?.lng;
  useEffect(()=>{
    if(!map || !validPoint(lat,lng))return;
    map.invalidateSize();
    map.setView([lat!,lng!],Math.max(map.getZoom(),17),{animate:false});
  },[map,lat,lng,selectedId]);

  return <div className="rd-canvas">
    <div ref={host} className="h-full w-full" aria-label="Karta lokacija" />
    {failed && <div role="status" className="rd-map-error">{isEn?'Map tiles unavailable. Use the list.':'Podloga karte nije dostupna. Pogledaj popis.'}</div>}
    <button className="rd-fit" onClick={()=>map && frame(map,pins)}><LocateFixed size={17} />{isEn?'Fit all':'Prikaži sve'}</button>
  </div>;
}
