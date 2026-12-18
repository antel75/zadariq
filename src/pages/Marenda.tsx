import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, MapPin, Phone, Search, Utensils } from 'lucide-react';
import { TipButton } from '@/components/community/TipButton';
import { ShareAction } from '@/components/ShareAction';
import { PageSEO } from '@/components/PageSEO';
import { Footer } from '@/components/Footer';
import { displayDay } from '@/components/outings/calendar';
import { useCityClock } from '@/hooks/useIsHoliday';
import { zagrebDate } from '@/lib/radar/calendar';
import { menuToday } from '@/data/guides/dailyLunch';
import { lunches, menuFor, type Lunch } from '@/data/guides/marenda';
import lunchPoints from '@/data/guides/lunchPoints.json';
import { mapLink, normalized } from '@/lib/locations/navigation';
import './Marenda.css';

const euro = new Intl.NumberFormat('hr-HR',{style:'currency',currency:'EUR'});

function lunchMap(place: Lunch) {
  const point = lunchPoints.find(p => p.slug === place.slug && p.address === place.address);
  return mapLink(point ? { ...place, lat: point.lat, lng: point.lng, trusted: true } : place, 'search');
}

export default function Marenda() {
  const now = useCityClock();
  const today = zagrebDate(now);
  const [params,setParams] = useSearchParams();
  const focus = lunches.find(p=>p.slug===params.get('lokal'));
  const [query,setQuery] = useState('');
  const [budget,setBudget] = useState(false);
  const [dailyOnly,setDailyOnly] = useState(false);
  const offers = (focus?[focus]:lunches).map(place=>{
    const daily = menuToday(place, now);
    return {place, daily, dishes: daily?.dishes ?? menuFor(place,today)};
  }).sort((a,b)=>Number(!!b.daily)-Number(!!a.daily));
  const hasPrices = offers.some(o=>o.dishes.some(([,price])=>price !== null));
  const dailyCount = offers.filter(o=>o.daily).length;
  const hits = offers.filter(o=>!dailyOnly || o.daily)
    .map(o=>({...o,dishes:o.dishes.filter(([,price])=>!budget || (price !== null && price<=10))}))
    .filter(({place,dishes})=>(!budget || dishes.length>0) &&
      normalized([place.name,place.area,place.address,place.about,place.keywords,...dishes.map(d=>d[0])].join(' ')).includes(normalized(query)));
  const reset = () => {setParams({});setQuery('');setBudget(false);setDailyOnly(false);};
  return <>
    <PageSEO title="Gdje na marendu u Zadru i okolici? · ZadarIQ" description="Provjeri današnje marende po mjestu, usporedi cijene iz jelovnika, nazovi lokal i pošalji prijedlog ekipi." path="/marenda" />
    <main className="iq-wrap lunch">
      <div className="lunch-top">
        <Link to="/grad"><ArrowLeft size={17} /> Gradski vodič</Link>
        <ShareAction title="Gdje na marendu?" path="/marenda" text="Biramo gdje ćemo na marendu. Što kažeš?" />
      </div>
      {!focus && <section className="lunch-cover">
        <img src="/otkrica/marenda.jpg" alt="" />
        <div>
          <strong><Utensils size={16}/> ZADAR I OKOLICA</strong>
          <h1>Gdje na<br/>marendu<span>?</span></h1>
          <p>Na žlicu, s gradela ili nešto za ponijeti. Provjeri što se danas kuha u Zadru i okolici.</p>
          <TipButton topic="marenda" label="Dojavi dobru marendu" />
        </div>
        <small>AI ilustracija</small>
      </section>}
      {focus ? <div className="lunch-picked"><button onClick={reset}><ArrowLeft size={17}/> Sve marende</button><h1>Prijedlog za marendu</h1></div>
        : <div className="lunch-find">
          <label><Search size={18}/><input aria-label="Traži marendu" placeholder="Mjesto, jelo ili lokal…" value={query} onChange={e=>setQuery(e.target.value)} type="search" /></label>
          {(dailyCount>0 || dailyOnly) && <button aria-pressed={dailyOnly} onClick={()=>setDailyOnly(!dailyOnly)}>Samo danas ({dailyCount})</button>}
          {(hasPrices || budget) && <button aria-pressed={budget} onClick={()=>setBudget(!budget)}>Do 10 €</button>}
        </div>}
      <p className="lunch-status" role="status">{!hits.length ? 'Nema rezultata za ovaj odabir.' :
        hits.some(o=>o.daily) ? 'Prvo prikazujemo marende za danas. Za preostale porcije nazovi lokal.' :
        'Za ovaj izbor još nemamo potvrđenu dnevnu ponudu. Nazovi lokal prije polaska.'}
        {(query || budget || dailyOnly) && <button onClick={reset}>Očisti filtre</button>}
      </p>
      <div className="lunch-grid">
        {hits.map(({place:p,daily,dishes})=><article key={p.slug}>
          <div className="lunch-line">
            <span>{p.area}</span>
            <ShareAction path={'/marenda?lokal='+p.slug} title={p.name} text={'Idemo na marendu? '+p.name+' · '+p.address} compact />
          </div>
          <h2>{p.name}</h2>
          <a className="lunch-address" href={lunchMap(p)!} target="_blank" rel="noopener noreferrer"><MapPin size={16}/>{p.address} <ArrowUpRight size={14}/></a>
          {daily ? <h3 className="lunch-today">Danas, {displayDay(today,'hr')}{daily.from && ' od '+daily.from}{daily.until && ' do '+daily.until}</h3> :
            <><h3>{p.about}</h3><p>{p.note}</p></>}
          {dishes.length>0 && <div className="lunch-dishes">
            {!daily && <h4>Iz redovnog jelovnika</h4>}
            {dishes.map(([item,price])=><div key={item}><span>{item}</span><b>{price===null?'Cijena na upit':euro.format(price)}</b></div>)}
            {daily ? <small><a target="_blank" rel="noopener noreferrer" href={daily.source}>Objava lokala</a> · Provjereno u {daily.time}{!daily.until && ' · Kraj posluživanja nije naveden'}</small> :
            <small>Cjenik pregledan {displayDay(p.prices!.reviewed,'hr',{day:'numeric',month:'long',year:'numeric'})}
              {p.menu && <> · <a target="_blank" rel="noopener noreferrer" href={p.menu}>PDF</a></>}
            </small>}
          </div>}
          <div className="lunch-actions">
            <a href={'tel:+385'+p.phone.slice(1).replace(/ /g,'')} aria-label={'Nazovi '+p.name+' '+p.phone}><Phone size={16}/>{p.phone}</a>
            <a href={p.source} target="_blank" rel="noopener noreferrer">Stranica lokala <ArrowUpRight size={16}/></a>
          </div>
          <TipButton compact topic="marenda" subject={p.name} label="Javi današnje jelo ili cijenu" />
        </article>)}
      </div>
      <section className="lunch-bottom"><div><h2>Znaš što se danas kuha?</h2>
        <p>Pošalji naziv lokala, jelo, cijenu i datum. Možeš dodati službenu objavu restorana.</p></div>
        <TipButton topic="marenda" label="Predloži lokal" />
      </section>
    </main>
    <Footer />
  </>;
}
