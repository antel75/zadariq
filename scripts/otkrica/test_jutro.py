import contextlib
import io
import json
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import jutro
import metro
from cjenici import ZAGREB

NOW = datetime(2026, 12, 18, 7, 30, tzinfo=ZAGREB)
YESTERDAY = NOW.date() - timedelta(days=1)
FMT = "prodajno_skladiste_cash_and_carry_METRO_%Y%m%dT0631_S15_MURVICA_IK_2%2C_ZADAR.csv"
HEADER = "NAZIV,SIFRA,MARKA,NETO_KOLICINA,JED_MJERE,MPC,BARKOD\n"
ROW = '"ŠKAMP 21/30",263084,,"1000 G","KG",12.59,2626821701018\n'


def filename(day):
    return day.strftime(FMT.split("%2C")[0]) + "%2C_ZADAR.csv"


class MetroTest(unittest.TestCase):
    def test_strict_source_allows_only_correct_store_and_dates(self):
        target = filename(YESTERDAY)
        index = "".join(f'<a href="{s}">' for s in (
            target, target, target.replace("S15", "S16"), "https://example.org/" + target,
            filename(NOW.date() + timedelta(days=1)), "../" + target, filename(YESTERDAY - 8 * metro.DAY)))
        self.assertEqual(metro.files(index, NOW.date()), {YESTERDAY: {target}})
        with self.assertRaises(ValueError):
            metro.products("../" + target)

    def test_realistic_threshold_duplicate_and_quantity(self):
        current = metro.parse(HEADER + ROW)
        past = metro.parse(HEADER + ROW.replace("12.59", "15.74"))
        self.assertEqual(metro.drops(current, [past])[0][0], 315)
        self.assertEqual(metro.drops(current, [past, current]), [])
        smaller = metro.parse(HEADER + ROW.replace("1000 G", "500 G"))
        self.assertEqual(metro.drops(smaller, [past]), [])
        self.assertEqual(metro.drops(metro.parse(HEADER + ROW.replace("12.59", "12.60")), [past]), [])
        for bad in (HEADER + ROW * 2, HEADER.replace("MPC", "USD") + ROW, HEADER + ROW + "abc,17\n"):
            with self.assertRaises(ValueError):
                metro.parse(bad)

    def test_archived_prices_and_missing_earlier_day(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(metro, "ARCHIVE", Path(temp)):
            (Path(temp) / filename(YESTERDAY)).write_text(HEADER + ROW)
            with self.assertRaises(ValueError):
                metro.report(NOW.date(), offline=True)
            older = filename(YESTERDAY - metro.DAY)
            (Path(temp) / older).write_text(HEADER + ROW.replace("12.59", "15.74"))
            with contextlib.redirect_stdout(io.StringIO()) as out, patch("metro.read_source") as fetch:
                metro.report(NOW.date(), offline=True)
                fetch.assert_not_called()
            for word in ("ARHIVA", "15,74 € → 12,59 €", "2026-12-17", metro.BASE + older):
                self.assertIn(word, out.getvalue())
            (Path(temp) / older.replace("0631", "0632")).write_text(HEADER + ROW)
            with self.assertRaises(ValueError):
                metro.report(NOW.date(), offline=True)


class MorningTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        patcher = patch.object(jutro, "DATA", self.folder)
        patcher.start()
        self.addCleanup(patcher.stop)

    def calendar(self, now, dates):
        html = "".join(f"<p>{d} – Prosti termini</p>" for d in dates)
        with patch("cjenici.read_source", return_value=html), contextlib.redirect_stdout(io.StringIO()) as out:
            jutro.calendar("scuka", now)
            return out.getvalue()

    def test_first_run_repeat_new_event_and_failed_day(self):
        known = ["1.1.2027"]
        self.assertIn("POČETNO", self.calendar(NOW, known))
        next_day = NOW + 2 * metro.DAY
        self.assertIn("VIĐENO", self.calendar(next_day, known))
        result = self.calendar(next_day, known + ["2.1.2027"])
        self.assertEqual(result.count("DODANO"), 1)
        self.assertIn("dodano od 2026-12-18 · 1", result)
        self.assertEqual(result, self.calendar(next_day, known + ["2.1.2027"]))
        with self.assertRaises(ValueError):
            self.calendar(next_day, [])
        self.assertEqual(len(jutro.previous("scuka", next_day.date() + metro.DAY)[1]), 2)

    def test_invalid_prior_record_is_not_first_run(self):
        path = self.folder / "programi" / f"{YESTERDAY}-scuka.json"
        jutro.save(path, json.dumps({"date": "2024-01-01", "ids": []}))
        with self.assertRaises(ValueError):
            self.calendar(NOW, ["2.1.2027"])

    def test_failure_isolation_and_offline_replay(self):
        with patch("jutro.retailers", side_effect=ValueError("Nema cjenika")), \
                patch("metro.report", side_effect=OSError("Nema mreže")), \
                patch("cjenici.read_source", return_value="<p>1.1.2027 – Prosti termini</p>"), \
                patch("jutro.datetime") as clock, contextlib.redirect_stdout(io.StringIO()) as out:
            clock.now.return_value = NOW
            self.assertEqual(jutro.main([]), 0)
            clock.now.assert_called_once_with(ZAGREB)
            self.assertIn("1/5", out.getvalue())
            self.assertIn("NEPROVJERENO", out.getvalue())
            self.assertIn("Ščuka", out.getvalue())
            path = self.folder / "izvjestaji/2026-12-18.txt"
            saved = path.read_text()
            with patch("cjenici.read_source", side_effect=ValueError("nema")):
                self.assertEqual(jutro.main([]), 1)
            self.assertEqual(path.read_text(), saved)
            with patch("jutro.collect") as fetch:
                self.assertEqual(jutro.main(["--zadnji"]), 0)
                fetch.assert_not_called()
            self.assertIn("Bez novog dohvata", out.getvalue())


if __name__ == "__main__":
    unittest.main()
