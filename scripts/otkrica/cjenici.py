"""Urednička usporedba Pevex weba i Konzuma u Zadru, bez objave."""

import argparse
import csv
import io
import json
import re
import subprocess
from datetime import date, datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from zoneinfo import ZoneInfo


PEVEX = "Pevex"
KONZUM = "Konzum"
# Izvorni nazivi arhivskih datoteka identificiraju prodajno mjesto i dan.
SOURCES = {
    PEVEX: ("www.pevex.hr", r"73660371074_webshop_www-pevex-hr_store-3_ROBA_\d+_(\d{8})_\d{4}\.csv"),
    KONZUM: ("d2depcln7eup0h.cloudfront.net",
             r"(\d{8})-62226620908,HIPERMARKET,[^,]*23000 ZADAR,SUPER-3280,ROBA,\d+,\1_\d{4}\.CSV"),
}
ZAGREB = ZoneInfo("Europe/Zagreb")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href")
        if tag == "a" and href:
            self.urls.add(href)


def discover(day):
    if day > datetime.now(ZAGREB).date():
        raise ValueError("Datum cjenika je u budućnosti.")
    # U arhivi iz prosinca 2026. Pevex ima imena s datumom i oznakom 1000.
    # Ne koristimo aktualni.csv jer ta poveznica ne potvrđuje datum.
    pevex = ("https://www.pevex.hr/Documents/cjenici/store-3/"
             f"73660371074_webshop_www-pevex-hr_store-3_ROBA_0001_{day:%Y%m%d}_1000.csv")
    base = f"https://www.konzum.hr/cjenici?date={day.isoformat()}"
    page = base
    for number in range(1, 21):
        links = Links()
        links.feed(read_source(page))
        matches = set()
        for href in links.urls:
            if "SUPER-3280,ROBA," not in href:
                continue
            url = urljoin(base, href)
            if snapshot_day(url, KONZUM) == day:
                matches.add(url)
        if len(matches) > 1:
            raise ValueError("Više cjenika za istu poslovnicu. Odaberi ručno.")
        if matches:
            return pevex, matches.pop()
        page = f"{base}&page={number + 1}"
        if not any(urljoin(base, href) == page for href in links.urls):
            break
    raise ValueError(f"Nema cjenika za Konzum Zadar 3280 za {day}. Provjeri datum objave.")


def snapshot_day(source, shop):
    url = urlsplit(source)
    host, pattern = SOURCES[shop]
    directory = "/Documents/cjenici/store-3/" if shop == PEVEX else "/"
    if (url.scheme or url.netloc) and (
        url.scheme != "https" or url.netloc != host or url.query or url.fragment
        or unquote(url.path).rpartition("/")[0] + "/" != directory
    ):
        raise ValueError(f"{shop} treba izvorni HTTPS URL arhivskog cjenika s {host}.")
    match = re.fullmatch(pattern, unquote(Path(url.path).name))
    if not match:
        raise ValueError(f"{shop} ima nepoznat naziv datoteke ili pogrešno prodajno mjesto.")
    day = datetime.strptime(match[1], "%Y%m%d").date()
    if day > datetime.now(ZAGREB).date():
        raise ValueError("Datum cjenika je u budućnosti.")
    return day


def read_source(source):
    if urlsplit(source).scheme:
        # Pevexov TLS ne radi na svim macOS inačicama Pythona.
        return subprocess.check_output([
            "curl", "--disable", "--fail", "--silent", "--show-error",
            "--max-time", "45", "--max-filesize", "50000000", "--", source,
        ]).decode("utf-8-sig")
    return Path(source).read_text(encoding="utf-8-sig")


def valid_ean(code):
    if not re.fullmatch("[0-9]{13}", code) or code == "0000000000000":
        return False
    return sum(int(d) * (1 if i % 2 == 0 else 3) for i, d in enumerate(code)) % 10 == 0


def cents(value):
    if not re.fullmatch(r"[0-9]+([.,][0-9]{1,2})?", value):
        return 0
    euros, _, fraction = value.replace(",", ".").partition(".")
    return int(euros) * 100 + int(fraction.ljust(2, "0"))


