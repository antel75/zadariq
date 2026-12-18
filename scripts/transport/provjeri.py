"""Read-only revision check for the published links. Never updates review dates."""
import hashlib
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from html import unescape
from pathlib import Path
from urllib.parse import quote, urljoin
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'src' / 'data' / 'transport'


def read(name):
    return json.loads((DATA / (name + '.json')).read_text(encoding='utf-8'))


hashes = json.loads(Path(__file__).with_name('hashes.json').read_text(encoding='utf-8'))
sources, review = read('sources'), read('review')
urban = set(read('city-pdfs').values())
regional = {row['url'] for row in read('suburbs')}
sea = {row[2] for row in read('sailing')}
today = datetime.now(ZoneInfo('Europe/Zagreb')).date()
issues = []


def fetch(url):
    # Only download complete PDF files if their contents need a checksum.
    request = Request(quote(url, safe=':/%?&='), headers={'User-Agent': 'ZadarIQ link verification/1.0'})
    try:
        for attempt in range(2):
            try:
                with urlopen(request, timeout=16) as response:
                    raw = response.read(5 if url in regional else 4_000_000)
                break
            except OSError:
                if attempt:
                    raise
                time.sleep(2)
        if url in regional or url in urban or url in hashes:
            if not raw.startswith(b'%PDF'):
                raise ValueError('Nedostaje PDF')
            # Jadrolinija appends a different HTML timing comment after %%EOF on every request.
            if 'jadrolinija.hr' in url:
                raw = re.sub(rb'(?<=%%EOF)<!-- [0-9. ]+sec -->\s*$', b'', raw)
            if url in hashes and hashes[url] != hashlib.sha256(raw).hexdigest():
                raise ValueError('Promijenjen PDF, provjeriti polaske')
            return url, ''
        if not raw:
            raise ValueError('Prazan odgovor')
        return url, raw.decode('utf-8', 'replace')
    except (OSError, ValueError) as err:
        issues.append(f'{err} · {url}')
        return url, ''


def links(page):
    url = sources[page]
    return {urljoin(url, unescape(link)) for link in re.findall(
        r"""href\s*=\s*['"]([^'"]+)['"]""", pages[url], re.IGNORECASE)}


if __name__ == '__main__':
    all_urls = sorted(urban | regional | sea | set(hashes) | set(sources.values()))
    with ThreadPoolExecutor(max_workers=3) as pool:
        pages = dict(pool.map(fetch, all_urls))
    for page, known in [('city', urban), ('regional', regional)]:
        found = {url for url in links(page) if url.lower().endswith('.pdf')
                 and not re.search('cjenik|peron|popis-svih', url, re.I)}
        for url in sorted(known ^ found):
            issues.append(('Novi dokument' if url in found else 'Više nije u popisu') + ' · ' + url)
    if not urban <= set(hashes):
        issues.append('Nedostaju kontrolni zbrojevi gradskih linija.')
    ferry = {url for url in hashes if 'jadrolinija.hr' in url}
    next_year = str(int(review['ferryValidTo'][:4]) + 1)
    sailing_text = re.sub('<[^>]*>', '', pages[sources['preko']]).split('Korisne informacije')[0]
    if not ferry or not ferry <= links('preko') or re.search(r'Red plovidbe[^.]{0,80}' + next_year, sailing_text):
        issues.append('Provjeriti novi red plovidbe na liniji 431.')
    for url in links('notices') - set(sources.values()):
        if '/novost/' in url and re.search(r'(?<![0-9])(401|409|431|433|434|435|9403|9404|9405)(?![0-9])', url):
            issues.append('Pregledati obavijest za zadarsku liniju · ' + url)
    for url in sea:
        if 'jadrolinija.hr' in url and url not in links('preko'):
            issues.append('Promijenjena poveznica za otok · ' + url)
    for code in ('708230', '708231', '708232', '708233', '708234', '708239', '702301'):
        if code not in pages[sources['oil']]:
            issues.append('Provjeriti SMS broj ' + code)
    for key in ('busReviewBy', 'ferryValidTo'):
        if review[key] <= (today + timedelta(days=7)).isoformat():
            issues.append(f'Obnoviti raspored · {key} {review[key]}')
    print(f'{today} · {len(all_urls)} izvora · {len(hashes)} kontrolnih zbrojeva')
    print('Ručno provjeriti izmjene, prekide i cijene')
    for key in ('news', 'traffic', 'notices', 'oil'):
        print(sources[key])
    for issue in sorted(issues):
        print('! ' + issue)
    sys.exit(int(bool(issues)))
