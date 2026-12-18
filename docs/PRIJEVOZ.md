# Prijevoz i parking

Pregled izvora 18. prosinca 2026. Redovi vožnje predstavljaju planirane polaske. Ukrcaj, stvarna kašnjenja i raspoloživost parkirnih mjesta nisu poznati.

## Provjera prije objave i tjedno

```sh
python3 -B scripts/transport/provjeri.py
./node_modules/.bin/vitest run src/lib/transport
```

Skripta samo čita javne izvore. Provjerava dostupnost poveznica, format PDF-a, popise na službenim stranicama, brojeve za SMS i podudaranje 17 kontrolnih zbrojeva pregledanih voznih redova. Upozorava tjedan dana prije isteka pregledanog razdoblja. Promjene sadržaja ne objavljuju se automatski.

1. Pročitati [Liburnijine obavijesti](https://liburnija-zadar.hr/novosti/), [Jadrolinijine izmjene](https://www.jadrolinija.hr/hr/obavijesti-za-putnike) i [stanje u prometu](https://www.jadrolinija.hr/hr/obavijesti/stanje-u-prometu/). Provjeriti vrijede li posebna pravila ili privremene izmjene. Namjenske obavijesti mogu nastati i bez promjene PDF-a.
2. Ako se dokument promijenio, provjeriti smjer, datume, dane, školske dane i fusnote. Prenijeti polaske sa zadarskog kolodvora u `src/data/transport/city.ts`, a trajekt iz Gaženice u `src/lib/transport/schedule.ts`. Za gradsku liniju provjeriti i `city-pdfs.json`. Za okolna mjesta osvježiti `suburbs.json`, za otoke `sailing.json`.
3. Nakon stvarne provjere ažurirati odgovarajuće stavke `src/data/transport/review.json`, testne primjere i `scripts/transport/hashes.json`. Za SHA-256 Jadrolinijina dokumenta skripta zanemaruje promjenjiv HTML komentar o trajanju obrade poslije završne oznake PDF-a.
4. Provjeriti [službeni cjenik Obale i lučica](https://oil.hr/parking-zadar), [kartu zona](https://oil.hr/parking/) i [Bmove](https://app.bmove.com/odabir-karte/zadar/). Uskladiti cijene, vrijeme naplate i ograničenja u `src/data/parkingData.ts`. Skripta može potvrditi prisutnost SMS brojeva, no cijene i posebne odluke traže uredničku provjeru.

## Doseg rasporeda

- [Liburnija](https://liburnija-zadar.hr/gradski-prijevoz/) ima 16 pregledanih gradskih voznih redova. Lokalno razdoblje pregleda završava 17. siječnja 2027., trideset dana nakon provjere. To je urednički rok za ponovnu provjeru. Na liniji 1B školski polazak u 13.15 navodi se zasebno. Za 9A izostavljen je radni polazak u 5.40 subotom, a ponovljena vremena u nedjeljnom PDF-u prikazana su jednom.
- Na [liniji 431 za Preko](https://www.jadrolinija.hr/hr/putovanje/zadar_gazenica_-_osljak_-_preko_ugljan) vrijedi [red plovidbe za 2026.](https://www.jadrolinija.hr/download/05183a18b9a6f3df43095053afecac89). Obrađen je samo preostali dio prosinca do 31. prosinca 2026. [Poseban adventski raspored](https://www.jadrolinija.hr/hr/novost/obavijest-o-izmjeni-reda-plovidbe-za-trajektnu-liniju-431-preko---osljak-zadargazenica-i-obratno-od-04-do-31122026-godine) pomiče pojedine polaske na sljedeći kalendarski dan. Za 25. i 26. prosinca primijenjene su posebne iznimke iz PDF-a. Za 2027. treba unijeti potvrđeni novi raspored.
- [Grad Zadar](https://www.grad-zadar.hr/vijest/opce-vijesti-28/nocne-autobusne-linije-krenule-s-voznjama-tijekom-adventa-10183.html) najavio je besplatne noćne autobuse 12 i 13 za vikende do 27. prosinca. Prikaz navodi stvarni kalendarski datum polaska s Poluotoka.
- Za ostale brodske linije, [50 prigradskih voznih redova](https://liburnija-zadar.hr/en/prigradski-prijevoz/) i [međugradske polaske](https://ak.liburnija-zadar.hr/vozni_red/) postoje poveznice na prijevoznike. Za istekle rasporede ostaju službeni izvori.
- Na javnom čitanju 738 redaka u `transport_schedules` zadnje izmjene bile su u veljači ili ožujku 2026. Prikaz dodatnih polazaka iz baze traži uključenu stavku, izvor `official` ili `website`, stvarni raspon datuma bez zadane granice 2099., izmjenu u posljednjih 30 dana i odgovarajući dan u tjednu. Vrijeme izmjene je filtar starosti. Pregledani polasci iz dokumenata imaju prednost. Postojeća pravila čitanja baze mogu ograničiti buduće retke.

## Parking i datumi

Zone 1–4 prate zimski i ljetni režim, uključujući nedjelje i blagdane u vrhu sezone od 8 do 22 sata. Zona 0, Kolodvor i Petrčane računaju se odvojeno. Prvi sat na Kolodvoru je besplatan. Za pregled drugog dana ili sata skrivaju se gumbi za SMS. I u aktualnom prikazu za slanje korisnik sam mora potvrditi poruku u aplikaciji za SMS.

Koristi se Europe/Zagreb. Kalendar računa pomične blagdane i uvažava dodatne zapise iz `public_holidays`. Pogrešan datum Tijelova u početnim podacima za 2027. ispravlja se pri prikazu. [Službeni kalendar za 2027.](https://mvep.gov.hr/hrvatski-i-kineski-blagdani/180223) navodi 27. svibnja. Baza nije mijenjana.
