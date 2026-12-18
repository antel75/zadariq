import json
import unittest
from datetime import datetime

from termini import parse, URLS


NOW = datetime.fromisoformat("2026-12-17T23:15:00+00:00")  # 18. 12. u Zagrebu


def card(day, name="Sajam"):
    return (f'<a href="https://invalid.example/" class="x c-postcard">'
            f'<h2 class="c-postcard__title">{name}</h2><span>Lokacija</span><span>Nin</span>'
            f'<span>Datum</span><span>{day}</span></a>')


def event(**changes):
    return {"@type": "Event", "name": "Kava &amp; kolač",
            "eventStatus": "https://schema.org/EventScheduled",
            "url": "https://adventurasibenik.hr/event/kava-2/",
            "startDate": "2026-12-17T23:30:00Z", "endDate": "2026-12-18T01:00:00+01:00",
            **changes}


def ld(data):
    return f'<script type="application/ld+json">{json.dumps(data)}</script>'


class TerminiTest(unittest.TestCase):
    def test_zadar_zagreb_midnight_range_and_safe_link(self):
        long_event = card("17-12-2026  - 01-01-2027", "Advent u\n <b>Ninu</b>")
        rows = parse("zadar", card("17-12-2026") + long_event * 2 + card("18-12-2026"), NOW)
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0], {"id": parse("zadar", long_event, NOW)[0]["id"],
                                    "start": "2026-12-17", "end": "2027-01-01",
                                    "title": "Advent u Ninu", "url": URLS["zadar"]})
        self.assertEqual(rows[1]["end"], "2026-12-18")

    def test_sibenik_local_clock_and_deduplication(self):
        rows = parse("sibenik", ld({"@graph": [{"@type": "WebSite"}]}) + ld([event()] * 2), NOW)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["title"], "Kava & kolač · 00:30")
        self.assertEqual(rows[0]["start"], "2026-12-18")
        self.assertEqual(rows[0]["url"], event()["url"])
        later = datetime.fromisoformat("2026-12-18T01:05:00+01:00")
        self.assertEqual(parse("sibenik", ld(event()), later), [])

    def test_sibenik_summer_time(self):
        summer = event(startDate="2027-06-05T22:30:00Z", endDate="2027-06-06T00:00:00Z")
        row, = parse("sibenik", ld(summer), NOW)
        self.assertEqual(row["start"], "2027-06-06")
        self.assertTrue(row["title"].endswith("00:30"))

    def test_unsafe_or_unconfirmed_events_ignored(self):
        items = [event(eventStatus="https://schema.org/EventCancelled"), event(name="RASPRODANO"),
                 event(offers={"availability": "https://schema.org/SoldOut"}),
                 event(url="https://adventurasibenik.hr.example.org/event/kava-2/"),
                 event(url="https://adventurasibenik.hr/event/../"), event(eventStatus=None),
                 event(url=event()["url"] + "?q=redirect"), event(name="&lt;img&gt;")]
        self.assertEqual(parse("sibenik", ld(items), NOW), [])
        self.assertEqual(parse("zadar", card("20-12-2026", "Otkazano"), NOW), [])

    def test_scuka_available_at_least_two_days_ahead(self):
        rows = parse("scuka", """
            <p>21.11.2026 – Prosti termini</p>
            <p>19.12.2026 – Prosti termini</p>
            <p>20.12.2026 &#8211; <span>Le še nekaj prostih tereminov</span></p>
            <p>21.12.2026 – Ni več prostih terminov</p>
            <p>22.12.2026 – Prosti termini</p>
            <p>22.12.2026 – Razprodano</p>
            <p>1.1.2027 – <span>Prosti termini&nbsp;</span></p>
            <p>2027</p><p>Novi termini bodo objavljeni.</p>
        """, NOW)
        self.assertEqual([r["start"] for r in rows], ["2026-12-20", "2027-01-01"])
        self.assertEqual(parse("scuka", "<p>10.2.2027 – Zasedeno</p>", NOW), [])

    def test_format_drift_is_an_error_not_an_empty_day(self):
        for source in URLS:
            with self.assertRaises(ValueError):
                parse(source, "<p>Just a moment...</p>", NOW)
        for source, html in [("zadar", card("31-02-2027")), ("zadar", card("21-12-2026", "")),
                             ("zadar", card("01-01-2027 - 29-12-2026")),
                             ("sibenik", ld(event(startDate="2026-12-18"))),
                             ("sibenik", ld({"@type": "WebPage"})),
                             ("scuka", "<p>20.12.2026 - ?</p>")]:
            with self.assertRaises(ValueError):
                parse(source, html, NOW)
        with self.assertRaises(ValueError):
            parse("zadar", card("20-12-2026"), NOW.replace(tzinfo=None))


if __name__ == "__main__":
    unittest.main()
