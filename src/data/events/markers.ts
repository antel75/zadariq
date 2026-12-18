// © OpenStreetMap contributors (ODbL), DGU INSPIRE addresses, 2026-12-18.
// Pin the landmark, not a guessed door or an inferred route to the venue.
const markers: Record<string, [number, number, string]> = {
  'okolica|Ulica Glagoljaša 5|Tkon': [43.921574, 15.417368, 'DGU/Ulica glagoljaša 5 Tkon'],
  'okolica|Obala tamarisa 26|Pašman': [43.95352, 15.388022, 'DGU/Obala tamarisa 26 Pašman'],
  'sibenik|Perivoj Roberta Visianija': [43.7338589, 15.8928708, 'way/80282503'],
  'sibenik|Ispred katedrale sv. Jakova': [43.7356569, 15.8890991, 'way/162544749'],
  'okolica|Trg Gornja vrata|Sukošan': [44.0463011, 15.311212, 'way/221520114'],
  'okolica|Trg sv. Jure|Vir': [44.2977634, 15.0854355, 'way/942280818'],
  'okolica|Marina Kornati|Biograd na Moru': [43.9418034, 15.4422458, 'relation/6692459'],
  'okolica|Zaton Holiday Resort|Zaton kraj Nina': [44.2338829, 15.168178, 'way/712502477'],
  'zadar|D-Marin Borik, Puntamika': [44.1297932, 15.2100886, 'way/185016124'],
  'zadar|Crkva sv. Šime': [44.1133699, 15.2287081, 'way/363291215'],
  'zadar|Kopnena vrata': [44.1121044, 15.2284535, 'way/363196465'],
  'zadar|Crkva sv. Krševana': [44.1160722, 15.2263857, 'way/146454692'],
  'zadar|Crkva sv. Nikole': [44.1170704, 15.2214833, 'way/364215002'],
  'zadar|Katedrala sv. Stošije': [44.1162029, 15.2244434, 'way/146453824'],
  'zadar|Dvorana braće Bersa': [44.1134441, 15.2281562, 'way/363225819'],
  'zrce|Plaža Zrće|Novalja': [44.5393397, 14.9161896, 'way/38630995'],
  'zrce|Papaya Club|Novalja': [44.5389627, 14.9140563, 'node/457573765'],
  'tisno|The Garden Resort': [43.8000969, 15.6571124, 'node/4435841307'],
};

export function venueMarker(event: {region: string; venue?: string; location?: string}) {
  const marker = markers[[event.region, event.venue, event.location].filter(Boolean).join('|')];
  return marker ? [marker[0], marker[1]] : undefined;
}
