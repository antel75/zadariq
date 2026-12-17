import contextlib
import io
import unittest
from datetime import date
from unittest.mock import patch

import cjenici as cli


P = "73660371074_webshop_www-pevex-hr_store-3_ROBA_0001_20250117_1000.csv"
K = "20250117-62226620908,HIPERMARKET,ULICA%2017%2023000%20ZADAR,SUPER-3280,ROBA,125717,20250117_0525.CSV"
P_HEADER = "naziv;maloprodajna_cijena;barkod;ean_barkod;dostupnost\n"
K_HEADER = "NAZIV PROIZVODA;MALOPRODAJNA CIJENA;BARKOD;EAN BARKOD\n"
EAN = "8000070024441"
COFFEE = f'"Kava; 1 kg";22,11;;{EAN};dostupno\n'


class CjeniciTest(unittest.TestCase):
    def test_discovery_uses_archive_date_and_exact_store_across_pages(self):
        prefix = "https://d2depcln7eup0h.cloudfront.net/"
        wrong = f'<a href="{prefix}{K.replace("3280", "4444")}">Druga trgovina</a>'
        page = '<a href="/cjenici?date=2025-01-17&amp;page=2">2</a>'
        right = f'<a href="{prefix}{K}">Preuzmi</a>'
        with patch("cjenici.read_source", side_effect=[wrong + page, right * 2]) as read:
            p, k = cli.discover(date(2025, 1, 17))
        self.assertEqual(p, "https://www.pevex.hr/Documents/cjenici/store-3/" + P)
        self.assertEqual(k, prefix + K)
        read.assert_called_with("https://www.konzum.hr/cjenici?date=2025-01-17&page=2")

    def test_discovery_fails_closed(self):
        link = f'<a href="https://d2depcln7eup0h.cloudfront.net/{K}">'
        for html in ("", link.replace("20250117", "20250114"),
                     link + link.replace("125717", "125718"),
                     link.replace("d2depcln7eup0h.cloudfront.net", "example.org")):
            with patch("cjenici.read_source", return_value=html):
                with self.assertRaises(ValueError):
                    cli.discover(date(2025, 1, 17))
        with patch("cjenici.read_source") as read:
            with self.assertRaises(ValueError):
                cli.discover(date(2099, 1, 17))
            read.assert_not_called()

    def test_today_uses_zagreb_date(self):
        with patch("cjenici.datetime") as clock, patch("cjenici.discover", return_value=(P, K)) as find, \
                patch("cjenici.compare", return_value=(date(2025, 1, 17), [])), \
                patch("sys.argv", ["cjenici.py", "--danas"]), contextlib.redirect_stdout(io.StringIO()):
            clock.now.return_value.date.return_value = date(2025, 1, 17)
            cli.main()
            clock.now.assert_called_once_with(cli.ZAGREB)
            find.assert_called_once_with(date(2025, 1, 17))

    def test_exact_cents(self):
        for raw in ("15.09", "15,09", "15,9", "15"):
            self.assertEqual(cli.cents(raw), {"15,9": 1590, "15": 1500}.get(raw, 1509))
        for raw in ("", "0", "-1", "3,212", "NaN", "1.5e4", "1,2.4"):
            self.assertEqual(cli.cents(raw), 0)

    def test_ean(self):
        self.assertTrue(cli.valid_ean(EAN))
        self.assertTrue(cli.valid_ean("0194644276515"))
        for code in ("8000070024442", "0000000000000", "8000", EAN + "0", "800007002444x"):
            self.assertFalse(cli.valid_ean(code))

    def test_reject_wrong_snapshot_before_read(self):
        with patch("cjenici.read_source") as read:
            for other in (K.replace("3280", "3333"), K.replace("20250117", "20250118"),
                          K.replace("20250117", "20250230"), K.replace("20250117", "20991231"),
                          "https://example.org/" + K, K.replace("20250117", "20250118", 1)):
                with self.assertRaises(ValueError):
                    cli.compare(P, other)
            read.assert_not_called()

    def test_merge_and_skip_unavailable(self):
        p = P_HEADER + COFFEE + "Nema;3,80;;0194644276515;nedostupno\n"
        k = K_HEADER + f"Lavazza   kg;38.99;{EAN};\nDrugo;7.60;;0194644276515\n"
        with patch("cjenici.read_source", side_effect=[p, k]):
            day, rows = cli.compare(P, K)
        self.assertEqual(day.isoformat(), "2025-01-17")
        self.assertEqual(rows, [[EAN, 2211, 3899, "Kava; 1 kg", "Lavazza kg"]])

    def test_ambiguous_ean_excluded_and_schema_drift_stops_import(self):
        self.assertEqual(cli.parse(P_HEADER + COFFEE * 3, cli.PEVEX), {})
        self.assertEqual(cli.parse(P_HEADER + COFFEE.replace("22,11", ""), cli.PEVEX), {})
        with self.assertRaises(ValueError):
            cli.parse(P_HEADER.replace("dostupnost", "stanje") + COFFEE, cli.PEVEX)
        with self.assertRaises(ValueError):
            cli.parse(K_HEADER + "Dućan;20;\n", cli.KONZUM)

    def test_shortlist_requires_both_cutoffs_in_either_direction(self):
        buf = io.StringIO()
        rows = [["A", 800, 1000, "prvi", "x"], ["B", 1000, 800, "drugi", "x"],
                ["C", 100, 250, "premala razlika", "x"], ["D", 1200, 1000, "mali postotak", "x"]]
        with contextlib.redirect_stdout(buf):
            cli.report(cli.snapshot_day(P, cli.PEVEX), rows)
        self.assertIn("prvi", buf.getvalue())
        self.assertIn("drugi", buf.getvalue())
        self.assertNotIn("premala razlika", buf.getvalue())
        self.assertNotIn("mali postotak", buf.getvalue())
