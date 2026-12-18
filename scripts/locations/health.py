"""Generate search-only DGU address points for reviewed healthcare premises.

Inputs are local snapshots. No names, contacts or old coordinates are exported.
Review the independent address evidence before adding a new building.
"""
import argparse
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from uuid import UUID

OUT = Path(__file__).resolve().parents[2] / 'src' / 'data' / 'health-points.json'
DGU = 'https://geoportal.dgu.hr/services/atom/ad/xml'
FAMILY = 'https://www.dzzdzup.hr/obiteljska-medicina'
DENTAL = 'https://www.dzzdzup.hr/dentalna-medicina'
COUNTY = ('https://www.zadarska-zupanija.hr/upravni-odjeli/upravni-odjel-za-zdravstvo/'
          'ordinacija-primarne-zdravstvene-za%C5%A1tite-po-djelatnostima-i-lokacijama/')
HZZO = ('https://hzzo.hr/zdravstvena-zastita/zdravstvena-zastita-pokrivena-obveznim-'
        'zdravstvenim-osiguranjem/ugovoreni')

# Keyed by the directory spelling after harmless normalization. Each address and
# department category needs independent evidence in addition to the DGU register.
# Reviewed on 2026-12-18. HZZO list dated 2026-11-30.
PREMISES = {
    'bolnica': {
        'boze pericica 5 zadar': 'https://www.bolnica-zadar.hr/o-nama/kontakt/',
    },
    'opca': {
        'molatska 11 zadar': FAMILY,
        'frana alfirevica 8 zadar': FAMILY,
        'hrvatskih branitelja 56 policnik': COUNTY + 'op%C4%87a-obiteljska-medicina',
        'prosika 17 pag': FAMILY,
        'stankovci 232 stankovci': FAMILY,
        'stjepana radica 14 benkovac': FAMILY,
        'hrvatskih branitelja 12 sukosan': FAMILY,
        'm ivanica 6 biograd na moru': FAMILY,
        'starigradskih zidara 7 starigrad': FAMILY,
        'bozava 30 bozava': FAMILY,
        'i broj 14 galovac': FAMILY,
        'rine aras 1 zadar': HZZO,
        'palih rodoljuba 2 zadar': FAMILY,
        'put zgona 5 kozino': FAMILY,
        'trg tome bulica 1 bibinje': FAMILY,
        'rudera boskovica 6 zadar': FAMILY,
        'ivana pavla ii 46 privlaka': HZZO,
        'sv lovre 16 kali': FAMILY,
        's radica 14 benkovac': FAMILY,
        'franje tudmana 31 vrsi': FAMILY,
        'p zoranica 61 jasenice': COUNTY + 'op%C4%87a-obiteljska-medicina',
    },
    'dentalna': {
        'molatska 11 zadar': DENTAL,
        'put murvice 14 zadar': 'https://ordinacija.vecernji.hr/adresar/',
        'zrinsko frankopanska 38 zadar': 'https://infobiz.fina.hr/',  # MBO 80507441
        'domovinskog rata 4 zadar': 'https://infobiz.fina.hr/',  # MBO 80181953
        'obala kneza trpimira 58 zadar': 'https://www.halo-doktore.hr/',
        'put matije gupca 33 zadar': 'https://zdc.hr/en/zdc_tim.html',
        'svetog vinka paulskog 20 zadar': 'https://www.kranjcevic-bubica.com/kontakt/',
        'put matije gupca 1 zadar': 'https://www.dental-dekorti.hr/kontakt/',
        'svetog vinka paulskog 32 zadar': 'https://dental-centar-mirakul.hr/kontakt/',
        'put murata 12 zadar': 'https://www.zaradent.hr/',
        'hrvoja custica 88b zadar': 'https://www.dentalzadar.hr/kontakt/',
        'postrojbi specijalne policije 19 zadar': 'https://www.cdmz.hr/kontakt/',
        'franje fanceva 22b zadar': 'https://www.milardovicdental.hr/hr',
        'rudera boskovica 4 zadar': 'https://www.ordinacija-sladovic.hr/kontakt',
        'ante kovacica 10 zadar': 'https://www.poliklinika-nika.hr/hr/stomatolog-zadar/kontakt',
        'savarska 11 zadar': 'https://www.dentalsapun.com/',
        'brace vranjana 9 zadar': HZZO,
        'polacisce 2 zadar': 'https://dentalmileticzadar.com/kontakt/',
        'benkovacka cesta 42 zadar': HZZO,
        'lovre matacica 50 zadar': HZZO,
        'nadbiskupa nikole matafara 2a zadar': 'https://dentaldezulovic.hr/',
        'put murvice 12c zadar': 'https://www.kolegadental.com/',
        'andrije medulica 1 zadar': HZZO,
        'molatska 11a zadar': COUNTY + 'dentalna-medicina',
        'zrinsko frankopanska 20a zadar': 'https://www.nika-medical.com/',
        'kralja stjepana drzislava 10 zadar': 'https://insuladent.hr/kontakt/',
        'romansa 24b zadar': 'https://www.mdentalcentar.com.hr/',
        'svete marije 68 zadar': 'https://panjoldental.com/',
        'rikarda katalinica jeretova 7a zadar': 'https://bkdental.hr/lokacija',
        'put nina 78a zadar': 'https://provjera.hr/tvrtka/dens-zadar-doo',
        'obala kneza trpimira 21a zadar': 'https://apexdental.hr/kontakt',
        'trg sv simuna i tadije 6 zadar': 'https://imovina.grad-zadar.hr/poslovni-prostori?page=5',
        'obala kneza trpimira 25 zadar': HZZO,
        'susina 1 vir': HZZO,
        'hrvatskih branitelja 56 policnik': COUNTY + 'dentalna-medicina',
        'lazaretska 6 preko': HZZO,
        'bana josipa jelacica 16a pag': 'https://provjera.hr/tvrtka/dentalna-ordinacija-sion-doo',
        'prosika 17 pag': HZZO,
        'starigradskih zidara 7 starigrad paklenica': DENTAL,
        'trg dr franje tudmana 6 skabrnja': DENTAL,
        'stjepana radica 37 obrovac': HZZO,
        'sali iii k br 20 sali': DENTAL,
        'polaca 231 polaca': HZZO,
        'stankovci 232 stankovci': COUNTY + 'dentalna-medicina',
        'stjepana radica 14 benkovac': HZZO,
        'petra zoranica 61 maslenica jasenice': HZZO,
        'meduliceva 1 zadar': DENTAL,
    },
}

