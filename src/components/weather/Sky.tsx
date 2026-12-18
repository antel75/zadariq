import {
  CircleHelp, Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudMoon,
  CloudRain, CloudRainWind, CloudSnow, CloudSun, MoonStar, Sun, type LucideIcon,
} from 'lucide-react';
import { condition, type Condition } from '@/lib/weather/forecast';

const icons: Record<Condition, LucideIcon> = {
  clear: MoonStar, sun: Sun, mostlyClear: CloudSun, partlyCloudy: CloudSun, overcast: Cloud,
  drizzle: CloudDrizzle, rain: CloudRain, showers: CloudRainWind, storm: CloudLightning,
  iceRain: CloudHail, snow: CloudSnow, fog: CloudFog, unknown: CircleHelp,
};

export function SkyIcon({ code, day = true, size = 25 }: { code: number | null; day?: boolean | null; size?: number }) {
  const name = condition(code, day);
  const Icon = !day && (code === 1 || code === 2) ? CloudMoon : icons[name];
  return <Icon className={'wx-symbol wx-' + name} size={size} aria-hidden="true" />;
}

// Hand-drawn seaside silhouette. The illustration changes with the selected forecast.
export function Panorama({ code, daylight }: { code: number | null; daylight: boolean }) {
  const name = condition(code, daylight);
  const rain = ['rain', 'drizzle', 'showers', 'storm', 'iceRain'].includes(name);
  return (
    <svg viewBox="0 0 510 242" className="wx-panorama" aria-hidden="true" fill="none">
      {daylight
        ? <circle cx="305" cy="111" r="80" fill="#ffd039" />
        : <g fill="#ffe59e">
          <path d="M296 30a76 76 0 1 0 84 100 72 72 0 0 1-84-100" />
          <path d="m348 30 3 10 10 3-10 3-3 10-3-10-10-3 10-3ZM204 66l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM406 54l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
        </g>}
      {code !== null && code > 0 && (
        <g fill="#fcfcf6">
          <path d="M154 108c0-14 11-25 31-25 3-19 20-31 38-31 21 0 39 15 42 32 19 0 29 10 29 24z" />
          <path d="M330 87c1-10 9-17 23-17 6-17 17-22 30-22 15 0 28 9 32 22 17-1 25 6 25 17z" />
        </g>
      )}
      {rain && <path d="m178 117-6 10m26-10-9 16m28-16-5 9m26-9-8 12m34-12-9 15m121-36-7 13m28-13-5 9m27-9-7 13"
        stroke="#f3fbff" strokeWidth="4" strokeLinecap="round" />}
      {name === 'snow' && <g fill="white">{[173, 190, 211, 231, 256].map((x, i) => <circle key={x} cx={x} cy={117 + (i % 2) * 9} r="3" />)}</g>}
      <path d="m0 188 63-14 56 5 44-16 32 6 59-24 34 8 56-23 45 4 42-16 53 24 31-4v92H0z" fill="#6ba6a2" opacity=".65" />
      <path d="M0 192h510v50H0z" fill="#347c78" />
      <g fill="#164942">
        <path d="M149 197v-14l26-8 11 4v-10l13-8 13 7v9h5v-17l17-10 18 10v17h5v-7l10-7 11 6v-8l23-10 21 10v12h4v-7l17-9 16 9v9l18-8 19 6v-16l16-10 18 10v8l18-9 23 10v-9l10-8 31 12v36Z"/>
        <path d="M310 186v-67h4v-7l7-34 7 34v7h4v67z"/>
        <path d="M335 187v-40h6v-27l28-11 29 11v27h5v40z"/>
      </g>
      <g fill="#fff1d2">
        <path d="M316 128q2-7 4 0v11h-4zm6 0q2-7 4 0v11h-4zm-2 24h3v7h-3zm30-22h3v7h-3zm12-3h3v7h-3zm12 0h3v7h-3zm12 3h3v7h-3z" />
        <path d="M347 166q3-13 6 0v27h-6zm19-3q3-13 6 0v30h-6zm19 3q3-13 6 0v27h-6z" />
        <path d="m91 152-29 36h29zm3 10v26h20zM53 192h67l-9 7H65z" />
      </g>
      <path d="M146 198h365M225 205h47m24 0h88m-279 5h31m215 2h30m-153 3h54m-45 8h37m-68 5h25m181-8h100M60 221h53" stroke="#f7e9be" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
