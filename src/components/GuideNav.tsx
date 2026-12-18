import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { radarLinks } from '@/lib/discover/guide';
import { Activity, Radar, ChevronRight, CalendarDays, CloudSun, Compass, Utensils, Clapperboard } from 'lucide-react';
import './GuideNav.css';

const links = [
  ['/prognoza',CloudSun,'Prognoza','Po satima'],
  ['/events',CalendarDays,'Događanja','Kalendar'],
  ['/marenda',Utensils,'Marenda','Gdje jesti'],
  ['/izleti',Compass,'Izleti','Tri za ovaj tjedan'],
  ['/gledaj',Clapperboard,'Gledaj','Filmovi i serije'],
  ['/puls',Activity,'Puls grada','Javi gužvu'],
] as const;

export function GuideNav({radar=false}:{radar?:boolean}) {
  const [day,setDay]=useState(()=>radarLinks());
  useEffect(()=>{
    if(!radar) return;
    const update=()=>setDay(radarLinks());
    const timer=setInterval(update,60000);
    document.addEventListener('visibilitychange',update);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);};
  },[radar]);
  return <>
    {radar && <div className="zi-radar-links">
      <Link to={day.path}><Radar size={17} />{day.label}<ChevronRight size={15}/></Link>
      {day.extra && <Link to={day.extra}>Otvoreno ovu nedjelju <ChevronRight size={15}/></Link>}
    </div>}
    <nav className="zi-nav" aria-label="Istraži Zadar">
    {links.map(([path,Icon,name,hint])=><Link key={path} to={path}>
      <span><Icon size={21} aria-hidden /></span>
      <strong>{name}<small>{hint}</small></strong>
    </Link>)}
  </nav></>;
}