# Explicit aliases apply to one full address only. House number and suffix are
# always checked separately. No inferred town, interpolation or fuzzy search.
ALIASES = {
    'frana alfirevica 8 zadar': 'frane alfirevica 8 zadar',
    'put matije gupca 33 zadar': 'matije gupca 33 zadar',
    'put matije gupca 1 zadar': 'matije gupca 1 zadar',
    'svetog vinka paulskog 20 zadar': 'sv vinka paulskog 20 zadar',
    'svetog vinka paulskog 32 zadar': 'sv vinka paulskog 32 zadar',
    'postrojbi specijalne policije 19 zadar': 'postrojbi specijalne policije zadar 19 zadar',
    'svete marije 68 zadar': 'sv marije 68 zadar',
    'trg sv simuna i tadije 6 zadar': 'trg sv sime i tadije 6 zadar',
    'hrvatskih branitelja 56 policnik': 'hrvatskih branitelja 56 murvica',
    'bana josipa jelacica 16a pag': 'bana j jelacica 16a pag',
    'starigradskih zidara 7 starigrad paklenica': 'starigradskih zidara 7 starigrad',
    'sali iii k br 20 sali': 'sali iii 20 sali',
    'petra zoranica 61 maslenica jasenice': 'maslenica petra zoranica 61 maslenica',
    'p zoranica 61 jasenice': 'maslenica petra zoranica 61 maslenica',
    'meduliceva 1 zadar': 'andrije medulica 1 zadar',
    'm ivanica 6 biograd na moru': 'matije ivanica 6 biograd na moru',
    'i broj 14 galovac': 'galovac i 14 galovac',
    's radica 14 benkovac': 'stjepana radica 14 benkovac',
    'franje tudmana 31 vrsi': 'dr franje tudmana 31 vrsi',
}

