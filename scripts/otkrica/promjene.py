"""Dnevni padovi cijena za uredničku provjeru. Ne objavljuje ponude."""

import argparse
import csv
import json
import subprocess
from datetime import date, datetime, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile

import cjenici


ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / ".otkrica" / "cijene"
SEED_DAY = date(2026, 12, 17)
SEED = ROOT / "src/lib/discover/prices-2026-12-17.json"
SEED_URLS = [
    "https://www.pevex.hr/Documents/cjenici/store-3/"
    "73660371074_webshop_www-pevex-hr_store-3_ROBA_0001_20261217_1000.csv",
    "https://d2depcln7eup0h.cloudfront.net/20261217-62226620908,HIPERMARKET,"
    "ULICA%20BLEIBUR%C5%A0KIH%20%C5%BDRTAVA%2017%2023000%20ZADAR,SUPER-3280,ROBA,125717,20261217_0525.CSV",
]
SHOPS = ("Pevex web", "Konzum Zadar 3280")
DAY = timedelta(days=1)
FETCH_ERRORS = (ValueError, csv.Error, subprocess.CalledProcessError)


def validate(day, snapshot):
    """Odbaci krivo datirane izvore i oštećen lokalni presjek prije usporedbe."""
    if not isinstance(snapshot, dict) or snapshot.get("date") != day.isoformat():
        raise ValueError(f"Neispravan datum spremljenog presjeka za {day}.")
    sources, rows = snapshot.get("sources"), snapshot.get("rows")
    if not isinstance(sources, list) or len(sources) != 2 or not rows or not isinstance(rows, list):
        raise ValueError(f"Nepotpun presjek za {day}.")
    for url, shop in zip(sources, (cjenici.PEVEX, cjenici.KONZUM)):
        if not isinstance(url, str) or not url.startswith("https://") or cjenici.snapshot_day(url, shop) != day:
            raise ValueError(f"Neispravan izvor za {shop} za {day}.")
    seen = set()
    for row in rows:
        if (not isinstance(row, list) or len(row) != 5
                or not isinstance(row[0], str) or not cjenici.valid_ean(row[0]) or row[0] in seen
                or not all(type(p) is int and p > 0 for p in row[1:3])
                or not all(isinstance(s, str) and s.strip() and s.isprintable() for s in row[3:])):
            raise ValueError(f"Neispravan ili ponovljen artikl za {day}.")
        seen.add(row[0])
    return snapshot


def saved(day):
    path = ARCHIVE / f"{day}.json"
    if path.exists():
        return validate(day, json.loads(path.read_text(encoding="utf-8")))
    if day == SEED_DAY:
        return validate(day, {"date": day.isoformat(), "sources": SEED_URLS,
                              "rows": json.loads(SEED.read_text(encoding="utf-8"))})
    return None


def obtain(day, offline):
    snapshot = saved(day)
    if snapshot:
        return snapshot
    if offline:
        raise ValueError(f"Nema spremljenog presjeka za {day}.")
    sources = cjenici.discover(day)
    actual, rows = cjenici.compare(*sources)
    snapshot = validate(day, {"date": actual.isoformat(), "sources": list(sources), "rows": rows})
    ARCHIVE.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=ARCHIVE, delete=False) as file:
        json.dump(snapshot, file, ensure_ascii=False, separators=(",", ":"))
    Path(file.name).replace(ARCHIVE / f"{day}.json")
    return snapshot


def drops(rows, history):
    """Prvi element povijesti mora biti presjek prethodnog kalendarskog dana."""
    indexes = [{r[0]: r for r in past["rows"]} for past in history]
    picks = []
    for row in rows:
        code = row[0]
        if not indexes or code not in indexes[0]:
            continue
        previous = [index[code] for index in indexes if code in index]
        # Ako je drugdje već bilo jednako jeftino, čitatelju to nije nova prilika.
        if min(row[1:3]) >= min(min(r[1:3]) for r in previous):
            continue
        for i, j in ((1, 2), (2, 1)):
            price = row[i]
            floor = min(r[i] for r in previous)
            if price > row[j] or floor - price < 200 or price * 5 > floor * 4:
                continue
            if any(r[i + 2].casefold() != row[i + 2].casefold() for r in previous):
                continue
            label = (f"{SHOPS[i-1]} · {row[i+2]} · EAN {code} · {cjenici.money(previous[0][i])} → "
                     f"{cjenici.money(price)} · prije najmanje {cjenici.money(floor)} "
                     f"({len(previous)}/7 dana) · pad od minimuma {cjenici.money(floor-price)} "
                     f"· {SHOPS[j-1]} {cjenici.money(row[j])}")
            picks.append((floor - price, label))
            break  # Isti barkod prikazati samo jednom ako su se cijene izjednačile.
    return sorted(picks, reverse=True)


def report(day, snapshot):
    print(f"{day} · Pevex web i Konzum Zadar 3280 · Ukupno parova {len(snapshot['rows'])}")
    history = []
    for offset in range(1, 8):
        past = saved(day - offset * DAY)
        if past:
            history.append(past)
        elif offset == 1:
            break
    if not history:
        print(f"Nema presjeka za {day - DAY}. Pad cijene nije moguće utvrditi.")
    else:
        previous = {row[0] for row in history[0]["rows"]}
        common = [row for row in snapshot["rows"] if row[0] in previous]
        picks = drops(common, history)
        print(f"Broj artikala za usporedbu s cjenicima za {day - DAY} · {len(common)}")
        if not common:
            print("Nema zajedničkih barkodova. Pad cijene nije moguće utvrditi.")
        else:
            print(f"Kandidati · {len(picks)} · tražimo barem 20 % i 2 € ispod prethodnog "
                  "minimuma iste trgovine u dostupnim presjecima.")
        for _, label in picks[:3]:
            print(f"• {label}")
        if picks:
            print("Prije preporuke provjeri pakiranje, zalihu u Zadru, uvjete i dostavu.")
    for data in [snapshot] + history[:1]:
        print(f"Izvori za {data['date']}", *data["sources"], sep="\n")


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--datum", type=date.fromisoformat, metavar="GGGG-MM-DD",
                     help="Samo zadani dan. Bez ove opcije provjerava danas pa po potrebi jučer.")
    cli.add_argument("--offline", action="store_true", help="Koristi samo spremljene presjeke.")
    args = cli.parse_args(argv)
    today = datetime.now(cjenici.ZAGREB).date()
    day = args.datum or today
    if day > today:
        cli.error("Datum cjenika je u budućnosti.")
    try:
        try:
            snapshot = obtain(day, args.offline)
        except FETCH_ERRORS as error:
            if args.datum:
                raise
            print(f"Današnji presjek za {day} nije dostupan. {error}")
            day -= DAY
            snapshot = obtain(day, args.offline)
        if day < today:
            print(f"ARHIVA · Podaci za {day}. Cijene za danas ({today}) nisu potvrđene.")
        report(day, snapshot)
    except FETCH_ERRORS + (OSError,) as error:
        cli.error(str(error))


if __name__ == "__main__":
    main()
