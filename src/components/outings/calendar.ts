import { useEffect, useState } from 'react';
import { addDays, upcomingSunday, zagrebDate } from '@/lib/radar/calendar';

export function outingDates(at: Date) {
  const today = zagrebDate(at);
  return {
    today,
    tomorrow: addDays(today, 1),
    weekEnd: addDays(today, 6),
    sunday: upcomingSunday(at),
    hour: Number(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Zagreb', hour: '2-digit', hourCycle: 'h23',
    }).format(at)),
  };
}

export function useOutingDates() {
  const [dates, setDates] = useState(() => outingDates(new Date()));
  useEffect(() => {
    const refresh = () => {
      const current = outingDates(new Date());
      setDates(d => d.today === current.today && d.hour === current.hour ? d : current);
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return dates;
}

export function displayDay(day: string, language: string, options: Intl.DateTimeFormatOptions = {
  day: 'numeric', month: 'short',
}) {
  const d = new Date(day + 'T12:00:00Z');
  if (Number.isNaN(d.valueOf())) return day;
  return d.toLocaleDateString(language, { ...options, timeZone: 'Europe/Zagreb' });
}

export function upcomingEvent(from: string | null, to: string | null, today: string) {
  const lastDay = to || from;
  return !lastDay || lastDay >= today;
}
