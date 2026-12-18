// Generates public/sitemap.xml with static + dynamic routes.
// Vite builds use the last approved ID list offline and refresh it during a hosted build.

import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { stories } from "../src/lib/discover/stories";
import { launchPhotos, photoPath } from "../src/lib/photos/collection";

const BASE_URL = "https://www.zadariq.city";
const SUPABASE_URL = "https://yxfaovaigwdbziewnppx.supabase.co";
const SUPABASE_ANON = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

interface Entry { path: string; changefreq?: string; priority?: string; }

const staticEntries: Entry[] = [
  { path: "/pozadine", changefreq: "weekly", priority: "0.8" },
  { path: "/autori", changefreq: "weekly", priority: "0.7" },
  { path: "/autori/zadariq", changefreq: "weekly", priority: "0.6" },
  ...launchPhotos.map(item=>({path:photoPath(item.id),changefreq:'monthly',priority:'0.7'})),
  { path: "/", changefreq: "hourly", priority: "1.0" },
  { path: "/grad", changefreq: "hourly", priority: "0.9" },
  { path: "/radar", changefreq: "daily", priority: "0.9" },
  { path: "/cijene", changefreq: "weekly", priority: "0.9" },
  ...stories.map(({ slug }) => ({ path: "/otkrice/" + slug, changefreq: "weekly", priority: "0.8" })),
  { path: "/danas", changefreq: "hourly", priority: "0.9" },
  { path: "/place", changefreq: "monthly", priority: "0.6" },
  { path: "/quest", changefreq: "monthly", priority: "0.6" },
  { path: "/search", changefreq: "weekly", priority: "0.7" },
  { path: "/emergency", changefreq: "weekly", priority: "0.9" },
  { path: "/transport", changefreq: "daily", priority: "0.9" },
  { path: "/parking", changefreq: "weekly", priority: "0.8" },
  { path: "/cinema", changefreq: "daily", priority: "0.8" },
  { path: "/gledaj", changefreq: "daily", priority: "0.9" },
  { path: "/kino-zona", changefreq: "daily", priority: "0.6" },
  { path: "/puls", changefreq: "hourly", priority: "0.9" },
  { path: "/izleti", changefreq: "weekly", priority: "0.9" },
  { path: "/marenda", changefreq: "daily", priority: "0.9" },
  { path: "/prognoza", changefreq: "hourly", priority: "0.9" },
  { path: "/events", changefreq: "daily", priority: "0.9" },
  { path: "/sunday-radar", changefreq: "daily", priority: "0.8" },
  { path: "/ev-chargers", changefreq: "weekly", priority: "0.7" },
  { path: "/znamenitosti", changefreq: "monthly", priority: "0.7" },
  { path: "/public-services", changefreq: "monthly", priority: "0.6" },
  { path: "/utility-companies", changefreq: "monthly", priority: "0.6" },
  { path: "/digital-zadar", changefreq: "monthly", priority: "0.6" },
  { path: "/for-business", changefreq: "monthly", priority: "0.5" },
  { path: "/pravne-informacije", changefreq: "yearly", priority: "0.3" },
  { path: "/data-sources", changefreq: "monthly", priority: "0.4" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
];

const categories = ['pharmacy','doctor','dentist','medicine','shops','restaurants','cafes','gas','nauticalGas','parking'];
const publicServiceIds = ['grad-zadar','zadarska-zupanija'];

async function fetchBusinessIds(): Promise<string[]> {
  const previous = readFileSync(resolve('public/sitemap.xml'),'utf8');
  const backup = [...previous.matchAll(/\/business\/(ap_[a-f0-9-]{36})</g)].map(m=>m[1]);
  if(!process.env.VERCEL || !SUPABASE_ANON || process.env.VITE_SUPABASE_URL!==SUPABASE_URL) return backup;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/pending_places?select=id&status=eq.approved&limit=1000`, {
      signal:AbortSignal.timeout(6000),
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
    });
    if (!r.ok) throw new Error();
    const rows = await r.json() as Array<{ id: string }>;
    return rows.filter(r=>/^[a-f0-9-]{36}$/.test(r.id)).map(r => `ap_${r.id}`);
  } catch {
    console.warn('Sitemap using the last list of approved profiles');
    return backup;
  }
}

export async function buildSitemap() {
  const businessIds = await fetchBusinessIds();
  const entries: Entry[] = [
    ...staticEntries,
    ...categories.map(c => ({ path: `/category/${c}`, changefreq: "daily", priority: "0.6" })),
    ...publicServiceIds.map(o => ({ path: `/public-services/${o}`, changefreq: "monthly", priority: "0.5" })),
    ...businessIds.map(id => ({ path: `/business/${id}`, changefreq: "weekly", priority: "0.5" })),
  ];

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...entries.map(e => `  <url><loc>${BASE_URL}${e.path}</loc>${e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : ''}${e.priority ? `<priority>${e.priority}</priority>` : ''}</url>`),
    `</urlset>`,
  ].join("\n");

  writeFileSync(resolve("public/sitemap.xml"), xml);
  console.log(`sitemap.xml written (${entries.length} entries, ${businessIds.length} dynamic)`);
}