# These two already have individual corroborated OSM features in check.py.
EXISTING = {'bfe841ec-f561-4a68-b6c2-6f740a8413e8', '28376fd4-57a2-4155-a70d-9dde4f0b0ad6'}


def key(value):
    """Preserve the house suffix. Reject ambiguous compounds and non-numbered sites."""
    if not value or re.search(r'[/();]|\d\s*[-–]\s*\d', value):
        return ''
    text = unicodedata.normalize('NFD', value.lower().replace('đ', 'd'))
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn')
    text = re.sub(r'\b23\d{3}\s+(?=[a-z])', ' ', text)
    text = re.sub(r'\b(?:ul|ulica|hrvatska|croatia)\b', ' ', text)
    text = re.sub('[^a-z0-9]+', ' ', text).strip().replace('a g matosa', 'antuna gustava matosa')
    text = re.sub(r'(\d+) ([a-z])\b', r'\1\2', text)
    return text if number(text) else ''


def number(address):
    matches = re.findall(r'\b\d+[a-z]?\b', address)
    return matches[0] if len(matches) == 1 else None


def generate(rows, dgu, previous=None):
    index = defaultdict(list)
    for address, lat, lng in dgu:
        normalized = key(address)
        if normalized:
            index[normalized].append((lat, lng))
    points, counts = [], Counter()
    seen = set()
    for row in rows:
        ident = str(UUID(row['id']))
        if ident in seen:
            raise ValueError('Duplicate health ID')
        seen.add(ident)
        if ident in EXISTING:
            counts['existing_osm'] += 1
            continue
        original = row.get('address')
        normalized = key(original)
        official = ALIASES.get(normalized, normalized)
        if not normalized or number(normalized) != number(official):
            counts['no_single_number'] += 1
            continue
        candidates = index.get(official, [])
        if len(candidates) != 1 or (official != normalized and index.get(normalized)):
            counts['no_unique_dgu'] += 1
            continue
        if normalized not in PREMISES.get(row['subcategory'], {}):
            counts['needs_facility_review'] += 1
            continue
        lat, lng = candidates[0]
        if previous is not None and previous.get('hp-' + ident) != (original, lat, lng):
            counts['new_or_changed'] += 1
            continue
        if not (43.55 < lat < 45 and 14.4 < lng < 16.3):
            raise ValueError('DGU coordinates outside region')
        points.append({'id': 'hp-' + ident, 'address': original, 'lat': lat, 'lng': lng,
                       'source': DGU, 'kind': 'address-point'})
        counts[row['subcategory']] += 1
    return sorted(points, key=lambda point: point['id']), counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('audit', type=Path)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--reviewed', action='store_true',
                        help='Include new or changed IDs after checking their premises and source URLs')
    args = parser.parse_args()
    rows = json.loads((args.audit / 'health_places.json').read_text(encoding='utf-8'))
    dgu = json.loads((args.audit / 'dgu.checked.json').read_text(encoding='utf-8'))
    previous = None
    if not args.reviewed:
        previous = {p['id']: (p['address'], p['lat'], p['lng'])
                    for p in json.loads(OUT.read_text(encoding='utf-8'))}
    points, counts = generate(rows, dgu, previous)
    print(f'{len(rows)} rows, {len(points)} address points, '
          f'{len({(p["lat"],p["lng"]) for p in points})} buildings', dict(counts))
    if args.write:
        if previous and len(points) != len(previous):
            raise ValueError('Health points changed. Check the source and rerun after review.')
        if not points:
            raise ValueError('Empty result. Review the input snapshots.')
        OUT.write_text(json.dumps(points, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
