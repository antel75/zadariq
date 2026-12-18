"""Javni programi i objavljeni termini za uredničku provjeru."""

import json
import re
from datetime import datetime, timedelta
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
from zoneinfo import ZoneInfo


URLS = {
    "zadar": "https://www.zadar.hr/hr/dogadanja",
    "sibenik": "https://adventurasibenik.hr/",
    "scuka": "https://www.prsutarnascuka.com/obisk/",
}
ZAGREB = ZoneInfo("Europe/Zagreb")


class Blocks(HTMLParser):
    """Čuvaj granice kartica, odlomaka i JSON-LD skripti."""

    def __init__(self, source):
        super().__init__()
        self.source = source
        self.blocks = []
        self.tag = None
        self.parts = []
        self.field = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if self.tag:
            if self.source == "zadar" and tag in ("h2", "span") and not self.field:
                self.field = tag
                self.parts.append([tag, ""])
            elif tag == "br":
                self.handle_data(" ")
            return
        if ((self.source == "zadar" and tag == "a"
             and "c-postcard" in (attrs.get("class") or "").split())
                or (self.source == "sibenik" and tag == "script"
                    and attrs.get("type") == "application/ld+json")
                or (self.source == "scuka" and tag == "p")):
            self.tag, self.parts = tag, []

    def handle_data(self, data):
        if self.field:
            self.parts[-1][1] += data
        elif self.tag and self.source != "zadar":
            self.parts.append(data)

    def handle_endtag(self, tag):
        if self.tag == tag:
            self.blocks.append(self.parts if self.source == "zadar" else "".join(self.parts))
            self.tag = None
            self.field = None
        elif tag == self.field:
            self.field = None


def _zadar(blocks, now):
    for block in blocks:
        titles = [" ".join(text.split()) for tag, text in block if tag == "h2" and text.strip()]
        lines = [text.strip() for tag, text in block if tag == "span"]
        if len(titles) != 1 or "Datum" not in lines:
            raise ValueError("Nepotpuna kartica događanja.")
        values = lines[lines.index("Datum") + 1:]
        dates = re.fullmatch(r"(\d{2}-\d{2}-\d{4})(?:\s*[-–]\s*(\d{2}-\d{2}-\d{4}))?",
                             values[0] if values else "")
        if not dates:
            raise ValueError("Nepoznat datum događanja.")
        start = datetime.strptime(dates[1], "%d-%m-%Y").date()
        end = datetime.strptime(dates[2] or dates[1], "%d-%m-%Y").date()
        if start > end:
            raise ValueError("Kraj događanja prije početka.")
        if end >= now.date():
            yield titles[0], start, end, URLS["zadar"]


def _scuka(blocks, now):
    recognized = False
    available = {}
    for block in blocks:
        line = " ".join(block.split()).casefold()
        match = re.fullmatch(r"(\d{1,2}\.\d{1,2}\.\d{4})\.?\s*[-–—]\s*(.+)", line)
        if not match:
            continue
        day = datetime.strptime(match[1], "%d.%m.%Y").date()
        # Pozitivne oznake iz cjenika, uključujući zatipak "tereminov".
        opened = match[2] in ("prosti termini", "le še nekaj prostih terminov",
                              "le še nekaj prostih tereminov")
        recognized |= opened or bool(re.search(r"razprod|zaseden|odpoved|ni (več )?prost", match[2]))
        # Ako se dva opisa istog dana razilaze, ne nudimo ga.
        available[day] = opened and available.get(day, True)
    if not recognized:
        raise ValueError("Nema prepoznatljivog rasporeda pršutarne.")
    for day, opened in available.items():
        if opened and day >= now.date() + timedelta(days=2):
            yield "Pršutarna Ščuka · obilazak i degustacija", day, day, URLS["scuka"]


def _sibenik(blocks, now):
    recognized = False
    for block in blocks:
        items = json.loads(block)
        if isinstance(items, dict):
            items = items.get("@graph", [items])
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict) or item.get("@type") != "Event":
                continue
            recognized = True
            if item.get("eventStatus") != "https://schema.org/EventScheduled":
                continue
            offers = item.get("offers", [])
            offers = offers if isinstance(offers, list) else [offers]
            if any(not isinstance(offer, dict) or offer.get("availability")
                   not in (None, "https://schema.org/InStock") for offer in offers):
                continue
            url = item.get("url")
            if not isinstance(url, str) or not re.fullmatch(
                    r"https://adventurasibenik\.hr/event/[a-z0-9-]+/", url):
                continue
            if not all(isinstance(item.get(k), str) for k in ("startDate", "endDate", "name")):
                raise ValueError("Nepotpun zapis događanja.")
            start, end = [datetime.fromisoformat(item[k].replace("Z", "+00:00"))
                          for k in ("startDate", "endDate")]
            if start.utcoffset() is None or end.utcoffset() is None or end < start:
                raise ValueError("Neispravan termin događanja.")
            if end < now:
                continue
            local = start.astimezone(ZAGREB)
            title = " ".join(unescape(item["name"]).split())
            if title:
                yield f"{title} · {local:%H:%M}", local.date(), end.astimezone(ZAGREB).date(), url
    if not recognized:
        raise ValueError("Nema strukturiranih događanja.")


def parse(source: str, html: str, now: datetime) -> list:
    if source not in URLS or now.utcoffset() is None:
        raise ValueError("Provjeri izvor i vremensku zonu.")
    page = Blocks(source)
    page.feed(html)
    page.close()
    if not page.blocks or page.tag:
        raise ValueError("Neprepoznatljiv ili nepotpun sadržaj stranice.")
    reader = {"zadar": _zadar, "sibenik": _sibenik, "scuka": _scuka}[source]
    unique = {}
    for title, start, end, url in reader(page.blocks, now.astimezone(ZAGREB)):
        if (len(title) > 160 or not title.isprintable()
                or re.search(r"otkazan|odgođen|rasprodan|popunjen|[<>]", title, re.I)):
            continue
        key = sha256(f"{source}|{start}|{title.casefold()}".encode()).hexdigest()[:20]
        unique[key] = dict(id=key, title=title, url=url, start=start.isoformat(), end=end.isoformat())
    return sorted(unique.values(), key=lambda event: event["start"])
