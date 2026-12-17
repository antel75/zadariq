import snapshot from './prices-2026-12-17.json';
import { parseCents } from './money';
export { euros, parseCents } from './money';

export const PRICE_DATE = '17. 12. 2026.';
export const TARGET_KEY = 'zadariq:price-targets:v1';
export const GLUE_EAN = '9000101111934';
export const DEFAULT_EAN = '8000070024441';

export const sources = {
  pevex:
    'https://www.pevex.hr/Documents/cjenici/store-3/73660371074_webshop_www-pevex-hr_store-3_ROBA_0001_20261217_1000.csv',
  konzum:
    'https://d2depcln7eup0h.cloudfront.net/20261217-62226620908,HIPERMARKET,ULICA%20BLEIBUR%C5%A0KIH%20%C5%BDRTAVA%2017%2023000%20ZADAR,SUPER-3280,ROBA,125717,20261217_0525.CSV',
  glue: 'https://www.pevex.hr/ljepilo-za-plocice-ceresit-cm-16-fleksibilno-c2te-25kg-1',
  feroTerm: 'https://www.fero-term.hr/product/ljepilo-fleksibilno-ceresit-cm-16-c2te-25-kg.html',
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
}

type PriceRow = [string, number, number, string, string];
const picks = [DEFAULT_EAN, GLUE_EAN, '8004399331204'];
// The CSV importer matches Pevex and Konzum. CM 16 uses Fero-Term as its second source.
const rows: PriceRow[] = [
  ...(snapshot as PriceRow[]),
  [GLUE_EAN, 1509, 1759, 'Ceresit CM 16 C2TE, 25 kg', 'Ljepilo fleksibilno Ceresit CM 16 C2TE, 25 kg'],
];
export const products = rows
  .map(([ean, first, second, name, alternate]) => ({
    ean,
    first,
    second,
    name,
    alternate,
    low: Math.min(first, second),
    gap: Math.abs(first - second),
    search: normalize([name, alternate, ean].join(' ')),
  }))
  .sort((a, b) => {
    const rank = (ean: string) => (picks.includes(ean) ? picks.indexOf(ean) : picks.length);
    return rank(a.ean) - rank(b.ean) || b.gap - a.gap;
  });

export type PriceProduct = (typeof products)[number];
export function findProducts(query: string) {
  const terms = query.split(/\s+/).map(normalize).filter(Boolean);
  return products.filter((p) => terms.every((term) => p.search.includes(term)));
}

export function compare(product: PriceProduct, count: string, costA: string, costB: string) {
  const a = parseCents(costA);
  const b = parseCents(costB);
  if (!/^[1-9]\d{0,3}$/.test(count) || a === null || b === null) return null;
  const first = product.first * Number(count) + a;
  const second = product.second * Number(count) + b;
  return { first, second, gap: Math.abs(first - second) };
}

export type PriceTargets = Record<string, number>;
export function loadTargets(): PriceTargets {
  try {
    const saved = JSON.parse(localStorage.getItem(TARGET_KEY) || '{}');
    return Object.fromEntries(
      products.flatMap(({ ean }) =>
        Number.isSafeInteger(saved?.[ean]) && saved[ean] > 0 && saved[ean] < 1e9 ? [[ean, saved[ean]]] : [],
      ),
    );
  } catch {
    return {};
  }
}
