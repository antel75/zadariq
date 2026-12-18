import { addDays } from '@/lib/radar/calendar';
import { eventPath, type CityEvent } from './calendar';

const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
const date = (day: string) => day.replace(/-/g, '');
const moment = (day: string, time: string) => date(day) + 'T' + time.replace(':', '') + '00';

// RFC 5545 counts bytes, so never wrap in the middle of a character.
function fold(line: string) {
  const encoder = new TextEncoder();
  let output = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      output += '\r\n ';
      size = 1;
    }
    output += char;
    size += bytes;
  }
  return output;
}

// Zagreb has used the last Sundays in March and October since 1996.
const zone = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Zagreb',
  'BEGIN:DAYLIGHT', 'DTSTART:19960331T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'DTSTART:19961027T030000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE',
];

export function calendarInvite(event: CityEvent, place: string, timestamp = new Date()) {
  const start = event.event_date_from;
  const end = event.event_date_to || start;
  const timed = Boolean(event.time && (!event.event_date_to || event.endsAt));
  const path = 'https://www.zadariq.city' + eventPath(event);
  const links = [event.website_url, path].filter(u => /^https?:\/\//i.test(u));
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ZadarIQ//Events//HR', 'CALSCALE:GREGORIAN',
    ...(timed ? zone : []), 'BEGIN:VEVENT',
    'UID:' + encodeURIComponent(event.id) + '@zadariq.city',
    'DTSTAMP:' + timestamp.toISOString().replace(/[-:]|\.\d{3}/g, ''),
    ...(timed ? [
      'DTSTART;TZID=Europe/Zagreb:' + moment(start, event.time),
      ...(event.endsAt ? ['DTEND;TZID=Europe/Zagreb:' + moment(end, event.endsAt)] : []),
    ] : [
      'DTSTART;VALUE=DATE:' + date(start),
      'DTEND;VALUE=DATE:' + date(addDays(end, 1)),
      'TRANSP:TRANSPARENT',
    ]),
    'SUMMARY:' + escape(event.title), 'LOCATION:' + escape(place),
    'DESCRIPTION:' + escape([event.description, ...links].filter(Boolean).join('\n')),
    'URL:' + path, 'END:VEVENT', 'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}

export function downloadInvite(event: CityEvent, place: string) {
  const data = new Blob([calendarInvite(event, place)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = 'ZadarIQ-' + encodeURIComponent(event.id) + '.ics';
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