def parse(text, shop):
    reader = csv.DictReader(io.StringIO(text, newline=""), delimiter=";", strict=True)
    name = "naziv" if shop == PEVEX else "naziv proizvoda"
    fields = {name, "barkod", "ean barkod", "maloprodajna cijena"}
    if shop == PEVEX:
        fields.add("dostupnost")
    headers = [v.lower().replace("_", " ").strip() for v in reader.fieldnames or []]
    if not fields.issubset(headers) or len(set(headers)) != len(headers):
        raise ValueError(f"{shop} je promijenio format cjenika.")
    reader.fieldnames = headers
    products, seen = {}, set()
    for row in reader:
        if None in row or None in row.values():
            raise ValueError(f"{shop} ima neispravan redak {reader.line_num}.")
        ean = row["ean barkod"].strip() or row["barkod"].strip()
        if not valid_ean(ean):
            continue
        if ean in seen:
            products.pop(ean, None)  # Dvosmislene parove izostavi u cijelosti.
            continue
        seen.add(ean)
        if shop == PEVEX and row["dostupnost"].strip().lower() != "dostupno":
            continue
        price = cents(row["maloprodajna cijena"].strip())
        description = " ".join(row[name].split())
        if not description.isprintable():
            continue
        if price and description:
            products[ean] = (price, description)
    return products


def compare(pevex, konzum):
    date = snapshot_day(pevex, PEVEX)
    if date != snapshot_day(konzum, KONZUM):
        raise ValueError("Datumi cjenika se razlikuju.")
    a = parse(read_source(pevex), PEVEX)
    b = parse(read_source(konzum), KONZUM)
    rows = [[code, a[code][0], b[code][0], a[code][1], b[code][1]] for code in a.keys() & b.keys()]
    if not rows:
        raise ValueError("Nema podudarnih barkodova. Provjeri izvore.")
    return date, sorted(rows, key=lambda row: (row[3].lower(), row[0]))


def money(c):
    return f"{c // 100},{c % 100:02d} €"


def report(day, rows):
    print(f"{day:%d. %m. %Y.} · Pevex web i Konzum Zadar 3280 · {len(rows)} parova")
    print("Za ručnu provjeru · najmanje 2 € i 20 % razlike prema višoj cijeni")
    for shop, i, j in [(PEVEX, 1, 2), (KONZUM, 2, 1)]:
        lower = [r for r in rows if r[i] < r[j]]
        picks = [r for r in lower if r[j] - r[i] >= 200 and 5 * r[i] <= 4 * r[j]]
        print(f"\n{shop} · jeftinije {len(lower)} · kandidata {len(picks)} · najveće razlike")
        for r in sorted(picks, key=lambda x: x[i] - x[j])[:10]:
            print(f"{r[0]}  {money(r[i])} prema {money(r[j])}  Δ {money(r[j]-r[i])}  {r[3]} / {r[4]}")
    print("\nProvjeriti pakiranje, zalihe, uvjete popusta i dostavu prije preporuke.")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    dates = cli.add_mutually_exclusive_group()
    dates.add_argument("--datum", type=date.fromisoformat, metavar="GGGG-MM-DD",
                       help="Pronađi javne cjenike za zadani dan")
    dates.add_argument("--danas", action="store_true", help="Današnji datum u Zagrebu")
    cli.add_argument("pevex", nargs="?", help="Izvorni CSV ili arhivski URL Pevex weba")
    cli.add_argument("konzum", nargs="?", help="Izvorni CSV ili arhivski URL Konzuma Zadar 3280")
    cli.add_argument("--izvoz", type=Path, help="Novi JSON s parovima za pregled")
    args = cli.parse_args()
    try:
        requested = datetime.now(ZAGREB).date() if args.danas else args.datum
        if requested:
            if args.pevex or args.konzum:
                cli.error("Odaberi datum ili zadaj dva cjenika.")
            pevex, konzum = discover(requested)
        elif args.pevex and args.konzum:
            pevex, konzum = args.pevex, args.konzum
        else:
            cli.error("Zadaj --danas, --datum GGGG-MM-DD ili dva cjenika.")
        day, rows = compare(pevex, konzum)
        print(pevex, konzum, sep="\n")
        report(day, rows)
        if args.izvoz:
            with args.izvoz.open("x", encoding="utf-8") as file:
                json.dump(rows, file, ensure_ascii=False, separators=(",", ":"))
    except subprocess.CalledProcessError as error:
        cli.error(f"Nije moguće preuzeti {error.cmd[-1]}. Provjeri datum ili zadaj dva CSV-a.")
    except (OSError, ValueError, csv.Error) as error:
        cli.error(str(error))


if __name__ == "__main__":
    main()
