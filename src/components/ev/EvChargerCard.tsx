import { useState } from 'react';
import { ArrowUpRight, MapPin, Navigation, PlugZap, Search, Zap } from 'lucide-react';
import { ShareAction } from '@/components/ShareAction';
import { TipButton } from '@/components/community/TipButton';
import { getChargerStatusLabel, useReportChargerStatus } from '@/hooks/useEvChargers';
import { mapLink, pointFor } from '@/lib/locations/navigation';
import { chargerPath, type EvCharger, type ReportStatus } from './chargers';
import { EvChargersMap } from './EvChargersMap';

const clock = new Intl.DateTimeFormat('hr-HR', { timeZone:'Europe/Zagreb', hour:'2-digit', minute:'2-digit' });
const statuses: ReportStatus[] = ['available', 'busy', 'broken'];

export function EvChargerCard({ charger, distance }: { charger: EvCharger; distance: number | null }) {
  const { isPending, mutateAsync } = useReportChargerStatus();
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const point = pointFor(charger);
  const destination = mapLink(charger);
  const sent = charger.last_reported_at;
  const power = charger.power_kw ? 'do ' + charger.power_kw + ' kW' : '';
  const label = [charger.name, charger.address].filter(Boolean).join(', ');
  async function report(status: ReportStatus) {
    setMessage('');
    try {
      await mutateAsync({ chargerId:charger.id, status });
      setEditing(false);
      setMessage('Hvala, dojava je zaprimljena.');
    } catch (error) {
      setMessage(error instanceof Error && error.message === 'cooldown'
        ? 'Za istu punionicu možeš poslati novu dojavu 15 minuta nakon prethodne.'
        : 'Nemamo potvrdu primitka. Pokušaj ponovno za nekoliko minuta.');
    }
  }

  return <article className="ev-card">
    <div className="ev-top">
      <span className="ev-power"><Zap size={16} aria-hidden />{power || 'Snaga nije navedena'}</span>
      <ShareAction compact title={charger.name} text={[label, power, ...charger.plug_types].filter(Boolean).join(' · ')}
        path={chargerPath(charger.id)} />
    </div>
    <h2>{charger.name}</h2>
    {charger.address && <div className="ev-inline"><MapPin size={15} aria-hidden />{charger.address}</div>}
    {point && distance !== null && <p className="ev-inline">
      {distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toLocaleString('hr-HR',{maximumFractionDigits:1}) + ' km'} zračne udaljenosti
    </p>}
    <div className="ev-inline">
      <PlugZap size={16} aria-hidden />
      {charger.plug_types.join(' · ') || 'Priključak nije naveden'}
    </div>
    {charger.operator && !charger.name.toLowerCase().includes(charger.operator.toLowerCase()) &&
      <p className="ev-inline">{charger.operator}</p>}
    {!point && <p className="ev-inline">Točan položaj nije potvrđen.</p>}
    <div className="ev-status" data-status={charger.status}>
      {charger.reportsUnavailable ? 'Dojave trenutačno nisu dostupne' : !sent ? 'Bez svježe dojave'
        : charger.status === 'unknown' ? 'Dojave se razlikuju'
        : <><b>{getChargerStatusLabel(charger.status)}</b> · dojava u <time dateTime={sent}>{clock.format(new Date(sent))}</time></>}
    </div>
    <div className="ev-actions">
      {destination && <a className="ev-go" href={destination} target="_blank" rel="noopener noreferrer">
        {point ? <><Navigation size={16} aria-hidden />Odvedi me</> : <><Search size={16} aria-hidden />Pronađi adresu</>}
      </a>}
      {point && <EvChargersMap id={charger.id} />}
    </div>
    <div className="ev-tools">
      {point && <button type="button" aria-expanded={editing} onClick={() => {setMessage(''); setEditing(!editing);}}>
        {editing ? 'Zatvori dojavu' : 'Dojavi stanje'}
      </button>}
      <TipButton topic="radar" label="Ispravi" subject={label} context="EV punionica" compact />
      {charger.sourceUrl && <a href={charger.sourceUrl} target="_blank" rel="noopener noreferrer">
        {charger.source}<ArrowUpRight size={14} aria-hidden />
      </a>}
    </div>
    {editing && <fieldset className="ev-report" disabled={isPending}>
      <legend>Što vidiš na punionici?</legend>
      {statuses.map(status => <button key={status} type="button" onClick={() => report(status)}>
        {getChargerStatusLabel(status)}
      </button>)}
    </fieldset>}
    {(isPending || message) && <p className="ev-inline" role="status">{isPending ? 'Šaljem…' : message}</p>}
  </article>;
}
