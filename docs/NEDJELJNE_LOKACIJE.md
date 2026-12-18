# Provjera dopunskih oznaka nedjeljnog radara

Pregled 18. prosinca 2026. obuhvatio je 15 poslovnica koje početna provjera nije mogla povezati s pouzdanom oznakom. Od toga 13 dopunskih zapisa ulazi u `src/data/sunday/verified-pins.json`. Jedna dodatna adresa nalazi se u ispravljenom uvozu DGU-a. Jedna ostaje za provjeru.

Svaki zapis ima izvor i točan par `businessId` iz `locations.json` i adrese. Promjena adrese zahtijeva novu provjeru. Položaj trgovine, zgrade i službene adrese imaju različitu preciznost. Nije obavljena terenska provjera pojedinih ulaza ni prohodnosti rute. Radno vrijeme provjerava se odvojeno za svaki datum.

## Dodatne točke

Za Konzum su adrese i brojevi poslovnica iz [službenog lokatora](https://www.konzum.hr/trgovine) i [njegovih javnih podataka](https://trgovine.konzum.hr/api/locations/). Na karti OpenStreetMap identifikator poslovnice iz atributa `ref` omogućio je razlikovanje trgovina istog lanca. Za Ribolu se uz [popis adresa](https://ribola.hr/popis-prodajnih-mjesta/) koristi službena karta iz koje su preuzete pojedinačne točke.

| Poslovnica | Odabrani izvor i provjera |
| --- | --- |
| Konzum 870, Uvala Bregdetti 23 | [OSM 3783419192](https://www.openstreetmap.org/node/3783419192) označava trgovinu s istom šifrom. Točka lokatora je oko 104 m dalje, na [parkiralištu](https://www.openstreetmap.org/way/374958554). |
| Konzum 872, Josipa Strossmayera 6 | [Konzum](https://www.konzum.hr/trgovine) daje broj 6. [OSM 1449613334](https://www.openstreetmap.org/node/1449613334) s istom šifrom udaljen je oko 4 m, ali ima broj 8. Zadržani su službeni broj i položaj poslovnice. |
| Konzum 873, Put Pudarice 34 | [OSM 2464753307](https://www.openstreetmap.org/node/2464753307), šifra 873, oko 29 m od oznake lokatora. |
| Konzum 877, Frane Petrića 10 | [OSM 3675672585](https://www.openstreetmap.org/node/3675672585), šifra 877 i broj 10. U OSM-u se ulica vodi kao Franje Petrića. |
| Konzum 1621, Ante Starčevića 3 | [OSM 3875873157](https://www.openstreetmap.org/node/3875873157) s istom šifrom i adresom. [Konzum](https://www.konzum.hr/novosti/otvorenje-u-zadru) potvrđuje lokaciju na autobusnom kolodvoru. |
| Ribola 086, Zrinsko Frankopanska 18 | [Ribola](https://ribola.hr/poslovnice/), zapis 84. Stara točka bila je uz [Bakmaz](https://www.openstreetmap.org/node/2098005906) i pomaknuta je oko 31 m. |
| Ribola 087, Put Pudarice 11 | [Ribola](https://ribola.hr/poslovnice/), zapis 85. Adresni registar ima više podbrojeva, pa je odabran položaj trgovca. |
| Ribola 091, Put Šimunova 2 | [Ribola](https://ribola.hr/poslovnice/), zapis 89. [OSM 11573012336](https://www.openstreetmap.org/node/11573012336) s istim brojem poslovnice i adresom je oko 5 m dalje. |
| PEVEX, 159. brigade HV 6 | [OSM 233409175](https://www.openstreetmap.org/way/233409175) prikazuje zgradu s adresom [prodajnog centra](https://www.pevex.hr/zadar). |
| Studenac T733, Roberta F. Mihanovića 62 | [OSM 11080846344](https://www.openstreetmap.org/node/11080846344) s punim nazivom ulice, [službenim brojem poslovnice](https://www.studenac.hr/trgovine/676/t733-zadar) i kućnim brojem. |
| Studenac T685, Mihovila Pavlinovića 49 | [OSM 11074867474](https://www.openstreetmap.org/node/11074867474) ima šifru 685 iz [Studenca](https://www.studenac.hr/trgovine/597/t685-zadar). Podudaranje šifre potvrđuje poslovnicu, dok je DGU u blizini vodi pod drugim kućnim brojevima. |
| Merkury, 159. brigade 1 | Karta na [službenoj stranici robne kuće](https://www.merkury.hr/zadar/) potvrđuje položaj oko 5 m od točke DGU-a i oko 321 m od stare oznake. |
| Studenac T693, Zadarska ulica 24 | [DGU](https://geoportal.dgu.hr/services/atom/ad/xml) daje **Zadarska ulica 24, Murvica, 23000 Zadar**. [Studenac](https://www.studenac.hr/trgovine/644/t693-donja-murvica) navodi Zadar. Adresna točka udaljena je oko 5 m od ranije oznake. Riječ je o Murvici. |

## Dvije preostale adrese

- [Studenac T461](https://www.studenac.hr/trgovine/561/t461-zadar), Benkovačka cesta 23. U izvornom zapisu DGU-a stoji `Benkovačka cesta 23 Zadar 23000 Zadar`. Raniji je uvoz rezao tekst i prije kućnog broja 23. Ispravljeni uvoz daje 44.104364, 15.268906 i ova se adresa obrađuje redovnim putem.
- [Studenac T653](https://www.studenac.hr/trgovine/589/t653-zadar), Ulica Antuna Barca 58. U izvornoj datoteci DGU-a nema broja 58. U blizini postoji broj 5B, no dostupna OSM karta ne identificira tu poslovnicu po šifri. Do potvrde ostaje pretraživanje adrese bez izravnog navođenja na 5B.

## Ponovna provjera

Upotrijebljeni su [DGU INSPIRE Adrese](https://geoportal.dgu.hr/services/atom/ad/xml), izdanje od 13. prosinca 2026., i podaci [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) pod licencom ODbL s presjekom 18. prosinca 2026. u 00.41 UTC. Za svaku od 13 točaka provjerena je jedinstvenost oznake, podudaranje adrese i identifikatora, izvor koordinata i zapis odredišta u poveznici. U ponovnom pregledu usporediti položaje s aktualnim lokatorima te oznake poslovnica s podacima OSM-a. Pri izmjeni objekta ili adrese ponovno provjeriti sve povezane identifikatore.
