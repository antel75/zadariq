"""Read DGU AD/3035 export locally for cross-checks. Keep extracted data outside public/."""
from pathlib import Path
import re, json, zipfile, sys
from pyproj import Transformer

def records(stream):
    remaining = b''
    while chunk := stream.read(1024 * 1024):
        rows = (remaining + chunk).split(b'</wfs:member>')
        remaining = rows.pop()
        for row in rows:
            if re.search(rb' 23[0-9]{3} ', row):
                name = re.search(rb'<ad:alternativeIdentifier>([^<]+)<',row)
                coordinates = re.search(rb'<gml:pos>([^<]+)<',row)
                if name and coordinates:
                    yield re.split(r' 23[0-9]{3} ', name[1].decode(), maxsplit=1)[0], list(map(float, coordinates[1].split()))

if __name__ == '__main__':
    source = Path(sys.argv[1])
    convert = Transformer.from_crs(3035, 4326)
    with zipfile.ZipFile(source) as archive, archive.open('Address.gml') as entries:
        rows = [[name, *[round(v,6) for v in convert.transform(*xy)]] for name, xy in records(entries)]
    print(len(rows),rows[:2])
    source.with_suffix('.checked.json').write_text(json.dumps(rows,ensure_ascii=False))
