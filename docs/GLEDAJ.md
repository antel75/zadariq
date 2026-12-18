# Što gledati večeras?

Stranica `/gledaj` prikazuje jednu preporuku i najviše dvije alternative. Svaki je naslov moguće podijeliti putem `/gledaj/<id>`. Spremljene preporuke i popis pogledanog čuvaju se samo na uređaju. Dojave se šalju na urednički pregled postojećom temom „otkriće”. Sustav ne pokreće reprodukciju i ne pristupa pretplatama.

## Tjedna provjera

Ponedjeljkom u 6.45 po Zagrebu u postojećem lokalnom zadatku za izlete i vodič pripremiti novi izbor za idućih sedam dana. Mac i aplikacija moraju biti dostupni. Lokalna priprema ne objavljuje izmjene. Pri svakoj obnovi pregledati uredničke testne primjere i sačuvati pokrivenost granica datuma i vremena.

1. Provjeriti stvarne hrvatske stranice [filmova](FILMOVI_IZVORI.md) i [serija](SERIJE_IZVORI.md). Za svaku preporuku dati konkretan razlog za gledanje, jedan razlog za preskakanje i izravnu poveznicu. Trajanje serije odnosi se na prvu epizodu. Ne proglašavati hrvatsku sinkronizaciju, besplatan pristup ili popularnost bez izričite potvrde. Za ljestvice zapisati tržište, tjedan i izvor.
2. Osvježiti `src/lib/watch/films.ts` i `series.ts`. Stalni ID naslova zadržati za postojeće poveznice. Datum `checkedOn` označava stvarnu provjeru dostupnosti. `until` je zadnji uključeni dan naše preporuke. Ne daje informaciju o trajanju licence. Nakon isteka poveznica javlja da preporuka više nije aktualna. Katalog mora imati raznolika trajanja, žanrove i pružatelje, uključujući besplatan naslov kad postoji.
3. Izdvojiti samo posebno zanimljive naslove putem polja `feature`. Jedna preporuka može ući u izbor na naslovnici nakon 16 sati odabrane srijede, petka ili nedjelje. Prednost zadržavaju važnije lokalne informacije. Za večernji izbor koristi se raspored u Zagrebu. Nakon ponoći naslov nestaje.
4. Prema [službenom kinoprogramu](KINO_IZVORI.md) provjeriti svaki datum u `cinema.ts`. Različite satnice i dvorane odvojiti. Odabrani termin nestaje na početku projekcije. Kalendar kina ne mora sadržavati sve projekcije. Provjeriti i izmjene na dan dolaska. Ne unositi podatke u Lovable niti pokretati njegove poslove pri provjeri.
5. Pokrenuti `./node_modules/.bin/vitest run src/lib/watch src/components/outings src/lib/headlines`, oba TypeScript projekta i `npm run build`. Provjeriti poveznicu na određenu projekciju, dijeljenje, kratak izbor, stanje bez odgovarajućeg naslova i prikaz na mobitelu.
