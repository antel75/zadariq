import { pinPath } from '@/lib/radar/filters';
import { TipButton } from '@/components/community/TipButton';
import { ShareAction } from '@/components/ShareAction';
import { ArrowUpRight, Clock3, MapPin, Navigation, Phone, SearchX, Zap } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getLayer, type RadarPin } from '@/lib/radar';
import { LayerIcon } from './LayerChips';
import { directions, distanceLabel, phoneLink, pinInfo, pinLabel } from './placeDisplay';

interface Props {
  pins: RadarPin[];
  isEn: boolean;
  loading: boolean;
  planned: boolean;
  sundayDate?: string;
  dayKey: string;
  arrival: string;
  onMap: (pin: RadarPin) => void;
  onClear?: () => void;
}

export function RadarList({ pins, isEn, loading, planned, sundayDate, arrival, dayKey, onMap, onClear }: Props) {
  const { pathname, search } = useLocation();
  if (loading) {
    return <p role="status" className="rd-empty">{isEn ? 'Finding places…' : 'Učitavam mjesta…'}</p>;
  }
  if (!pins.length) {
    return (
      <div className="rd-empty">
        <SearchX size={32} aria-hidden />
        <h2>{isEn ? 'No results for these filters' : 'Nema rezultata za odabrane filtre'}</h2>
        <p>{sundayDate && !onClear
          ? (isEn ? 'Some Sunday hours may still be missing. Try another date.' : 'Nedjeljni raspored možda još nije potpun. Pokušaj s drugim datumom.')
          : (isEn ? 'Try another category or address.' : 'Pokušaj s drugom kategorijom ili adresom.')}
        </p>
        {onClear && <button className="rd-action" onClick={onClear}>{isEn ? 'Clear filters' : 'Očisti filtre'}</button>}
      </div>
    );
  }
  return (
    <div className="rd-grid">
      {pins.map(pin => {
        const layer = getLayer(pin.layerId);
        const destination = directions(pin);
        const phone = phoneLink(pin);
        const scheduled = planned && pin.layerId === 'sunday';
        const source = pin.sourceUrl && /^https?:\/\//.test(pin.sourceUrl) ? pin.sourceUrl : null;
        return (
          <article key={pin.id} className="rd-place">
            <div className="rd-meta">
              <span>
                <LayerIcon id={pin.layerId} />
                {pin.category === 'nauticalGas' ? (isEn ? 'Marine fuel' : 'Nautičko gorivo')
                  : pin.category === 'gas' ? (isEn ? 'Fuel' : 'Gorivo')
                  : pin.layerId === 'sunday' && sundayDate
                  ? sundayDate
                  : pin.layerId === 'open-now' ? (isEn ? 'Today' : 'Danas') : isEn ? layer?.label.en : layer?.label.hr}
              </span>
              <span className="rd-state" data-state={scheduled ? 'scheduled' : pin.status}>
                {pinLabel(pin, isEn, planned)}
              </span>
            </div>
            <h2>{pin.name}</h2>
            <p className="rd-address">
              <MapPin size={16} aria-hidden />
              {pin.address || (isEn ? 'Address unavailable' : 'Adresa nije dostupna')}
            </p>
            {pin.distance != null && (
              <p className="rd-distance">
                {distanceLabel(pin.distance, isEn)} · {isEn ? 'straight-line distance' : 'zračna udaljenost'}
              </p>
            )}
            <p className="rd-hours">
              {pin.layerId === 'ev' ? <Zap size={17} aria-hidden /> : <Clock3 size={17} aria-hidden />}
              {pinInfo(pin, isEn)}
            </p>
            {pin.sundayEvidence && <p className="rd-confidence" data-kind={pin.sundayEvidence}>
              {pin.sundayEvidence==='official' ? (isEn?'Official schedule':'Službeni raspored') :
                pin.sundayEvidence==='matched' ? (isEn?'Matching sources':'Podudarni izvori') :
                pin.sundayEvidence==='manual' ? (isEn?'Editorial entry':'Ručni unos') :
                (isEn?'Check hours before you go':'Provjeri prije polaska')}
            </p>}
            {pin.source && (
              <p className="rd-note">
                {isEn ? 'Source' : 'Izvor'}{' '}
                {source
                  ? <a href={source} target="_blank" rel="noopener noreferrer">{pin.source}</a>
                  : pin.source}
                {pin.fetchedAt && !Number.isNaN(Date.parse(pin.fetchedAt)) && (
                  <> · {isEn ? 'Imported' : 'Preuzeto'}{' '}
                    <time dateTime={pin.fetchedAt}>
                      {new Date(pin.fetchedAt).toLocaleString(isEn ? 'en-GB' : 'hr-HR', {
                        timeZone: 'Europe/Zagreb', dateStyle: 'short', timeStyle: 'short',
                      })}
                    </time>
                  </>
                )}
              </p>
            )}
            {(pin.lat == null || pin.lng == null) && <p className="rd-note">
              {pin.sourceId==='pk2' ? (isEn?'See zones and times under Details':'Otvori detalje za zone i naplatu') : isEn ? 'Exact map location unavailable' : 'Točna lokacija na karti nije dostupna'}
            </p>}
            <div className="rd-links">
              {destination && <a className="rd-directions" href={destination} target="_blank" rel="noopener noreferrer">
                <Navigation size={16} aria-hidden />{pin.category==='nauticalGas' ? (isEn?'View location':'Položaj na obali') : pin.lat==null ? (isEn?'Find address':'Pronađi adresu') : isEn ? 'Directions' : 'Odvedi me'}
              </a>}
              {phone && <a href={phone}>
                <Phone size={16} aria-hidden />{isEn ? 'Call' : 'Nazovi'}
              </a>}
              {pin.detailPath && <Link to={pin.detailPath} state={{ from: pathname + search }}>
                {isEn ? 'Details' : 'Detalji'}<ArrowUpRight size={16} aria-hidden />
              </Link>}
            </div>
            <div className="rd-extra">
              {pin.lat!=null && <button onClick={()=>onMap(pin)}><MapPin size={16} />{isEn?'Map':'Na karti'}</button>}
              <ShareAction compact title={pin.name} text={[pin.name,pin.address,pin.layerId==='sunday'?sundayDate:'',pin.layerId==='sunday'?pin.subtitle:''].filter(Boolean).join(' · ')} path={pinPath(pin,dayKey,arrival)} />
              <TipButton compact topic="radar" label={isEn?'Correct':'Ispravi'} subject={[pin.name,pin.address].join(', ')} context={pin.layerId==='sunday'?dayKey:''} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
