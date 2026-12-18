# Karte marendi

Pregled 18. prosinca 2026. Na [stranici marendi](../src/pages/Marenda.tsx) poveznica otvara pretragu na karti. Svaka od šest poveznica vratila je HTTP 200 i zadržala obje koordinate. Položaji su uspoređeni s kućnim brojevima iz [DGU INSPIRE Adresa](https://geoportal.dgu.hr/cms/podaci-i-servisi/). Udaljenost je približan razmak između dviju oznaka. Pristup ulazu na terenu nije provjeren.

| Lokal i objavljena adresa | Vrsta oznake | Do adrese DGU | Poveznica |
| --- | --- | ---: | --- |
| [Taxi Pizza Dodo](https://www.taxipizzadodo.com.hr/) | Koordinate lokala na njegovoj stranici | 7 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1099884%2C15.2592531) |
| [Bistro Stil](https://bistrostil.com/hr/kontakt) | Oznaka iz poveznice lokala, potvrđena i u [OSM-u](https://www.openstreetmap.org/node/1293035178) | 11 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.119471%2C15.231475) |
| [Konoba Dalmacija](https://konobadalmacija-zadar.eatbu.com/?lang=hr) | Oznaka iz poveznice zadarske konobe, potvrđena i u [OSM-u](https://www.openstreetmap.org/way/1016647692) | 17 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1164207%2C15.2231384) |
| [Restoran Lesnina](https://www.xxxlesnina.hr/restaurant/lesnina-zadar/ZJ) | [Zgrada Lesnine u Murvici](https://www.openstreetmap.org/way/671365798) | 11 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1355156%2C15.3077961) |
| [Capo Grill](https://capo-grill-zadar.com/) | Kućni broj iz DGU-a pod nazivom Ulica Matije Gupca 9, Zadar. Lokal piše Put Matije Gupca 9. | 0 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.136439%2C15.219338) |
| [Batak City Park](https://batak.hr/batak-zadar/) | Koordinate iz objave zadarske poslovnice | 35 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1129%2C15.2557) |

Potvrđen je naziv poslovnice ili adresa, ovisno o vrsti oznake. Lesnina je adresu objavila na indeksiranoj stranici restorana, ali izravni automatizirani dohvat te stranice vratio je 403. Za Capo Grill korišten je kućni broj u Zadru jer se istoimeni drugi lokal iz OSM-a nalazi u Vrsima. Za oznake iz OSM-a vrijedi [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

Ako se adresa u [popisu lokala](../src/data/guides/marenda.ts) promijeni, aplikacija ponovno pretražuje po nazivu i adresi. Nakon provjere izmijeni [popis oznaka](../src/data/guides/lunchPoints.json) uz točno podudaranje polja `slug` i `address`.
