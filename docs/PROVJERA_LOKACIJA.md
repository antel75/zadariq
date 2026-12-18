# Provjera odredišta u vodiču

Stanje 18. prosinca 2026. Evidencija obuhvaća 888 zapisa. Uključuje alternativne oznake istih poslovnica, više događanja na jednoj lokaciji i više odjela iste ustanove. Ne predstavlja broj jedinstvenih poslovnica.

| Skupina | Što prikazujemo |
|---|---|
| Nedjeljni radar | 96 koordinata za 97 poslovnica. Za [Studenac T653](https://www.studenac.hr/trgovine/589/t653-zadar) ostaje pretraga po adresi. Svih 41 poslovnica s objavljenim satnicama za 20. prosinca ima točku. [Pojedinosti](NEDJELJNE_LOKACIJE.md) |
| EV | 26 lokacija iz 33 zapisa. Za 25 imamo koordinate, za ZadarOTP pretragu po nazivu i adresi. [Hey Park](https://qelo.eu/hr/page/novosti/qelo-zadar/) i drugi ispravci imaju zasebne [izvore](../src/data/ev-locations.json). |
| Gorivo | 29 pregledanih ID-jeva, 26 oznaka na karti nakon spajanja. Poveznice za nautičke postaje prikazuju položaj na karti. Za plovidbu koristiti službene pomorske karte. [Izvori](../src/data/gas-locations.json) |
| Parking | [Garaža Centar](https://car-parking-zadar.com/) i [City Galleria](https://citygalleria.hr/o-nama/) imaju zasebne točke. Za ulični parking otvara se [karta zona](https://oil.hr/parking/). |
| Zdravstvo | 98 od 147 zdravstvenih zapisa ima provjeren orijentir. Pretraga na karti može označavati cijelu zgradu ili kompleks. [Metoda i ograničenja](ZDRAVLJE_LOKACIJE.md) |
| Gradska šetnja | Sedam starih koordinata zamijenjeno je samo za točan ID, redoslijed i prethodni položaj. Posljednja se postaja vraća na obalu uz Orgulje. [Oznake i izvori](../src/data/walk.json) |
| Izleti i događanja | 33 orijentira za 34 izletničke postaje, od toga četiri upute do polazišta. 184 termina imaju oznaku na karti. Za 20 postoji samo opis. [Pojedinosti](DOGADANJA.md) |
| Marenda | Šest točaka iz izvornog pregleda te naknadno provjereni Pjat i Sabunjar. [Izvori](MARENDA.md) |

## Kako čitati izvještaj

Za ovu provjeru postoji privatni interaktivni izvještaj s nastavkom .html i CSV u `.otkrica/izvjestaji/Lokacije-2026-12-18.csv`. U 858 redaka postoji poveznica na kartu. Svih 599 različitih poveznica vratilo je HTTP 200 na HEAD bez prijave. To potvrđuje dostupnost poveznice. Nismo provjeravali pristup automobilom, pripadnost pojedinog ulaza, trenutačno poslovanje ni preuzimanje rute na telefonu. U izvještaju je 20 termina bez točke i 10 zapisa bez izravne karte, među njima dva povučena unosa, ulične zone, duplikati i neodgovarajuće EV lokacije.

- `official`, `centre`, `pharmacy`, `gas-source`, `ev-source` označavaju podatke poslovnice, centra ili specifičnog imenika. Provjeriti poveznicu u stupcu Izvor.
- `osm` označava podudaranje s objektom na karti. Za javne plaže i stare EV zapise provjerava se blizina odgovarajuće vrste objekta. Ona ne dokazuje točan ulaz ni naziv operatora.
- `address-point` je adresa zgrade. `address` i `search-only` otvaraju pretragu umjesto uputa do stare koordinate.
- `marker` i `walk` su orijentiri. `access` je polazište za koje postoji odredište za navigaciju. `description` i `disabled` nemaju poveznicu na kartu.
- Razlika u metrima računa se između starog položaja i odabranog odredišta ili adrese DGU-a kada odredište nije pouzdano. Velika razlika označava potrebu za provjerom i sama po sebi ne dokazuje pogrešku.

## Obnova

Koristiti Node 24, Python s pyproj te lokalnu radnu mapu izvan javne stranice. U mapi trebaju biti javni odobreni unosi `pending_places.json`, aktivni `health_places.json`, `ev_chargers.json` i `quest_checkpoints.json` s identifikatorom, nazivom, adresom, kategorijom i koordinatama prema tipu zapisa. Ne izvoziti prijave, osobne kontakte ili tokene. Učitati [DGU INSPIRE Adrese](https://geoportal.dgu.hr/services/atom/ad/xml) kao `dgu.zip` i lokalne Overpass izvode po kategorijama u `osm.json` te imenovane znamenitosti Poluotoka u `quests-osm.json`. Izvor kartografskih podataka je [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

```sh
python3 -B scripts/locations/addresses.py "$WORK/dgu.zip"
python3 -B scripts/locations/check.py "$WORK"
node scripts/locations/guides.mjs "$WORK"
node scripts/locations/links.mjs "$WORK"
node scripts/locations/guides.mjs "$WORK"
node scripts/locations/report.mjs "$WORK" 2026-12-18
```

Za novi pregled HTTP statusa koristi novu mapu jer `links.mjs` preskače uspješne provjere iz iste mape. U slučaju ograničenja pristupa provjera se zaustavlja. Nakon pregleda rezultata dodati `--write` naredbi za `check.py` za obnovu `src/lib/locations/points.json` te pokrenuti testove. Promjena adrese automatski isključuje staru točku. U slučaju nove strukture podataka prvo ažurirati izdvajanje statičkih unosa u skripti.
