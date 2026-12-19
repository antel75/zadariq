# Karte marendi

Pregled 18. prosinca 2026. Na [stranici marendi](../src/pages/Marenda.tsx) poveznica otvara pretragu na karti. Svaka od jedanaest poveznica vratila je HTTP 200 i zadržala obje koordinate. Za deset lokacija pronađen je kućni broj u [DGU INSPIRE Adresama](https://geoportal.dgu.hr/cms/podaci-i-servisi/). Udaljenost je približan razmak između dviju oznaka. Pristup ulazu na terenu nije provjeren.

| Lokal i objavljena adresa | Vrsta oznake | Do adrese DGU | Poveznica |
| --- | --- | ---: | --- |
| [Taxi Pizza Dodo](https://www.taxipizzadodo.com.hr/) | Koordinate lokala na njegovoj stranici | 7 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1099884%2C15.2592531) |
| [Bistro Stil](https://bistrostil.com/hr/kontakt) | Oznaka iz poveznice lokala, potvrđena i u [OSM-u](https://www.openstreetmap.org/node/1293035178) | 11 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.119471%2C15.231475) |
| [Bistro Pjat](https://pjat.eatbu.hr/?lang=hr), Stomorica 10, Zadar | [OSM](https://www.openstreetmap.org/node/5145507222) potvrđuje naziv, adresu i telefon | 3 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1133639%2C15.225703) |
| [Restoran Sabunjar](https://restoran-sabunjar.hr/), Jadranska cesta 99, Zadar | [OSM](https://www.openstreetmap.org/node/2418992337) potvrđuje naziv, kućni broj, telefon i web restorana | — | [Karta](https://www.google.com/maps/search/?api=1&query=44.0991718%2C15.2702057) |
| [Konoba Dalmacija](https://konobadalmacija-zadar.eatbu.com/?lang=hr) | Oznaka iz poveznice zadarske konobe, potvrđena i u [OSM-u](https://www.openstreetmap.org/way/1016647692) | 17 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1164207%2C15.2231384) |
| [Restoran Lesnina](https://www.xxxlesnina.hr/restaurant/lesnina-zadar/ZJ) | [Zgrada Lesnine u Murvici](https://www.openstreetmap.org/way/671365798) | 11 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1355156%2C15.3077961) |
| [Capo Grill](https://capo-grill-zadar.com/) | Kućni broj iz DGU-a pod nazivom Ulica Matije Gupca 9, Zadar. Lokal piše Put Matije Gupca 9. | 0 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.136439%2C15.219338) |
| [Batak City Park](https://batak.hr/batak-zadar/) | Koordinate iz objave zadarske poslovnice | 35 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1129%2C15.2557) |
| [Bistro Heritage](https://restaurant-heritage.eatbu.com/?lang=hr), Varoška 6, Zadar | Oznaka poslovnice sa stranice restorana | 4 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.1132898%2C15.2262397) |
| [Capo’s](https://www.facebook.com/61590322715450/), Zagrebačka 33, Zadar | Kućni broj iz DGU-a | 0 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.116113%2C15.259623) |
| [Story](https://storyvir.com/hr/usluge/marende/), Bobovik XVII/1, Vir | Oznaka iz poveznice restorana | 30 m | [Karta](https://www.google.com/maps/search/?api=1&query=44.3068965%2C15.0980473) |

Potvrđen je naziv poslovnice ili adresa, ovisno o vrsti oznake. Lesnina je adresu objavila na indeksiranoj stranici restorana, ali izravni automatizirani dohvat te stranice vratio je 403. Za Capo Grill korišten je kućni broj u Zadru jer se istoimeni drugi lokal iz OSM-a nalazi u Vrsima. Za oznake iz OSM-a vrijedi [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright).

Za Sabunjar se naziv ulice na oznaci OSM-a razlikuje od objave restorana. U lokalnom izvodu DGU-a Jadranska cesta 99 postoji u Bibinjama i Turnju, a za Zadar nije pronađena. Karta zato vodi na sam restoran. [Stranica restorana](https://restaurant-sabunjar.eatbu.hr/?lang=hr) navodi besplatno parkiralište. Pjatov zapis `rs21` u imeniku i marenda vode na istu adresu. Njegovo objavljeno redovno radno vrijeme od 8.30 do 23 sata ne određuje vrijeme posluživanja marendi. [Capo Grill](https://capo-grill-zadar.com/) izričito objavljuje marende od ponedjeljka do petka od 10 do 14 sati.

Ako se adresa u [popisu lokala](../src/data/guides/marenda.ts) promijeni, aplikacija ponovno pretražuje po nazivu i adresi. Nakon provjere izmijeni [popis oznaka](../src/data/guides/lunchPoints.json) uz točno podudaranje polja `slug` i `address`.

Za Batak i Capo u gradskom imeniku i obnovi koordinata koriste se iste točke kao u Marendama uz podudaranje adrese. [Batak City Park](https://batak.hr/batak-zadar/) objavljuje redovno radno vrijeme od 10.30 do 23 radnim danom, subotom 9–23 i nedjeljom 9–22. Na stranici izdvaja marendu radnim danom bez posebne satnice. [Capo](https://capo-grill-zadar.com/) navodi 10–23 svakog dana. Potvrda objave radnog vremena ne jamči da će određeno jelo biti dostupno.

## Otkrivanje dnevnih ponuda

Prvi prolaz kreće od izraza i mjesta. Imenik lokala služi tek za usporedbu s rezultatima. U Museu koristi zaseban razgovor za ZadarIQ, bez povezivanja s GitHubom, bazom ili računima za objavu. Za svaki pojedinačni pregled uvrsti stvarni datum, dan i raspon tekućeg tjedna po Zagrebu. U zasebnom razgovoru u Museu dogovorena je samo privatna dostava nalaza. Termini su svakodnevni, uključujući vikende i blagdane.

| Muse traži | Codex provjerava | Naglasak |
| --- | --- | --- |
| 07:00 | 07:10 | Tjedne najave, datum i pravi dan u tablici |
| 09:30 | 09:40 | Jutarnje objave i fotografije svih stranica jelovnika |
| 11:00 | 11:10 | Dodana jela, izmjene cijena, otkazane i rasprodane ponude |

Za Codex trebaju biti dostupni HP s prijavljenim Windows korisnikom, aplikacija, mreža i odgovarajuće prijave u pregledniku i na GitHubu. Rasporedi su provjereni 18. 12. 2026. Prvo redovito izvršavanje još treba potvrditi. Postupak koristi sadržaj privatnog razgovora u pregledniku, bez programskog pristupa računu. Ne spremati adresu razgovora ni račune u javne datoteke. Ako izvještaj nije dostupan, provjeri dostupne izvorne poslovne objave neovisno i zabilježi što je ostalo nepotvrđeno. Ne prenositi jučerašnji izbor.

1. Pretraži zasebno Zadar, Vir, Sukošan, Biograd na Moru, Pakoštane i grad Pag. Koristi i oblike bez kvačica i kraći naziv Biograd. Potvrdi adresu kuhinje, posebno ako objava nabraja više mjesta za dostavu.
2. Uz mjesta kombiniraj „današnja ponuda”, „marenda”, „marende”, „dnevni meni”, „danas kuhamo”, „gotova jela”, „ručak”, „tjedna ponuda”, „na žlicu”, „za ponijeti”, „gableci” i lokalne nazive jela. Petkom dodaj „riblji petak”, „bakalar”, „brudet” i „frigane lignje”. Traži i fotografije tjednih jelovnika objavljene prije početka tjedna. U drugom prolazu traži izostavljene lokale i provjeri poznate poslovne stranice.
3. Zatraži samo činjenice iz javnih objava samih lokala prema pravilima niže. Za svaki prijedlog moraju biti razlučeni datum objave i datum na koji se jelo odnosi. Traži izravan URL, naziv i mjesto, jelo, cijenu i vrijeme ako piše. Odvoji „potvrđeno”, „pregledano bez potvrde” i „nema pristupa”. Prazan rezultat ne govori radi li lokal.
4. Otvori izvornu objavu. Provjeri lokal, javnost, datum, tekst i sve slike. Čitaj samo polje ciljanog dana do njegovih fizičkih granica, odvojeno od susjednog stupca. Usporedi cijenu iz opisa s fotografijom i pripazi na različite priloge, porcije i doplate. Spornu stavku izostavi. U prvom pokusu jedna je stavka utorkom bila pogrešno pripisana petku, a jedan je lokal za isti meni napisao dvije cijene.
5. Sirovi prijedlozi ostaju u Museu. Zasebno zabilježi samo pregledane činjenice u privatni radni popis. Oznaka „provjereno” odnosi se na objavljeni jelovnik. Raspoloživost porcija nije potvrđena. Za novi lokal zasebno provjeri identitet, poslovni izvor, adresu i navigaciju prije uvrštavanja. Ne proširuj dopuštene izvore na sve Facebook adrese.

## Dnevna ponuda i privatnost

[Dnevni izbor](../src/data/guides/dailyLunch.json) čita [provjera ponuda](../src/data/guides/dailyLunch.ts). Dana 18. 12. 2026. objavljeno je devet jela iz četiriju lokala. Cijene iz redovnog jelovnika vidljive su zasebno do četrnaest kalendarskih dana od pregleda. Prazan popis dnevnih jela ne znači da lokal danas ne kuha.

- Javni jelovnik koji je za konkretnu poslovnicu objavio sam restoran na Facebooku dovoljan je izvor. Prije prihvaćanja otvori baš tu objavu i potvrdi vlasnika stranice iz službenih poslovnih podataka, grad, datum i eventualne naknadne izmjene. Za „danas” provjeri izvorno vrijeme objave po Zagrebu. Odbaci nedatirane, istekle, nejasne ili povučene ponude. Za lanac restorana mora biti izrijekom obuhvaćena upravo odabrana poslovnica. Ne koristi 023.hr ni druge preglede marendi.
- [Capo](https://capo-grill-zadar.com/) povezuje poslovnu stranicu s ID-jem `100091227717782`, a [Batak](https://batak.hr/batak-zadar/) stranicu `batak.hr`. U poslovnoj objavi provjeri i naziv lokala. [Sabunjar](https://restaurant-sabunjar.eatbu.hr/?lang=hr) povezuje stranicu s različitim ID-jem od starog weba, a kod [Pjata](https://pjat.eatbu.hr/?lang=hr) trag iz imenika nije dovoljan. Njihov Facebook izvor treba potvrditi prije dodavanja. Trenutačno su za njih prihvatljive izravne objave na evidentiranom webu lokala.
- Muse predlaže naziv lokala, datum, naziv jela, iznos ili praznu cijenu, sat završetka ako je poznat i čistu poveznicu na službenu objavu. Samo kroz odobreni pristup javnim poslovnim stranicama. Bez korištenja privatnih profila, poruka i grupa, bez čitanja komentara i slanja poruka. Izostavi potpise, fotografije, snimke zaslona i sve privatne pojedinosti. Ako objava otkriva privatne okolnosti, odbaci je. Prijedlog se ne učitava u aplikaciju. Codex samostalno otvara izvor i odlučuje o objavi u okviru [uredničkih pravila](OTKRICA.md).
- Za dnevnu ponudu upiši samo pregledane činjenice u polje objekata u privatnoj datoteci `.otkrica/marende/GGGG-MM-DD.json`. Polje `venue` je oznaka lokala, `day` je datum u Zagrebu u obliku GGGG-MM-DD, `checkedAt` stvarni trenutak provjere u UTC-u sa sekundama i oznakom Z, `from` i `until` objavljeni početak i kraj posluživanja po Zagrebu u obliku HH:MM. Ako satnice nema, izostavi odgovarajuće polje. Za Capo Grill na Putu Matije Gupca kraj je najkasnije u 14 sati. U `dishes` ulaze parovi naziva jela i cijene u eurima ili `null` ako cijena nije objavljena. Provjeri svaki naziv i eventualne doplate. Ne prepisuj promotivni tekst. U `source` ide izravna poveznica na provjerenu stranicu ili jelovnik lokala ili kanonska poveznica na poslovnu objavu oblika `https://www.facebook.com/STRANICA/posts/OBJAVA` bez podataka o komentatorima i praćenja. Kod Reela prethodno potvrdi autora i poveži samo točan identifikator videa s njegovim lokalom u `reviewedReels`. Za nove poslovne izvore dodaj samo potvrđenu stranicu u `businessPages`, uz identitet i kartu lokala. Ne prihvaćaj općenite poveznice na Facebook.
- Za potvrđeno povlačenje cijele ponude pošalji objekt sa samo `venue`, `day`, postojećom vrijednošću `source` i `withdraw: true`. Ako je rasprodano samo jedno jelo, zadrži preostala provjerena jela. Ne briši ispravne ranije ponude zato što ih kasniji izvještaj nije spomenuo.

## Provjera i objava

Prije svakog prolaza provjeri stanje GitHuba i lokalne izmjene. Za svaki prolaz pripremi svjež popis odluka u ignoriranoj mapi. Stvori mapu ako još ne postoji i nemoj ponovo koristiti odluke iz prethodnog prolaza. Nikad ne učitavaj odgovor Musea izravno. Nakon samostalnog pregleda koristi Node 24. Umjesto GGGG-MM-DD unesi današnji datum po Zagrebu.

```sh
node scripts/otkrica/marende.mjs --reviewed GGGG-MM-DD
node --test scripts/otkrica/marende.test.mjs
npm test
./node_modules/.bin/tsc -p tsconfig.app.json --noEmit
./node_modules/.bin/tsc -p tsconfig.node.json --noEmit
npm run build
git diff --check
```

Alat priprema `dailyLunch.json` i odgovarajuće otiske u `scripts/otkrica/reviewed.json`. Čuva neizmijenjene stavke istog dana, a vrijeme samo po sebi ne izaziva objavu. Otisak provjerava podudarnost zapisa s pregledanom verzijom. Ako nema promjene, preskoči objavu. Ako se izvor privremeno ne može dohvatiti, zadrži dosad potvrđeni izbor do isteka. Ne osvježavaj mu vrijeme provjere.

Na produkciju smije ići samo razlika za potvrđene marende prema aktualnom `origin/main`. Pregledaj cijeli sadržaj prije slanja, uključujući nove datoteke i otiske. Ne dodaj nepovezane promjene iz radne mape, privatne izvještaje ni generirane promjene u Supabase funkciji. Ako postoje druge lokalne promjene, odvoji izdanje od njih. Bez prepisivanja povijesti pošalji provjereni commit na `main` repozitorija `antel75/zadariq`. Ako se udaljena grana u međuvremenu promijenila, uskladi i ponovno provjeri.

Potvrdi SHA i READY na Vercelu za www.zadariq.city te otvori javni /marenda i provjeri izmijenjene stavke, cijene, izvor i odredište. Ne šalji obavijesti čitateljima. Kod neuspjeha prijavi točan korak. Stranica skriva jela po isteku posluživanja ili u 15 sati po Zagrebu kad vrijeme kraja nije objavljeno. Posjetiteljima se taj urednički rok ne prikazuje kao satnica restorana.

## Vikend ručkovi

Subotom i nedjeljom po Zagrebu u 07:10, 09:40, 11:10 i 12:00 uz marende provjeri svih šest mjesta za obiteljske ručkove, vikend menije, subotnje i nedjeljne ručkove, pečenja, janjetinu, teletinu ispod peke, menije u više sljedova i obiteljske popuste. Traži i samostalno na javnim poslovnim stranicama. U podne koristi postojeće nalaze samo kao tragove. Ne čekaj novi Museov izvještaj.

Za isti lokal sačuvaj postojeća jela koja vrijede i dalje. Ponudu unesi samo za konkretan dan uz javni izvor koji potvrđuje cijeli zapis. U polju `weekend` navedi samo posebne stavke, svaku jednom. `dish` mora točno odgovarati nazivu iz `dishes`. Za `kind` odaberi „Obiteljski ručak”, „Vikend meni”, „Pečenje”, „Ispod peke” ili „Meni u više sljedova”. Ostala jela ostaju marende. Kad je izričito objavljeno, upiši broj osoba u `people`, cijenu po osobi označi s `perPerson: true`, a obveznu rezervaciju s `reservationRequired: true`. Ukupnu cijenu za grupu ne dijeli. Za potvrđeni obiteljski popust na cijeli račun koristi `familyBillDiscount` na razini lokala kao cijeli postotak. Izostavi popuste s dodatnim uvjetima koje kartica ne može prikazati. Ne umanjuj navedene cijene. Kod Capo Grilla i Batka vikendom je nužna zasebna potvrda vikend ručka za svaku stavku.
