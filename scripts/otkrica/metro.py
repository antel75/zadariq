"""Pronađi padove MPC-a u METRO-u Murvica, uključujući artikle na vagu."""

import csv
import io
import re
from datetime import datetime, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile

from cjenici import Links, cents, money, read_source

BASE = "https://metrocjenik.com.hr/"
ARCHIVE = Path(__file__).resolve().parents[2] / ".otkrica" / "metro"
FILE = re.compile(r"prodajno_skladiste_cash_and_carry_METRO_(\d{8})T[0-2]\d[0-5]\d_S15_MURVICA_IK_2(?:%2[Cc]|,)_ZADAR\.csv")
DAY = timedelta(days=1)


def files(index, today):
    links = Links()
    links.feed(index)
    days = {}
    for href in links.urls:
        match = FILE.fullmatch(href)
        if not match:
            continue
        day = datetime.strptime(match[1], "%Y%m%d").date()
        if today - 8 * DAY <= day <= today:
            days.setdefault(day, set()).add(href)
    if not days:
        raise ValueError("Nema aktualnih datoteka za METRO S15 Murvica.")
    return days


def parse(text):
    reader = csv.DictReader(io.StringIO(text, newline=""), strict=True)
    identity = ("SIFRA", "BARKOD", "NAZIV", "MARKA", "NETO_KOLICINA", "JED_MJERE")
    fields = reader.fieldnames or []
    if not set(identity + ("MPC",)).issubset(fields) or len(fields) != len(set(fields)):
        raise ValueError("METRO je promijenio zaglavlje.")
    seen, products = set(), {}
    for row in reader:
        if None in row or None in row.values():
            raise ValueError(f"Nepotpun redak {reader.line_num} u METRO cjeniku.")
        key = tuple(" ".join(row[k].split()) for k in identity)
        code, barcode, name, _, quantity, unit = key
        price = cents(row["MPC"].strip())
        if not (code.isdigit() and barcode.isdigit() and name and quantity and unit
                and all(part.isprintable() for part in key if part)):
            continue
        if key in seen:
            products.pop(key, None)
            continue
        seen.add(key)
        if price:
            products[key] = price
    if not products:
        raise ValueError("METRO nema upotrebljivih cijena.")
    return products


def products(filename, offline=False):
    if not FILE.fullmatch(filename):
        raise ValueError("Nepoznata datoteka za Murvicu.")
    path = ARCHIVE / filename
    if path.exists():
        return parse(path.read_text(encoding="utf-8"))
    if offline:
        raise ValueError("Nedostaje lokalni cjenik za Murvicu.")
    text = read_source(BASE + filename)
    data = parse(text)
    ARCHIVE.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile("w", dir=ARCHIVE, encoding="utf-8", delete=False) as tmp:
        tmp.write(text)
    Path(tmp.name).replace(path)
    return data


def drops(current, history):
    # history[0] je točno prethodni dan. Za novost tražimo i niži minimum
    # od svih dodatnih presjeka iz proteklog tjedna koje već imamo.
    result = []
    for key in current.keys() & history[0].keys():
        prior = [p[key] for p in history if key in p]
        price, floor = current[key], min(prior)
        if floor - price >= 200 and price * 5 <= floor * 4:
            result.append((floor - price, key, price, prior[0], floor, len(prior)))
    return sorted(result, reverse=True)


def report(today, offline=False):
    if offline:
        index = "".join(f'<a href="{p.name}">' for p in ARCHIVE.glob("*.csv") if FILE.fullmatch(p.name))
    else:
        index = read_source(BASE)
    days = files(index, today)
    day = today if today in days else today - DAY
    history = []
    for offset in range(8):
        d = day - offset * DAY
        names = days.get(d, set())
        if len(names) != 1:
            if offset <= 1:
                raise ValueError(f"Za {d} nije pronađen jednoznačan cjenik za Murvicu.")
            continue
        name = next(iter(names))
        if offset <= 1 or (ARCHIVE / name).exists():
            history.append((name, products(name, offline)))
    current, previous = history[0][1], history[1][1]
    matches = len(current.keys() & previous.keys())
    if not matches:
        raise ValueError("Nema zajedničkih artikala u dva cjenika za Murvicu.")
    changes = drops(current, [data for _, data in history[1:]])
    if day != today:
        print(f"ARHIVA · Cijene za danas ({today}) nisu potvrđene.")
    print(f"METRO Murvica · {day - DAY} → {day} · usporedivo {matches} · prag 20 % i 2 € · kandidata {len(changes)}")
    for delta, key, price, prior, floor, count in changes[:10]:
        code, _, title, _, quantity, unit = key
        print(f"• {title} · {quantity} · šifra {code} · {money(prior)} → {money(price)} "
              f"· pad {money(delta)} prema ranijem minimumu {money(floor)} ({count}/7 dana)")
    if changes:
        print("Provjeriti MPC, jedinicu, karticu kupca, uvjete i zalihu. Cjenik ne jamči dostupnost.")
    for name, _ in history[:2]:
        print(BASE + name)
