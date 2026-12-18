import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, CircleParking, Clock3, Map, MessageSquare } from 'lucide-react';
import { CityHeading } from '@/components/CityShell';
import { useLanguage } from '@/contexts/LanguageContext';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { ShareAction } from '@/components/ShareAction';
import { displayDay } from '@/components/outings/calendar';
import { useCityClock, useHolidayCalendar } from '@/hooks/useIsHoliday';
import { cityTime } from '@/lib/cityCalendar';
import { addDays } from '@/lib/radar/calendar';
import { cityLabels } from '@/lib/transport/labels';
import { parkingZones, parkingAt, parkingRegime, getRegimeLabel } from '@/data/parkingData';
import sources from '@/data/transport/sources.json';
import review from '@/data/transport/review.json';
import './Prijevoz.css';

export default function Parking() {
  const { language, t } = useLanguage();
  const l = cityLabels(language);
  const now = useCityClock();
  const { day: today, hm: currentTime } = cityTime(now);
  const getHoliday = useHolidayCalendar(today);
  const [params, setParams] = useSearchParams();
  const selectedDay = params.get('dan');
  const selectedHour = params.get('sat');
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  const day = days.find(d => d === selectedDay) ?? today;
  const custom = day === selectedDay && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(selectedHour ?? '');
  const hm = custom ? selectedHour : currentTime;
  const holiday = getHoliday(day);
  const regime = parkingRegime(day);
  const date = displayDay(day, language, { weekday: 'short', day: 'numeric', month: 'short' });
  const principal = parkingAt('zona-1', day, hm, !!holiday);
  const label = principal.paid ? t('parking.paid') : t('parking.free');
  const hours = !principal.hours ? l('allDay') : principal.paid ? l('after') + ' ' + principal.until
    : hm < principal.from ? l('before') + ' ' + principal.from : l('ended');
  const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' });
  const share = [l('parking'), date, hm, l('zones'), label, hours].join(' · ');
  function choose(d: string, value: string) {
    setParams({ dan: d, sat: value || currentTime }, { replace: true });
  }
  return (
    <div className="city-page medium">
      <PageSEO title="Parking u Zadru · Zone, cijene i radno vrijeme | ZadarIQ"
        description="Provjeri naplatu za odabrani dan i sat. Vidi cijene, službenu kartu, brojeve za plaćanje i iznimke za Kolodvor, Zonu 0 i Petrčane." path="/parking" />
      <CityHeading title={l('parking')} actions={<ShareAction title={l('parking')} label={l('share')}
        text={share} path={'/parking?dan=' + day + '&sat=' + hm} />} />
      <main className="city-content city-parking tr-page">
        {selectedDay && selectedDay < today && <p role="status">{l('expired')}</p>}
        <section className="tr-feature">
          <div className="tr-route">
            <CircleParking size={28} aria-hidden />
            <strong>{l('zones')}</strong>
            <span>{getRegimeLabel(regime)[language]}</span>
          </div>
          <div className="tr-top">
            <div aria-live="polite">
              <h2>{label}</h2><p>{hours}</p>
            </div>
            <div>
              <div className="tr-picker">
                <select aria-label={l('day')} value={day} onChange={e => choose(e.target.value, hm)}>
                  {days.map((d, index) => <option key={d} value={d}>
                    {index < 2 ? l(index === 0 ? 'today' : 'tomorrow') : displayDay(d, language, { weekday: 'short' })}
                    {' · '}{displayDay(d, language, { day: 'numeric', month: 'numeric' })}
                  </option>)}
                </select>
                <input type="time" aria-label={l('hour')} value={hm} onChange={e => choose(day, e.target.value)} />
                <button type="button" aria-pressed={!custom} onClick={() => setParams({}, { replace: true })}>
                  <Clock3 size={15} aria-hidden />{l('now')}
                </button>
              </div>
              <p>{l('local')} {custom && '· ' + date + ' ' + hm}{holiday && ' · ' + holiday}</p>
            </div>
          </div>
        </section>
        <div className="tr-links">
          <a target="_blank" rel="noopener noreferrer" href={sources.parkingMap}><Map size={17} />{l('map')} <ArrowUpRight size={15} /></a>
          <a target="_blank" rel="noopener noreferrer" href={sources.bmove}>Bmove <ArrowUpRight size={15} /></a>
          <a target="_blank" rel="noopener noreferrer" href={sources.oil}>{l('tariff')} · Obala i lučice <ArrowUpRight size={15} /></a>
        </div>
        <div className="city-grid">
          {['zona-1', 'zona-2', 'zona-3', 'zona-4', 'zona-0', 'kolodvor', 'petrcane'].map(id => {
            const zone = parkingZones.find(z => z.id === id);
            const { paid, hours } = parkingAt(id, day, hm, !!holiday);
            const { eurPerHour, eurPerDay } = zone[regime];
            const limited = id === 'zona-1' && regime === 'peakSummer';
            const name = id === 'kolodvor' ? l('station') : zone.name;
            const note = id === 'zona-0' ? l('resident') : id === 'kolodvor' ? l('firstFree') : limited ? l('limit') : null;
            return (
              <article key={id} className="zone-card bg-card border border-border" data-zone={id}>
                <div className="zone-head">
                  <h3>{name}</h3>
                  <span className={'tr-state' + (paid ? ' tr-paid' : '')}>{paid ? t('parking.paid') : t('parking.free')}</span>
                </div>
                {note && <p className="tr-note">{note}</p>}
                <div className="zone-details">
                  <div>
                    <div>{hours ? l('hours') + ' · ' + hours : l('allDay')}</div>
                    {hours && <div><b>{money.format(eurPerHour)} / {l('hour')}</b>
                      {eurPerDay != null && !limited && ' · ' + money.format(eurPerDay) + ' / ' + l('day')}</div>}
                  </div>
                  {paid && !custom && <a className="tr-sms" href={'sms:' + zone.smsCode} aria-label={name + ' · SMS ' + zone.smsCode}>
                    <MessageSquare size={15} aria-hidden />{zone.smsCode}
                  </a>}
                </div>
              </article>
            );
          })}
        </div>
        <p className="tr-fine">{l('sms')} <a href={sources.oil} target="_blank" rel="noopener noreferrer">Obala i lučice</a>
          {' · '}{displayDay(review.parkingCheckedOn, language, { dateStyle: 'medium' })}</p>
      </main>
      <Footer />
    </div>
  );
}
