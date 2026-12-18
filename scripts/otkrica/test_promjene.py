import contextlib
import io
import json
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path
from unittest.mock import patch

import promjene as cli


DAY = date(2025, 1, 1)
EAN = "8000070024441"


def snapshot(day=DAY, first=1000, second=1100):
    return {
        "date": day.isoformat(),
        "sources": [url.replace("20261217", day.strftime("%Y%m%d")) for url in cli.SEED_URLS],
        "rows": [[EAN, first, second, "Kava 1 kg", "Kava kg"]],
    }


class PriceChangesTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        patcher = patch.object(cli, "ARCHIVE", Path(temp.name))
        patcher.start()
        self.addCleanup(patcher.stop)

    def store(self, data):
        (cli.ARCHIVE / f"{data['date']}.json").write_text(json.dumps(data), encoding="utf-8")

    def run_cli(self, *args):
        with patch("promjene.datetime") as clock, contextlib.redirect_stdout(io.StringIO()) as out:
            clock.now.side_effect = lambda zone: datetime(2024, 12, 31, 23, 5, tzinfo=timezone.utc).astimezone(zone)
            cli.main(args)
        clock.now.assert_called_once_with(cli.cjenici.ZAGREB)
        return out.getvalue()

    def test_new_year_in_zagreb_and_no_repeated_download(self):
        current = snapshot(first=800)
        past = snapshot(DAY - cli.DAY)
        self.store(past)
        with patch("cjenici.discover", return_value=current["sources"]) as find, \
                patch("cjenici.compare", return_value=(DAY, current["rows"])):
            output = self.run_cli()
            self.assertEqual(self.run_cli("--offline"), output)
            self.assertEqual(self.run_cli(), output)
            find.assert_called_once_with(DAY)
        self.assertEqual(cli.saved(DAY), current)
        self.assertNotIn("ARHIVA", output)
        self.assertIn("10,00 € → 8,00 €", output)
        for source in current["sources"] + past["sources"]:
            self.assertIn(source, output)

    def test_yesterday_never_presented_as_today(self):
        self.store(snapshot(DAY - cli.DAY))
        with patch("cjenici.discover", side_effect=ValueError("Nema cjenika")):
            output = self.run_cli()
        self.assertIn("ARHIVA · Podaci za 2024-12-31", output)
        self.assertIn("Cijene za danas (2025-01-01) nisu potvrđene", output)
        self.assertIn("Pad cijene nije moguće utvrditi", output)
        self.assertIsNone(cli.saved(DAY))

    def test_offline_never_uses_network_and_no_fallback_to_older_history(self):
        self.store(snapshot(DAY - 2 * cli.DAY))
        with patch("cjenici.discover") as find, contextlib.redirect_stderr(io.StringIO()):
            for args in (("--offline",), ("--datum", "2024-12-31", "--offline"), ("--datum", "2025-01-02")):
                with self.assertRaises(SystemExit):
                    self.run_cli(*args)
            find.assert_not_called()
        self.store(snapshot(first=700))
        output = self.run_cli("--offline")
        self.assertIn("Nema presjeka za 2024-12-31", output)
        self.assertNotIn(EAN, output)

    def test_wrong_date_or_invalid_sources_cannot_enter_history(self):
        data = snapshot()
        with patch("cjenici.discover", return_value=data["sources"]), \
                patch("cjenici.compare", return_value=(DAY - cli.DAY, data["rows"])):
            with self.assertRaises(ValueError):
                cli.obtain(DAY, False)
        self.assertIsNone(cli.saved(DAY))
        for bad in ({"sources": data["sources"][::-1]}, {"sources": ["x", "y"]},
                    {"rows": []}, {"rows": data["rows"] * 2}, {"rows": snapshot(first=0)["rows"]},
                    {"rows": [[EAN, True, 1100, "x", "y"]]}):
            self.store({**data, **bad})
            with self.assertRaises(ValueError):
                cli.saved(DAY)

    def test_same_shop_minimum_and_cheaper_than_alternatives(self):
        baseline = [snapshot(DAY - cli.DAY), snapshot(DAY - 2 * cli.DAY, first=900)]
        for first, second in ((1000, 2000), (800, 1100), (710, 1100)):
            self.assertFalse(cli.drops(snapshot(first=first, second=second)["rows"], baseline))
        cheaper = cli.drops(snapshot(first=700, second=600)["rows"], baseline)
        self.assertEqual(len(cheaper), 1)
        self.assertIn("Konzum Zadar 3280 · Kava kg", cheaper[0][1])
        picks = cli.drops(snapshot(first=700)["rows"], baseline)
        self.assertEqual(len(picks), 1)
        self.assertEqual(picks[0][0], 200)
        self.assertIn("prije najmanje 9,00 € (2/7 dana)", picks[0][1])
        self.assertFalse(cli.drops(snapshot(first=700)["rows"], [snapshot(first=1100, second=650)]))
        self.assertFalse(cli.drops(snapshot(first=810)["rows"], [snapshot(first=1010)]))

    def test_either_shop_single_result_and_consistent_product_name(self):
        both = snapshot(first=800, second=800)["rows"]
        self.assertEqual(len(cli.drops(both, [snapshot()])), 1)
        konzum = snapshot(second=800)["rows"]
        self.assertIn("Konzum Zadar 3280 · Kava kg", cli.drops(konzum, [snapshot()])[0][1])
        konzum[0][4] = "Kava 0,5 kg"
        self.assertFalse(cli.drops(konzum, [snapshot()]))
        self.assertFalse(cli.drops(both, [{"rows": []}, snapshot()]))

    def test_seven_day_window_excludes_older_and_future_prices(self):
        self.store(snapshot(first=700))
        for offset in (-8, 1):
            self.store(snapshot(DAY + offset * cli.DAY, first=300))
        self.store(snapshot(DAY - cli.DAY))
        self.assertIn(EAN, self.run_cli("--offline"))
        self.store(snapshot(DAY - 7 * cli.DAY, first=300))
        self.assertNotIn(EAN, self.run_cli("--offline"))
