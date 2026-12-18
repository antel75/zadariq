import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { Ship, Bus, ArrowUpRight } from 'lucide-react';
import { useSmartFerry, getTimeRemaining } from '@/hooks/useTransportSchedules';
import { cityLabels } from '@/lib/transport/labels';

export function TransportWidget() {
  const { t, language } = useLanguage();
  const l = cityLabels(language);
  const { ferry, firstFerry, upcoming, today, tomorrowRows, now } = useSmartFerry();
  const boat = ferry ?? firstFerry;
  const bus = upcoming.find(row => row.source === 'city') ?? tomorrowRows.find(row => row.source === 'city');
  return (
    <section>
      <Link to="/transport" className="flex items-center justify-between gap-2 hover:underline">
        <h2 className="text-xl font-bold">{t('transport.title')}</h2>
        <ArrowUpRight size={20} aria-hidden />
      </Link>
      <p className="text-sm text-muted-foreground mt-1">{l('departures')} · {t('transport.scheduled')}</p>
      {[boat, bus].map((row, i) => {
        if (!row) return null;
        const Icon = i === 0 ? Ship : Bus;
        const params = new URLSearchParams({ dan: row.day, category: row.type, id: row.line_name });
        return <Link key={row.id} to={'/transport?' + params}
          className="flex items-center gap-3 text-sm py-3 last:pb-0 mt-2 border-t border-border hover:underline">
          <Icon className="text-accent shrink-0" size={19} aria-hidden />
          <span>{row.line_name} · {row.destination}<small className="block text-muted-foreground">{row.port_or_station}</small></span>
          <span className="ml-auto shrink-0 text-right">
            <b className="text-base">{row.departure_time}</b>
            <small className="block text-muted-foreground">{row.day === today ?
              getTimeRemaining(row.departure_time, now, row.day) : l('tomorrow')}</small>
          </span>
        </Link>;
      })}
      <Link className="inline-flex items-center gap-1 mt-3 text-accent text-sm font-bold" to="/transport?category=intercity_bus">
        {l('outer')} · {t('transport.intercity')}<ArrowUpRight size={15} aria-hidden />
      </Link>
    </section>
  );
}
