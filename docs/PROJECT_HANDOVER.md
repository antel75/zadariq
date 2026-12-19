# ZadarIQ — pregled i preuzimanje projekta

## Vikend ručkovi od 19. prosinca 2026.

Na HP-u tri provjere marendi vikendom uključuju ručkove. Dodatna provjera subotom i nedjeljom u 12:00 po Zagrebu samostalno pregledava javne izvore. Nema novog Museova termina. Provjerene ponude objavljuju se na /marenda prema [uputama za vikend](MARENDA.md#vikend-ručkovi).

## Operativno stanje 18. prosinca 2026.

Ovaj odjeljak ima prednost pred starijim bilješkama ispod. Dana 18. prosinca 2026. na GitHub su poslane grana `codex/otkrica` i produkcijska grana `main` s [izdanjem marendi d293304](https://github.com/antel75/zadariq/commit/d29330467414d3320450f2629a6d28806abf1ff4). Zadržati privatne izvještaje u ignoriranoj mapi `.otkrica/`.

### Foto urednik

**Obavijesti su aktivne na produkciji od 18. prosinca 2026. u 23:03 po Zadru.** U izdanju `d70f827` poslan je jedan test iz Lovable Clouda kroz Vercel i Resend. Dostava je potvrđena u pristigloj pošti vlasnika u 23:02. Oba rasporeda su aktivna. Ranije upozorenje za ponedjeljak ostalo je u administraciji bez naknadnog slanja. Pri provjeri već aktivne integracije ne pozivati ponovno test niti mijenjati datum aktivacije.

U Resend timu `antlucin` domena `zadariq.city` koristi Forge u Irskoj. Ključ „ZadarIQ - Foto urednik” ograničen je na slanje s te domene. U Cloudflareu su `send` → `send.forge.rmta.net` i `rsend` → `rsend-euw1.forge.rmta.net` zapisi CNAME s isključenim proxyjem. Prethodni MX i TXT za Amazon SES na `send` zamijenjeni su. Zadržani su postojeći DKIM na `resend._domainkey`, delegacija `mail` na Lovable i web na Vercelu. Potvrđena je dostava iz Foto urednika. Druge funkcije koje koriste staru postavku `RESEND_API_KEY` ostaju odvojene.

Vlasnik je 18. prosinca 2026. odobrio samostalnu provjeru i odobravanje fotografija. Na HP-u je aktivan jedan zadatak „ZadarIQ · Foto urednik” u 08, 14 i 20 sati svakog dana po vremenu u Zadru. Potreban je prijavljen Windows korisnik, dostupan Codex i mreža. Dvojbe prijavljuje Anti u razgovoru na HP-u. Četvrtkom u 20 sati provjerava sljedeći ponedjeljak i nadoknađuje propušteno do nedjelje. Pri preseljenju ugasiti prethodni zadatak i provjeriti da postoji samo jedan aktivni pregled. [Postupak na Windowsima](../scripts/photos/FotoUrednik.md).

- Lovable Cloud je jedini izvor odluka i rasporeda. U potvrđenom projektu prvo primijeniti `scripts/lovable/photos.sql`, zatim `scripts/lovable/photo-editor.sql`. Za postojeću verziju `cd74bee` provjeren je i postupni prijelaz bez ponovne instalacije, dodavanjem stupca `editor_hold` i ograničavanjem prikaza razloga u `iq_photos` na administratorski pregled prijava na čekanju. Provjeriti da urednički zahtjev bez ključa vraća 401. Sam Vercel ne primjenjuje te izmjene.
- Vercelov `/api/photo-editor` prosljeđuje samo četiri radnje na `iq_photo_editor`. Na HP-u se čuva nasumični ključ od 32 bajta u obliku 64 mala heksadecimalna znaka, zaštićen Windows DPAPI za trenutačnog korisnika. U Lovable Cloud u `private.iq_photo_editor_key.key_hash` unijeti samo SHA-256 UTF-8 teksta tog ključa u heksadecimalnom formatu. Za trenutačnu obustavu pristupa ukloniti red ključa kroz Lovable Cloud i pauzirati zadatak. Za zamjenu uređaja promijeniti sažetak i provjeriti `last_check`. Ključ se ne smije spremati u repozitorij, naredbe, razgovor ili Vercel.
- Svaki ciklus pregledava sve otvorene prijave, uključujući propuštene. Odluka vrijedi samo za pregledanu verziju rada. Provjeriti sve isporučene formate, dopuštenje, potpis, privatnost, naslov, opis, poveznice i odabrani javni kontakt. Ako nema naslova, urednik ga dodaje. Odobravanje uzima prvi slobodni tjedan prema Europe/Zagreb uz isti lokot kao ručna odluka. Tjedan 14. prosinca pripada početnim pozadinama. Javni prikaz ovisi o datumu objave. Ne objavljivati prijave s dvojbama. Takvi radovi ostaju privatni i zaobilaze sve daljnje automatske odluke dok ih administrator ne riješi u [Fotografijama](https://www.zadariq.city/admin?tab=photos). Klijent nema ovlasti za odbijanje ili povlačenje.
- Testove `scripts/photos/weekly.sql` i `scripts/photos/editor.sql` pokretati isključivo u izdvojenoj lokalnoj bazi s lažnim ulogama. Za API koristiti `node --test scripts/photos/*.test.mjs`. Produkcijsku provjeru ograničiti na stvarni red i stvarne prijave.
- U Lovable Cloudu nakon urednika primijeniti `scripts/lovable/photo-alerts.sql`. Okidač odmah evidentira nove prijave i zahtjeve za odluku. Zadatak `zadariq-photo-alerts` svakih pet minuta obnavlja propuštene zapise. Od četvrtka u 20:30 do nedjelje upozorava na prazan termin za ponedjeljak. Ako rad čeka i nema potvrde pristupa redu više od 16 sati, upozorava na izostanak provjere. Očitavanje reda ne dokazuje da je rad odobren ili vizualno pregledan. Administrator kroz `iq_photo_alerts()` dobiva samo trenutačno važne obavijesti. U otvorenoj administraciji prikaz se osvježava svake minute i pri povratku na karticu. `scripts/photos/alerts.sql` je isključivo za lokalnu bazu `iq_inbox_test` bez stvarnog rasporeda ili računa.
- Za e-poštu Foto urednika nakon `photo-alerts.sql` primijeniti `scripts/lovable/photo-mail.sql` u Lovable Cloudu. U produkciji projekta `zadariq` na Vercelu koristiti tri tajne. `PHOTO_MAIL_TO` je jedina dopuštena adresa primatelja. `PHOTO_RESEND_API_KEY` je ključ samo za slanje s domene `zadariq.city`. `PHOTO_MAIL_TOKEN` je zasebna nasumična vjerodajnica od 32 bajta pretvorena u 64 mala heksadecimalna znaka. U privatnu tablicu `iq_photo_mail_config` upisati samo SHA-256 sažetak tog teksta u `key_hash`. Poslije promjene tajni napraviti novo produkcijsko izdanje. Staroj funkciji `send-email` ne dodavati ovaj ključ.
- U provjerenom projektu iz Lovable SQL uređivača uz isključeno slanje može se jednom pokrenuti `select private.iq_photo_mail_test()`. Rezultat potvrđuje stavljanje zahtjeva u red. U `private.iq_photo_mail_delivery` za `kind='test'` provjeriti `claimed_at`, `ack_at` i `sent_at`. Vrijeme slanja označava prihvat na Resendu. Posebno provjeriti dostavu u pretincu vlasnika. Nakon potvrde aktivirati samo nove događaje naredbom `update private.iq_photo_mail_config set enabled=true where singleton and not enabled`. Za pauziranje postaviti `enabled=false`. Pri ponovnom uključivanju počinje novi rok od kojeg se obavijesti šalju. Postojeći zapisi ostaju sačuvani.
- Produkcijski `/api/photo-mail` prima samo jednokratnu oznaku za događaj. `pg_net` ne dobiva API ključeve, adresu, fotografije ili sadržaj poruke. Prije preuzimanja Lovable provjerava aktualnost i dopušta samo jedan zahtjev po oznaci unutar četiri minute. Uz neuspjeh `zadariq-photo-mail` provjerava mogućnost ponavljanja svakih pet minuta, uz razmake 10 pa 30 minuta, najviše tri pokušaja u 23 sata s istim identifikatorom isporuke. Pozivi izvan produkcije i proizvoljni primatelji nisu dopušteni. Za probu bez mreže koristiti `node --test scripts/photos/mail.test.mjs` i `scripts/photos/mail.sql` samo u izdvojenoj lokalnoj bazi `iq_mail_test` bez stvarnog pg_net.
- U produkciji je 18. prosinca 2026. provjereno izdanje `1ba3abd`. Prvi ciklus Lovable Clouda u 22:15 zabilježio je nedostatak pozadine za ponedjeljak 21. prosinca. HP je u 22:16 pomoću PowerShella 7 pročitao stvarni red bez prijava i bez zadržanih radova. Na HP-u je prošla lokalna simulacija s dva formata i izmijenjenom revizijom. Prvo izvršavanje po rasporedu i obrada stvarne fotografije tada još nisu bili provjereni.

### Autorske izložbe, privatni atelje i profesionalni ispis

Ovo izdanje nadograđuje `ae6a613`. Za rad su potrebni ažurirani Lovable Cloud i Vercel s oznakom dopuštenja `personal-v3`.

Za fotografe lozinka mora imati od 10 do 128 znakova. Isto pravilo provjeravaju stranica za prijavu, API za fotografije i funkcija u Lovable Cloudu. Prvi ulazak vodi na `/autori/prijava#poziv=…`. Pozivnica je jednokratna i ostaje valjana do uspješne aktivacije ili isteka. Stvarne pozivnice ne koristiti za probu.

- `/autori` je javni pregled izložbi. `/autori/prijava` je privatni atelje s aktivacijom. Stari `/autori#poziv=…` prelazi na prijavu i uklanja kod iz adrese. Nemoj dijeliti izvorne poveznice pozivnica s publikom.
- `/autori/:slug` prikazuje radove po javnom potpisu iz galerije. Za različite fotografe osigurati različite javne potpise. Izložba se pojavljuje na popisu s prvom odobrenom fotografijom od njezina datuma objave. Posebno je pripremljen izravni profil `/autori/filip-brala` s monogramom i potvrđenom javnom adresom. Prije prve objave nema radova na tom profilu i nema ga u popisu ni u mapi stranice. Za izložbu s radovima vrijedi poveznica posljednje objavljene fotografije, uključujući izbor da se ne prikaže nikakva poveznica.
- Prije svake nove prijave autor izričito potvrđuje dopuštenje za osobnu nekomercijalnu upotrebu. Tekst je u `src/components/photos/PhotoPermission.tsx` i točki 6 uvjeta. U bazi su vrijeme, izdanje dopuštenja i sama prijava. Preglednik šalje isključivo odabrane JPG kadrove. Na svakom formatu autor bira postojeći potpis, dodaje svoj logo ili bira jedan od tri tipska potpisa. Urednik vizualno provjerava svaki kadar i vidljivost potpisa prije objave. Ako naslov izostane, urednik ga treba upisati prilikom odobrenja. Autorski naslov nije moguće prepisati.
- Na oba formata novi tipski potpis ima osnovicu na 96 % visine i slova veća za 20 %. Desni odmak iznosi 10,6 % širine na mobitelu i 6,2 % na računalu. Povećalo koristi izvornu razlučivost izvoza. Postojeći potpisi i već objavljeni JPG-ovi ostaju nepromijenjeni.
- Urednik u Fotografijama može izdvojiti jednog gosta s već objavljenim radom do kraja tekućeg mjeseca po vremenu u Zadru. Taj odabir vrijedi na naslovnici i izložbama. Ako odabira nema, samo pregled izložbi može prikazati najnovijeg gosta mjeseca kao izdvojenog gosta. Povlačenje fotografije uklanja isticanje. Godišnja izložba na `/autori?godina=2026` grupira javne radove po lokalnoj godini objave.
- Priča je neobvezna i ima do 220 znakova. Ispis je isključen za svaku novu sliku. Autor može spremiti poslovne kontakte u privatne postavke, zatim za pojedini rad uključiti javni kontakt preko WhatsAppa, e-maila ili webshopa. Urednik provjerava odabrani kontakt i konkretni rad. Promjena spremljenih kontakata ne mijenja ranije prijave. Povlačenje briše kontakt rada. Posjetitelju se priprema poruka s naslovom i produkcijskom poveznicom na rad ili se otvara autorova trgovina. ZadarIQ ne šalje upite, ne obrađuje narudžbe i ne naplaćuje proviziju.
- Privatna statistika u ateljeu obuhvaća predaje provjerenih JPG-ova pregledniku po radu i formatu. Uključuje ponavljanja. Ne utvrđuje jedinstvene osobe ni spremanje na disk. Pregledi i početne dvije statičke fotografije ne broje se. Za potvrdu preuzimanja vrijedi jednokratni kod od pet minuta, najviše 128 otvorenih potvrda po radu. Kod nedostupnog brojila preuzimanje je i dalje moguće.
- Pri objavi uskladiti Lovable Cloud i Vercel. U potvrđenom projektu u SQL uređivaču Lovable Clouda primijeniti u jednoj transakciji dogradnju iz `scripts/lovable/photos.sql` za `private.iq_photographers` (privatni `print_profile`) i `private.iq_photo_pairs` (stupci `print_offer`, `featured_month`, `downloads_mobile`, `downloads_desktop`, `download_receipts` i jedinstveni indeks `iq_photo_featured_month`) te novu definiciju `public.iq_photos(text,jsonb)` uz osvježavanje sheme. Provjeriti da funkcija sadrži `personal-v3`, `printProfile`, `printOffer`, `feature`, `downloaded` i `Europe/Zagreb` te da anonimni poziv uredničkog pregleda vraća 403. Zajedno objaviti API i klijent. Prethodna verzija klijenta ne šalje oznaku dopuštenja i stari otvoreni obrazac treba osvježiti. Kod povratka uskladiti klijent i funkciju uz provjeru prijava bez naslova. Sačuvati dodane stupce i zapise.
- Izolirani test obuhvatio je staru pozivnicu, početno dopuštenje, prijavu oba formata, urednički naslov, skrivanje zakazanog rada, izbor mjeseca na naslovnici, priču, ponovno učitavanje kontakata, zasebne provjere svih triju kanala i isključenog ispisa, godišnju izložbu, preuzimanja oba formata uz provjeru brojača i povlačenje. Testne prijave poništene su u lokalnoj bazi. U produkciji nisu korištene pozivnice niti su slane probne prijave.

### Zadar na ekranu i poklon tjedna · izdanje ae6a613

- [Izdanje 8b2c145](https://github.com/antel75/zadariq/commit/8b2c145cb8bd8dc6469b9c8792f88affb45a845b) objavilo je dvije potpisane fotografije ZadarIQ-a. [Protiv vjetra](https://www.zadariq.city/pozadine/protiv-vjetra) je prvi hit, a [Kad zapuše jugo](https://www.zadariq.city/pozadine/kad-zapuse-jugo) dostupna je u istoj galeriji. Na javnoj domeni potvrđeni su prikazi na 375 i 1280 px, pojedinačne poveznice s metapodacima za dijeljenje i sva četiri JPG-a usporedbom s odobrenim kopijama.
- Te dvije fotografije imaju zasebne preglede i izdanja za mobitel (1440 × 3200) i računalo (3840 × 2160) u `public/pozadine/`. Popis i redoslijed su u `src/lib/photos/collection.ts`. Izvorne fotografije i neodobrene ilustracije ostaju privatne. Prve dvije pozadine poslužuje Vercel i ostaju dostupne bez API-ja. Uklanjaju se izmjenom popisa i javnih datoteka kroz novo izdanje. API galerije vraća samo naknadne radove fotografa.
- Prije nadogradnje u Lovable Cloudu potvrđeni su projekt i nula aktivnih prijava. U SQL uređivaču ažurirane su funkcije iz `scripts/lovable/photos.sql`. Nakon primjene potvrđeni su provjera rezolucije, tjedan po Europe/Zagreb, prazna galerija vanjskih autora i odgovor 403 za anonimni urednički pregled. Test `scripts/photos/weekly.sql` koristi lažne uloge i smije se pokrenuti samo u izoliranoj lokalnoj bazi.
- Na `/autori` svaki pozvani fotograf jednokratno aktivira svoj pristup. Uređuje kadar za jedan ili oba uređaja, prilaže logo i odobrava osobnu upotrebu. Preglednik šalje samo potpisane izvedenice. U `/admin` pod Fotografije urednik provjerava sve priložene kadrove, opis, privatnost i eventualnu HTTPS poveznicu autora.
- Rad prije objave vide samo fotograf i urednik. Tjedan od 14. prosinca 2026. zauzimaju početne fotografije. Svaki odobreni rad dobiva prvi slobodan tjedan, odmah ako je tekući tjedan slobodan ili u ponedjeljak u ponoć po Europe/Zagreb. Datum objave provjeravaju galerija i izravni pristup slici. Ako nema novog poklona, prethodni nosi oznaku „Iz zbirke”. Autor ili urednik može povući fotografiju prijavljenu preko Autorskog kutka. Tada se uklanjaju slikovni podaci iz aktivne baze i ostaju podaci o prijavi i privoli. Povlačenje ne opoziva preuzete kopije.
- U Lovable Cloud SQL uređivaču primijenjen je [foto modul](../scripts/lovable/photos.sql). Dvije privatne tablice imaju RLS bez izravnog pristupa klijenata. RPC provjerava sesiju za autore i postojeću ulogu admin za urednike. Za prve dvije pozivnice spremljeni su samo sažeci kodova. U transakciji s poništenjem provjereni su aktivacija, odbijanje ponovljenog koda, prijava rada, zaštita pregleda i povlačenje. Nakon probe ostale su dvije neaktivirane pozivnice i nula radova.
- Za novu pozivnicu generirati 32 nasumična bajta lokalno i kodirati base64url. U Lovable pohraniti samo SHA-256 heksadekadski sažetak tog teksta, korisničko ime, javni potpis i datum isteka. Poveznicu s fragmentom `#poziv=` predati privatno. Prije obnove pristupa zasebno potvrditi identitet autora i u istom koraku s promjenom sažetka poništiti lozinku, sesiju, istek sesije i brojač pokušaja. Lozinke, kodovi i adrese ne idu u Git. Zadnja uspješna prijava vrijedi sedam dana.
- Vercel [API](../api/photos.mjs) koristi postojeće javne VITE_SUPABASE varijable za točno određeni projekt i poslužuje slike bez predmemoriranja. Po fotografu do 20 prijava, uključujući povučene u prethodna 24 sata, do 1,35 MB po slici. Prije proširenja kruga autora provjeriti kapacitet baze, čuvanje zapisa i prijelaz na privatnu pohranu objekata. Provjere uključuju `node --test scripts/photos/api.test.mjs`, Vitest i pregled oba formata.

### Prijenos zadataka na Windows, 18. prosinca 2026.

Na početku prijenosa na GitHubu, Vercelu i oba računala potvrđeno je [95bf0b0](https://github.com/antel75/zadariq/commit/95bf0b051a2c1e693b526cff3c1a881b4ccd87d6). Uključuje 15 dodatnih stavki dnevnog jelovnika na Viru i prethodno izdanje s Vidikovcem i defibrilatorima. Prijenos zadataka ne zahtijeva novo izdanje stranice, promjenu Lovable Clouda ni novi raspored u Museu.

- Potvrđeno je šest aktivnih zadataka na HP-u i svih šest kopija u stanju PAUSED na Macu. Samostalna objava preko GitHuba i Vercela odobrena je za tri provjere marendi i jutarnja otkrića. Nedjelje i tjedni vodič ostaju na provjeri bez samostalne objave. Zadržati jedan aktivan primjerak svakog zadatka. U slučaju povratka najprije potvrditi pauzu na HP-u pa nastaviti odgovarajući zadatak na Macu.
- Na Windowsima koristiti lokalni klon s aktualnog `main`, Node 24, `npm.cmd`, Python s `-X utf8 -B` i podacima za Europe/Zagreb. Naredbe za taj uređaj nalaze se u lokalnom korisničkom profilu izvan repozitorija. Upute za pokretanje, korisničke prijave i privatne adrese razgovora ne stavljati u Git. Pisati UTF-8 bez BOM-a. Provjeriti da izgradnja nije dodala izmjene u generiranu MCP funkciju.
- Na HP-u prošlo je 190 Vitest, 28 Node i 28 Python testova, oba TypeScript projekta i izgradnja. Provjereno je probno slanje na GitHub bez upisa. U Braveu su bila dostupna oba izvještaja Musea i izvorna javna ponuda na Viru. Nakon ponovnog pokretanja računala potvrđeni su pristup Codexu i probno slanje na GitHub. Odvojeno provjeriti pokreću li se preglednik i njegovo proširenje bez ručne pomoći. Prvo redovito izvršenje zadataka na HP-u zasebno potvrditi.
- Lokalna proba bez objave obradila je pet skupina jutarnjih izvora, tri kalendara, izlete, filmove i četiri marende. Provjera nedjelja na HP-u uspjela je dohvatiti 22 izvora. Javni API vratio je djelomičan rezultat. Radar je uz upozorenje prikazao 41 poslovnicu za 20. prosinca, od toga 29 sa službenom satnicom. Broj redaka iz API-ja ne predstavlja ukupan broj lokacija na stranici.

### Provjera domene i uredničke izmjene nakon objave

- Provjera 18. 12. 2026. Stari `zadariq.lovable.app` na HTTP i HTTPS vraća 404. Na HTTPS su 404 i `/radar`, `/robots.txt` i `/sitemap.xml`. Adresa bez www preusmjerava 307 na `https://www.zadariq.city/`. Naslovnica potvrđuje glavni URL na www, a produkcijski sitemap navodi samo taj host. Na javnoj domeni kompas je zamijenio stari favicon.ico. Ažuriranje rezultata Google pretraživanja provjerava se zasebno. Preostala adresa u `SAMPLE_PROJECT_URL` je primjer za pretpregled e-pošte.
- Uklanjanje stare adrese iz pretrage ne zahtijeva brisanje Lovable projekta. Produkcijska baza, prijave i funkcije ostaju na Lovable Cloudu. Prije eventualne migracije zasebno inventarizirati i testirati bazu i RLS, datoteke, korisnike, OAuth, tajne, rasporede, funkcije, e-poštu i obavijesti te osigurati provjeren povrat.
- U jutarnji izbor i tjedni vodič dodana su [pravila privatnosti](JUTARNJI_IZBOR.md) bez promjene termina. Lokalna izgradnja provjerava pregledani sadržaj [Otkrića](OTKRICA.md) i [dnevne marende](MARENDA.md).
- Nakon objave ispitan je zaseban razgovor u web-aplikaciji Muse za pretragu javnih poslovnih objava na Facebooku po izrazima i šest mjesta. Od četiri lokala s potvrđenim jelima tri su bila izvan imenika. Dvije ponude bile su dnevne, dvije tjedne. Prije uporabe provjeriti slike po stupcima, cijene i moguće razlike između slika i opisa. Rezultat probne pretrage ostaje u privatnom izvještaju u `.otkrica/izvjestaji/`. Muse nema pristup repozitoriju ili bazi za ovaj zadatak. Za dnevni rad postavljena su tri privatna Muse izvještaja i tri lokalne Codex provjere preko preglednika. Nema izravne API veze. Samo Codex nakon neovisne provjere može objaviti dnevne marende. Vrijede [urednička neutralnost](OTKRICA.md) i [postupak za marende](MARENDA.md).
- Dana 18. 12. usklađeni su jutarnji izbor i tjedni vodič. Tjedni vodič ostaje privatan. U jutarnjem izboru Codex ima uredničku ovlast za objavu provjerenih iznimno korisnih naslova u rubrici Zadar danas. Sadržaj je servisni, bez politike, osobnih priča, tračeva i svjetonazorskih prijepora.
- Zaseban dnevni zadatak u Museu za otkrića potvrđen je kao aktivan u 6:40 po Zagrebu. Postojeći lokalni [jutarnji izbor](JUTARNJI_IZBOR.md) u 7:30 uključuje usporedbu s tim izvještajem. Ostaje ukupno šest lokalnih zadataka. U probnoj pretrazi tri od pet tragova već su bila u kalendaru. Uvedena je zasebna potraga izvan kalendara i provjera ponavljanja. Prvo redovito preuzimanje tog izvještaja treba potvrditi. Muse nema ovlast objave na naslovnici.
- [Postupak objave kratkih naslova](JUTARNJI_IZBOR.md) ograničen je na izdvojene zapise, provjerene stranice organizacija i kontrolne zbrojeve tih zapisa. Kod objave provjerava i istek po zagrebačkom vremenu. Za Vidikovac je provjerena adresa mjesnog odbora. Objavljuju se samo usklađeni datumi programa. Na `/emergency#avd` ostaju četiri orijentira prema Gradu Zadru, bez pretpostavke dostupnosti i točnih koordinata uređaja. Prije izmjene tih podataka ponovno provjeriti izvor i povezani naslov.

### Objave

- Oko 09:59 po Zagrebu potvrđeno je [izdanje d293304](https://vercel.com/antlucin-4679s-projects/zadariq/2nf8Zuw1wewTPfoxZWNydjf65d3w) na obje domene. Prethodna verzija za povrat je `072b505`. Provjereno je 11 lokala, četiri dnevna jelovnika, devet jela, sedam do 10 €, pretraga Vira, izravna poveznica i istjecanje ponuda na 375 i 1280 px. Prošlo je 185 testova aplikacije, obje provjere tipova, ciljani ESLint i izgradnja. Puni lint i dalje ima 81 grešku i 12 upozorenja.

- Oko 09:16 po Zagrebu potvrđeno je [produkcijsko izdanje 072b505](https://vercel.com/antlucin-4679s-projects/zadariq/GoSb91j6WMkU35aBwV8BneRwKPrM) na obje domene. Dvije produkcijske izgradnje za isti SHA. Prethodna verzija za povrat je `5162e08`. Uspješne provjere uključuju TypeScript za aplikaciju i Node, izgradnju, 184 Vitest, 23 Node i 28 Python testova. Lint i dalje prijavljuje 81 grešku i 12 upozorenja. Potvrđena je podudarnost ikona i sw.js s produkcijskim datotekama, 330 URL-ova u sitemapu i odgovori 200 za 11 javnih resursa. Na širinama 375 i 1280 px otvorene su javne stranice s blokiranim vanjskim izvorima i bez upisa. Provjereni su Marende s osam lokala, Gledaj, naslovnica i Otkrića. Bez primjene migracija i funkcija u Lovable Cloudu.

- U 07:52 po Zagrebu objavljeni su naslovi na [www.zadariq.city](https://www.zadariq.city/). Vercel je potvrdio [izdanje 5162e08](https://vercel.com/antlucin-4679s-projects/zadariq/2LZJaMVecQjRotLeVejvR5gRuLGK) na obje domene. Provjereni su javni JSON obaju prijevoznika, DHMZ, pet izdvojenih tema te dijeljenje i povratak na događanje na mobitelu i računalu. U slučaju povrata na prethodni redizajn odabrati `d4bb585`. Za [Gledaj](GLEDAJ.md) vrijedi zasebna provjera.

- Vercelov API i CLI prepoznaju projekt `zadariq`, ID `prj_HElLogQLIhDJWXQBTMH5HT2Mif9j` u timu `antlucin-4679s-projects`. Git repozitorij je `antel75/zadariq`, produkcijska grana `main`, Vite i Node 24. Tri varijable VITE_SUPABASE postoje za sva tri okruženja. Vrijednosti nisu čitane. Preview zahtijeva Vercelovu prijavu. Oba javna naziva potvrđena su u istom projektu.
- Na zahtjev za objavu ponovno je uključen promet. Vercel je nakon probne verzije izgradio `main`. U 07:25 po Zagrebu [produkcija](https://www.zadariq.city/) je na izdanju `d4bb585`, [objava dpl_AMF2SZ3ioDqQuTS3S6JdxvDndFxE](https://vercel.com/antlucin-4679s-projects/zadariq/AMF2SZ3ioDqQuTS3S6JdxvDndFxE) ima stanje READY. Domena bez www preusmjerava na www. Za eventualni povrat prethodni kod je `c520783`. Dvije uzastopne produkcijske izgradnje imaju isti novi SHA pa prije povrata provjeriti kod izdanja.
- Javno su provjereni naslovnica, gradski vodič, događanja, marenda, izleti, Puls, prognoza, tri DHMZ XML odgovora, prikazi radara, dijeljenje i poveznice. Na 390 i 1280 px radi povratak na odabranu lokaciju iz poveznice, filtriranje po satu i karta. Provjere nisu pisale u bazu. CLI je pri provjeri zaštićene probne verzije automatski stvorio pristup za automatizaciju. Taj pristup je opozvan i potvrđeno je njegovo uklanjanje. Za buduće provjere izbjegavati stvaranje trajnih pristupa.
- [API](https://www.zadariq.city/api/sunday) vraća JSON. U probnoj provjeri dostupna su 22 izvora, a u produkciji 20 uz oznaku `partial`. Izostali su imenici `radne` i `portal`. Javni radar dopunio je rezultate provjerenom kopijom iz 06:31. Za 20. prosinca vidljiva je 41 lokacija, od toga 29 službenih i 12 podudarnih. Za 27. prosinca vidljive su tri službene satnice. Za 3. i 10. siječnja još nema potvrda. U postavkama projekta potvrđen je raspored `0 4 * * 0,3,5,6` za `/api/sunday`. Prvo zakazano izvršavanje provjeriti u zapisnicima nakon 19. prosinca u 04 h UTC.
- `npm run build` pokreće provjerenu generaciju sitemapa u Viteu. Ovisnost o `bunx` za taj korak uklonjena je. Lokalno se čuvaju zadnji odobreni ID-jevi iz XML-a. Vercel ponovo čita samo odobrene ID-jeve za poznati projekt. Verzije u tri lock datoteke još nisu usklađene. Tijekom izgradnje Lovable MCP dodatak može sam promijeniti verzije u generiranoj funkciji. Provjeriti stvarne razlike prije commita.

### Lovable Cloud i prijam dojava

- Projekt Zadar Local Guide u Lovableu koristi zajedničku bazu `yxfaovaigwdbziewnppx`. U potvrđenom Lovable SQL editoru ranije je primijenjen samo [sandučić](../scripts/lovable/inbox.sql). Provjereni su pristup, anonimni poziv i transakcijski povrat testnog unosa. Novi podaci za kalendar, vodiče, satnice i lokacije objavljeni su preko Vercela. Nisu uređivani postojeći poslovi ni slane obavijesti. Stari automatski uvoz nedjelja vraćao je pogreške parsiranja. Pripremljeni SQL novog uvoza ostao je neprimijenjen.
- RPC `send_guide_tip` zaprima temu, naziv, tekst i opcionalnu HTTPS poveznicu. Urednik u administraciji vidi nove dojave, pregledane i arhivu. Potvrđena dojava ne objavljuje se automatski. Prije šire promocije uključiti nadzor ograničenja prometa, učestalosti, čuvanja podataka i moderatorskog procesa. Dojave se ne koriste za dodjelu vlasničkih ovlasti.
- Vlasnički zahtjevi idu na pregled. Uređivanje provjerava stvarno vlasništvo po ID-u objekta. Zahtjev za provjeru više ne šalje OIB ni dokumente. Stara probna ploča vodi na vlasničku nadzornu ploču. Registracija koristi službenu potvrdu autentikacije. Potpuna provjera s pravim prijavljenim ulogama, dostava e-pošte i slanje push poruka još nisu provedeni.

### Vodiči i održavanje

- Na naslovnici uz Otkrića modul Zadar danas bira do pet različitih tema. [Plovidba](PLOVIDBA.md) koristi vlastiti Vercel API `/api/sailings`, [sport](DERBIJI.md) čita javni `sports_events`, a [vrijeme](NASLOVI_VRIJEME.md) koristi prognozu i županijska upozorenja. [Sunce](SUNCE.md), [Advent](ADVENT_NASLOVI.md) i posebni noćni polasci koriste datirane lokalne podatke. Za provjeru pokrenuti `node --test scripts/sailings/*.test.mjs` i testove u `src/lib/headlines` i `src/components/discover`. Na adresi `/?naslov=<id>` istekli naslov ostaje označen kao nedostupan. Izdvojene obavijesti ne aktiviraju slanje poruka ni upise u bazu.

- [Radne nedjelje](NEDJELJE.md) koriste 22 izvora, četiri datuma po Zagrebu, pravila zastare, ručnu provjeru i prikaz djelomičnih rezultata. Vercelov cron u `vercel.json` može početi tek nakon produkcijske objave. [Provjera lokacija](PROVJERA_LOKACIJA.md) opisuje 888 zapisa, promjene odredišta i ograničenja.
- [Događanja i izleti](DOGADANJA.md) obuhvaćaju 206 najava, među njima 99 adventskih termina i 134 ukupno na području grada Zadra. Najkasniji najavljeni početak je 22. listopada 2027. Tri rute za izlet mijenjaju se ponedjeljkom po Zagrebu čak i kad urednički alat nije pokrenut. [Marenda](MARENDA.md) obuhvaća jedanaest lokala. Cijene iz redovnog jelovnika nestaju nakon 14 kalendarskih dana, a dnevna ponuda po isteku posluživanja ili u 15 sati ako kraj nije naveden. [Ilustracije i upute](VODICI_SLIKE.md).
- [Prognoza](PROGNOZA.md), [prijevoz i parking](PRIJEVOZ.md), [Puls grada](PULS.md), [zdravstvene adrese](ZDRAVLJE_LOKACIJE.md). Prije komercijalnog korištenja provjeriti uvjete izvora prognoze. Ograničenja glasanja u Pulsu na uređaju nisu zaštita od automatiziranih prijava na poslužitelju.
- Raspored na HP-u računa se po zagrebačkom vremenu. Radne nedjelje provjeravaju se srijedom, petkom, subotom i nedjeljom u 6:15. Tjedni vodič srijedom u 7:15, jutarnji izbor svaki dan u 7:30. Za dnevne marende Muse pretražuje u 7:00, 9:30 i 11:00. Codex na HP-u provjerava i objavljuje promjene u 7:10, 9:40 i 11:10. Potrebni su dostupan HP, prijava u Windows, aplikacija, mreža i prijavljeni računi. Prvi redoviti prolaz cijelog postupka treba potvrditi.
- Osim standardnih provjera pokrenuti `node --test scripts/sunday/*.test.mjs`, `python3 -B -m unittest discover -s scripts/otkrica` i provjere iz vodiča. Prošlo je 129 Vitest testova, 16 Node testova i 28 Python testova, oba TypeScript projekta i build. Ciljani ESLint izmijenjenih datoteka prolazi. Potpuni ESLint i dalje prijavljuje 81 pogrešku i 12 upozorenja na drugim datotekama.
- Na izgrađenoj verziji ispitana su 63 prikaza na širinama 320 i 1280 px uz izolirane odgovore. Dodatno su otvoreni stvarni javni izvori za 13 prikaza bez slanja i zapisivanja. Povrat s poveznice na poslovnicu, odabir datuma, izbornici, karta, filtriranje po satu i dijeljenje isprobani su lokalno. Teren, rute na telefonu i povratni pozivi produkcijske autentikacije zahtijevaju dodatnu provjeru.

---

## Izvorni pregled u rujnu 2026.

Provjereno 27. rujna 2026. Osnova: `e3436aa1d08b32c1a5316368d7ee24607bed44e1`.
Ovo je mapa postojećeg sustava i otvorenih provjera, ne potvrda da su sve produkcijske postavke provjerene.

## Repozitorij i objava

| Stavka | Potvrđeno stanje |
| --- | --- |
| GitHub | https://github.com/antel75/zadariq — javni repozitorij |
| Glavna grana | `main`, GitHub javlja `protected: false` |
| Pristup GitHubu | Povezani račun ima admin/push/pull ovlasti |
| Lokalna kopija | `/Users/antelucin/zadariq`; bila je 140 commitova iza GitHuba, usklađena fast-forward postupkom |
| Javna domena | https://zadariq.city preusmjerava na https://www.zadariq.city/; početna i radar otvoreni u pregledniku |
| Vercel | projekt `zadariq`, prostor `antlucin-4679s-projects` prema GitHub statusu objave |
| Posljednja pronađena produkcijska objava | GitHub deployment `6659805119`, commit `e3436aa`, status `success`, 2026-09-25 11:37:08 UTC |
| Adresa te objave | https://zadariq-5yelq3hpo-antlucin-4679s-projects.vercel.app |
| Supabase projekt u kodu | `yxfaovaigwdbziewnppx` |
| CI u repozitoriju | Nema praćenih GitHub Actions workflow datoteka |

GitHub zapis potvrđuje produkcijsku objavu. To samo po sebi ne potvrđuje aktualne postavke domene, DNS-a, build okruženja ili sigurnosnih kopija. Vercel i Supabase integracije sada su dostupne, ali njihove veze nemaju potvrđen pristup ZadarIQ resursima; rezultati provjere su ispod.

### Provjera povezanih računa, 27. rujna 2026.

- **Vercel:** popis timova vraća prazan popis. Dohvat poznate produkcijske objave vraća HTTP 403 za `antlucin-4679s-projects`, ID `team_qctaFs2K45k1e0GsLvTW3ufs`, uz poruku da treba ponovno autorizirati taj prostor. Potrebno je povezati račun/ovlasti za taj prostor; sama instalacija integracije nije osigurala pristup projektu.
- Vercelov dohvat projekta dodatno ima nesklad konektora: javna shema očekuje `projectId`, a pozadinska validacija traži `idOrName`. I nakon pokušaja s oba polja zahtjev pada. To je zaseban problem alata, ne dokaz o stanju projekta.
- **Supabase:** popis dostupnih projekata ne uključuje ZadarIQ. Izravan dohvat `yxfaovaigwdbziewnppx` vraća zabranu pristupa. Potrebno je potvrditi račun/organizaciju vlasnika tog projekta i uključiti ga u autorizaciju veze.
- Korisnik je potvrdio: ZadarIQ backend je Lovable Cloud, EU regija, najmanji paket (prema Lovableovoj informaciji). Nije na njegovu samostalnom Supabase računu. Administrativne promjene baze, funkcija i obavijesti izvršava Lovable. Preview i produkcija koriste istu bazu; provjere prikaza raditi čitanjem. Nije potrebna migracija za frontend redizajn.
- Nijedna produkcijska postavka ni podatak nisu promijenjeni tijekom ovih provjera.

## Arhitektura

```mermaid
flowchart TD
  G[GitHub main] --> V[Vercel: statički Vite frontend]
  V --> U[Preglednik: React aplikacija]
  U --> C[Statički katalog u src/data]
  U --> S[Supabase: baza, Auth, RLS]
  U --> F[Supabase Edge Functions]
  F --> E[Vanjski izvori, e-pošta, push]
  F --> S
  U --> M[Leaflet i OpenStreetMap]
  L[Lovable integracije] --> U
```

React 18, TypeScript, Vite 5, Tailwind, shadcn/ui, React Router, TanStack Query. Nema zasebnog klasičnog aplikacijskog servera u repozitoriju. Serverski dio je uglavnom u Supabase Edge Functions; postoji i Lovable MCP integracija u Viteu i Supabaseu.

| Dio | Gdje se nalazi | Uloga |
| --- | --- | --- |
| Pokretanje i rute | `src/main.tsx`, `src/App.tsx` | Provideri, rute, odgođeno učitavanje nekih stranica |
| Početna | `src/pages/Index.tsx`, `src/components/dashboard/HomeDashboard.tsx` | Rezident/turist, pretraga, radari, gradski blokovi |
| Radar | `src/pages/CityRadar.tsx` | Aktivni slojevi, lokacija, datum, spajanje rezultata |
| Karta i popis | `src/components/radar/{RadarMap,RadarSheet,LayerChips}.tsx` | Leaflet karta, donji panel, filtri |
| Podaci radara | `src/lib/radar/` | Tipovi, registar slojeva, katalog, otvorenost |
| Katalog | `src/data/mockData.ts`, ostali `src/data/*` | Stvarni nazivi/adrese pomiješani sa statičkim i simuliranim metapodacima |
| Baza u frontend kodu | `src/integrations/supabase/{client,types}.ts` | Klijent i generirani tipovi; tipovi nisu dokaz aktualne sheme |
| Prijava | `src/hooks/useAuth.ts`, `src/integrations/lovable/` | Supabase sesija, provjera admin uloge, Lovable OAuth |
| Administracija | `src/pages/AdminPanel.tsx`, `src/components/admin/` | Radna vremena, nedjelje, objekti, zdravstvo, događanja i obavijesti |
| Vlasnici | `src/pages/owner/` | Profil, zahtjevi za vlasništvo, uređivanje i ponude |
| Gradski sažetak | `src/pages/ZadarDanas.tsx` | Sažetak dana; odvojen od radara |
| Serverske funkcije | `supabase/functions/` | 25 direktorija funkcija, ne računajući `_shared` |
| Migracije | `supabase/migrations/`, `drizzle/migrations/` | 35 Supabase SQL datoteka i zasebna Drizzle migracija |
| SEO | `src/components/PageSEO.tsx`, `scripts/generate-sitemap.ts`, `public/` | Canonical, sitemap, robots i llms |
| Objavljivanje SPA | `vercel.json` | Sve rute preusmjerava na `index.html` |

## Radar: stvarno aktualno stanje

`/radar` otvara CityRadar. `/sunday-radar` preusmjerava na `/radar?layer=sunday`. Oba bannera na početnoj vode na isti sustav. Parametar `layer` dodaje sloj spremljenim ili zadanim slojevima: **ne izolira nužno samo nedjeljni sloj**.

Slojevi: otvoreno sada, radna nedjelja, ljekarne, gorivo, EV punjači i parking. Zadano su uključeni otvoreno sada i nedjelja. Karta preuzima Leaflet i marker clustering s unpkg CDN-a te pločice s OpenStreetMapa. Donji panel počinje na 84 px visine. Lokacija se traži pri ulasku, a udaljenost je zračna, ne vrijeme ili duljina stvarne rute.

| Skup podataka | Izvor i tok |
| --- | --- |
| Osnovni objekti | `mockData.ts` + odobreni `pending_places`, zajednički loader `src/lib/radar/places.ts` |
| Izmjene radnog vremena | `business_hours_overrides` + funkcije u `mockData.ts` |
| Nedjelje | `shop_sunday_schedule`; poslovnice povezane preko statičkih ID-eva ili prefiksa `ap_` |
| Uvoz nedjelja | `scrape-sunday-shops`: radne-nedjelje.com → geokodiranje Nominatim → poslovnice/raspored/status uvoza |
| Dežurstva | `duty_services`; radar povezuje ljekarne po normaliziranom nazivu |
| Zdravstvo | `health_places` i `useHealthPlaces`; radar ljekarni trenutačno koristi svoj kataloški tok |
| EV | `ev_chargers`, izvještaji u `ev_charger_reports` |
| Događanja i sport | `city_events`, `sports_events`, više scrape/fetch funkcija |
| Komunalne informacije | `power_outages`, `water_outages`, `city_alerts` |
| Vlasnici i ponude | `owner_profiles`, `business_ownership`, `ownership_claim_requests`, `business_offers`, audit/pending tablice |
| Push | `push_subscriptions`, `public/sw.js`, `send-sunday-push`, `send-morning-brief` |

## Okruženja, ključevi i rasporedi

- Frontend treba `VITE_SUPABASE_URL` i `VITE_SUPABASE_PUBLISHABLE_KEY`. Lokalno pri pregledu nije bilo `.env` datoteke ni tih varijabli u procesu.
- Serverske funkcije koriste Supabase URL, anon/publishable i service-role ključ; ovisno o funkciji i `RESEND_API_KEY`, `LOVABLE_API_KEY`, `API_FOOTBALL_KEY`, `THESPORTSDB_KEY`, VAPID ključeve i njihove V2 inačice. To su nazivi iz koda, ne potvrda da su vrijednosti postavljene u produkciji.
- Drizzle konfiguracija koristi `LOVABLE_DB_MIGRATION_URL`. Prazna `drizzle/schema.ts` nije cjelovita shema baze. Ne generirati destruktivni diff iz nje.
- MCP serverski sloj koristi `SUPABASE_URL` i publishable/anon ključ te token pozivatelja.
- Privatne ključeve držati u upravljačkim okruženjima; nikada u `VITE_*`, dokumentaciji ili chatu. Javni Supabase i VAPID ključevi nisu zamjena za pravila pristupa bazi.
- `supabase/config.toml` sadrži raspored nedjeljnog pusha. Sama deklaracija nije dokaz aktivnog zadatka. Migracije uključuju pg_cron/pg_net; stvarne `cron.job` zadatke i povijest izvođenja treba provjeriti u projektu.
- Funkcije imaju neujednačenu konfiguraciju `verify_jwt`; mnoge su isključene. Provjeriti svaku funkciju koja piše servisnim ključem i stvarnu gateway konfiguraciju, bez pokretanja scraper/push funkcija radi provjere.
- Lovable ovisnosti: OAuth, autentikacijske poruke, MCP/Vite dodatak, razvojni tagger i migracijski tok. Ne uklanjati ih naslijepo.

## Rezultat provjera aktualne verzije

Provjere su ponovljene nakon usklađivanja GitHuba i lokalnih ovisnosti. Raniji nalazi za stari commit `b5a81d9`, uključujući TypeScript grešku u obrisanoj stranici SundayRadar, nisu nalazi aktualne verzije.

| Provjera | Rezultat |
| --- | --- |
| Instalacija ovisnosti | Uspjela s `npm install --no-package-lock --ignore-scripts --no-audit --no-fund`; postojeće lock datoteke nisu promijenjene. Ovo je priprema za pregled, ne konačno odabran ponovljiv instalacijski tok. |
| `npm run build` | Prolazi. Sitemap prebuild ne radi bez `bunx`, ali `|| true` skriva neuspjeh. Prisutna CSS import i bundle-size upozorenja; glavni JS oko 1,61 MB prije gzipa. |
| `tsc -p tsconfig.app.json --noEmit` | Prolazi za frontend. Ovo ne provjerava Deno Edge Functions. |
| `npm test` | Prolazi jedan primjer testa; nema pokrivenosti poslovnih funkcija. |
| `npm run lint` | Ne prolazi: 158 grešaka i 21 upozorenje. |
| Produkcijski preglednik | Početna i radar se učitavaju. Radar je pokazao 114 rezultata sloja otvoreno sada i 20 nedjeljnih rezultata te oznaku izvora radne-nedjelje.com, 27. 09. 06:00. To potvrđuje prikaz podataka, ne njihovu stvarnu točnost ili cron konfiguraciju. |
| Lokalno izvršavanje s podacima | Još nije potvrđeno: nema lokalnih frontend Supabase varijabli. |

Vite MCP dodatak tijekom builda ponovno generira `supabase/functions/mcp/index.ts`. Pri ovoj provjeri promijenio je šest referenci verzije MCP paketa; te su sporedne promjene vraćene. Prilikom budućih buildova pregledati i diff serverske generirane datoteke. Instalacija bez ažuriranja locka razriješila je kompatibilne novije pakete, pa ovaj rezultat nije dokaz identičnog dependency stabla Vercelove objave.

U produkcijskom popisu vidljivi su i ponovljeni nazivi objekata s različitim radnim vremenima. Uz deduplikaciju slojeva treba uskladiti identitet poslovnica između statičkog kataloga i odobrenih unosa.

## Potvrđeni problemi i redoslijed rada

1. **Ponovljiva lokalna izgradnja.** Tri lock datoteke (`bun.lock`, `bun.lockb`, `package-lock.json`); npm lock ne prati sedam deklaracija aktualnog package.json. Bun nije lokalno dostupan, a predev/prebuild pozivaju `bunx` uz `|| true`. Najprije potvrditi Vercelov paketni alat i verziju runtimea, zatim uskladiti jedan tok.
2. **Vjerodostojnost informacija.** Katalog generira `ownerVerifiedAt`, `communityConfirmedAt`, `lastAutoChecked` relativno prema trenutku učitavanja (`hoursAgo`), pa se starim podacima prikazuje svježa provjera. Odobreni objekti dobivaju pretpostavljena radna vremena; Sunday sloj nadomješta nedostajuće vrijeme s 08–21. To odvojiti od potvrđenih podataka.
3. **Pouzdanost radara.** Statusi se ne osvježavaju samim protokom minute jer loader ovisi o datumu i live zastavici. Pogreške se pretvaraju u prazne rezultate. Isti objekt iz više slojeva nije dedupliciran po `sourceId`. EV zauzetost prevodi se u status „uskoro zatvara”. Datumska logika miješa Zagreb, lokalno vrijeme i UTC.
4. **Domene i autentikacija.** Canonical i sitemap i dalje upućuju na `zadariq.lovable.app`; reset lozinke vlasnika upućuje na `/owner/reset-password`, dok registrirana ruta glasi `/reset-password`. Provjeriti Supabase dopuštene redirect URL-ove i produkcijski auth hook.
5. **Shema i prava.** Usporediti obje migracijske povijesti i stvarnu bazu. `owner_profiles` se koristi u aplikaciji, a njegova CREATE TABLE definicija nije pronađena u praćenim Supabase migracijama. Novije RLS migracije mijenjaju starije politike — procjenjivati završno stanje, ne izdvojenu staru migraciju.
6. **Zaštita daljnjeg razvoja.** Uvesti smislene provjere ključnih korisničkih tokova, provjeru tipova u buildu/CI-u i dogovoriti zaštitu glavne grane. Trenutačni test je samo primjer `expect(true).toBe(true)`.
7. **Redizajn radara.** Sačuvati postojeći zajednički model slojeva; dodati pregledan primarni popis, kartu kao izbor, jasan datum i izvore radnog vremena. Nema potrebe ponovno graditi spajanje dvaju radara.

## Operativni postupak daljnjeg rada

1. Prije nove izmjene provjeriti radno stablo i dohvatiti aktualni GitHub HEAD, posebno dok Lovable još piše u isti repo.
2. Raditi na grani `codex/<opis>`, s pregledljivim promjenama i pripadajućom validacijom.
3. Potvrditi instalacijski tok i lokalne varijable; build bez varijabli ne dokazuje da aplikacija radi u pregledniku.
4. Provjeriti build, tipove, relevantne testove i korisnički tok. Postojeće lint dugove razlikovati od novih.
5. Vercel preview koristiti za provjeru prije produkcije. Provjeriti na koju bazu preview pokazuje prije testiranja unosa ili admin radnji.
6. Bazu i funkcije objavljivati zasebno od frontenda; GitHub/Vercel frontend deployment nije potvrda deploya funkcija ili primjene migracija.
7. Pri objavi zabilježiti SHA, adresu i rezultat provjere. Povrat frontenda raditi na prethodnu potvrđenu objavu; povrat baze planirati zasebno, uz provjerenu sigurnosnu kopiju.

## Što još treba potvrditi kroz povezane račune

- Vercel: stvarni Git integration, produkcijska grana, install/build naredbe, Node/Bun verzije, varijable po okruženjima, domene, logovi i povrat objave.
- Supabase: podudaranje projekta s produkcijom, migracije, tablice/politike, funkcije/verzije, cron zadaci, auth/SMTP/hook postavke, nazivi tajni, backup i mogućnost oporavka.
- Lovable: ostaje li aktivan paralelni editor te koje upravljane usluge trebamo zadržati ili kasnije zamijeniti.
- DNS i vlasništvo domene: pružatelj usluge i račun nisu utvrđeni iz repozitorija.

Ovaj pregled nije mijenjao produkcijske podatke, slao push ili e-poštu, primjenjivao migracije niti objavljivao novu verziju.

## Nastavak: prvi redizajn radara, 27. rujna 2026.

Korisnik je odobrio nastavak razvoja uz Lovable Cloud kao postojeći backend. Grana `codex/radar-list-view` polazi od `90bd46e` (dvije dodatne Lovable izmjene preview autentikacije uključene prije rada).

- Radar se zadano otvara kao popis; karta je dodatni, odgođeno učitani prikaz. Preview za admin uređivanje zadržava kartu.
- Dodani su naziv/adresa pretraga, filtar otvorenosti, odabir četiri nadolazeće nedjelje, kartice s adresom, izvorom, vremenom preuzimanja, navigacijom i pozivom kada postoji telefon.
- Sunday ulaz uključuje samo nedjeljni sloj. Lokacija se traži na korisnikov klik. Isti `sourceId` iz više slojeva spaja se, ali poslovnice s različitim ID-evima još zahtijevaju sređivanje podataka.
- Odobrenim mjestima radar više ne dodjeljuje izmišljena generička radna vremena. Nedjeljni raspored bez vremena ostaje nepoznat, umjesto 08–21. Ostali dijelovi aplikacije i statičke oznake svježine još nisu promijenjeni.
- Datumi se računaju prema Zagrebu. Statusi se osvježavaju svake minute; greške zahtjeva prikazuju se odvojeno od praznih rezultata.
- Backend shema, funkcije i produkcija nisu mijenjani. Za lokalno čitanje napravljen je ignorirani `.env.local` s već postojećim javnim frontend vrijednostima iz repozitorija; ne sadrži servisni ključ.
- Provjere: 8 testova prolazi (7 novih provjera + postojeći primjer), TypeScript prolazi, ciljana lint provjera CityRadar/RadarList/calendar i novih testova prolazi. Build prolazi uz prethodna upozorenja prebuild/CSS/veličine paketa.
- Preglednik: stvarni nedjeljni podaci učitani, pretraga Bipa/Konzum, filtar otvorenosti, odabir buduće nedjelje bez rasporeda i prelazak popis/karta provjereni; mobilna širina 390 px pregledana; u pregledanim konzolnim zapisima nema pogrešaka.

Prije objave još treba potvrditi Vercelovu autorizaciju za pravi prostor. Cjelovito sređivanje podataka, puna jezična lokalizacija radara (trenutačno HR/EN) i backend testno okruženje ostaju zasebni koraci.

### Jedan banner na početnoj

HomeRadarBanner prikazuje Radar Zadar od ponedjeljka do subote, a samo Sunday Radar cijelu nedjelju prema Europe/Zagreb. Provjerava promjenu dana svakih 30 sekundi i pri povratku na karticu. Isti blok koristi rezidentni i turistički prikaz; uklonjena je subotnja najava i ograničenje 06–22.

Dopuna: od srijede do subote Radar Zadar unutar iste kartice ima poveznicu „Otvoreno ovu nedjelju” na `/radar?layer=sunday`. Datum je nadolazeća nedjelja prema Zagrebu; bez objavljenog rasporeda prikazuje se postojeće stanje bez podataka. Ponedjeljkom i utorkom nema dodatne poveznice.

## Lokalna verzija Otkrića, 18. prosinca 2026.

Grana `codex/otkrica` iz GitHub main `c520783`. [Proizvod i urednički postupak](OTKRICA.md). Nova početna i priče su u `src/pages/Discover.tsx`, `src/components/discover/` i `src/lib/discover/`. Dosadašnji Index je na /grad, gradske rute i radari ostaju dostupni. Gradske stranice učitavaju se na zahtjev. Na novoj naslovnici nisu potrebni upiti prema Lovable Cloudu.

Skriptom `scripts/otkrica/cjenici.py` urednik može usporediti Pevex web i Konzum 3280. Ugrađeni presjek 17. 12. 2026. ima 975 parova plus zasebno dodan CM 16. Provjeriti uvjete korištenja i svježinu izvora prije javnog objavljivanja. Nisu zakazani automatski uvoz, obavijesti ni promjene produkcije. Dojave se pripremaju kao e-pošta, a korisnički odabiri ostaju lokalno.

Vite proširenje `scripts/story-cards.ts` stvara dist/otkrice/<slug>/index.html za pretpreglede poveznica. HTML i PageSEO koriste www.zadariq.city. Prije javne objave provjeriti odgovore stvarne domene za pojedine priče, sitemap i robots te povratne poveznice starih gradskih stranica. Aktivacija serverskih funkcija i dalje ide kroz Lovable.

Provjere lokalne verzije prošle su za 26 Vitest testova i 9 Python testova, oba TypeScript projekta te ciljani ESLint. Produkcijski build prolazi uz izostanak bunx i postojeće CSS upozorenje. Ručno je osvježen statički sitemap uz očuvane poslovnice. Vraćene su samo automatski generirane promjene verzije MCP-a. U pregledniku se uz izolirane vanjske zahtjeve otvaraju izbornik, vodič na /grad, nedjeljni radar, devet priča te kalkulatori. To ne potvrđuje dostupnost podataka radara uživo. Ukupni lint i dalje prijavljuje 157 grešaka i 21 upozorenje u ostalim datotekama.

## Jutarnji izbor, 18. prosinca 2026.

Na korisnikovu Macu aktiviran je lokalni zadatak „ZadarIQ · Otkrića uz jutarnju kavu” u Codexu. Svakog dana u 7:30 prema Zagrebu pokreće [urednički postupak](JUTARNJI_IZBOR.md). Ovisi o dostupnosti uređaja, Codexa, lokalne grane, mreže i javnih izvora. Zadatak se pokreće lokalno. Od 18. prosinca dopuštena je objava nakon uredničke provjere. Izvještaji i povijest iz `.otkrica/` nisu dio Gita, Vite ih ne poslužuje. Privatni izvještaj daje tragove za provjeru u javnim izvorima. Nema upisa u Lovable Cloud ni obavijesti pretplatnicima.

Probni prolaz obradio je pet skupina izvora. Arhivska usporedba 16. i 17. prosinca našla je četiri kandidata među 14.952 artikla METRO-a te nijedan među 972 usporediva para Pevexa i Konzuma. To nisu cijene za 18. prosinca. Prošlo je 28 izoliranih Python testova. Prvu stvarnu isporuku prema rasporedu još treba promatrati.

## Redizajn gradskog vodiča, 18. prosinca 2026.

Lokalna grana `codex/otkrica`. [Dizajn vodiča i podrijetlo panorame](GRAD_DIZAJN.md). Javne rubrike koriste `Masthead` i `Panels` iz modula Otkrića. Gradske i poslovne stranice koriste `CityShell`, a privola za OAuth ima zaseban prikaz. Rute za Otkrića ostaju odvojene od gradskih upita. `/owner/reset-password` prikazuje postojeći obrazac i vraća vlasnika na njegovu prijavu. Poveznice iz stvarne pošte i dozvoljene adrese preusmjeravanja u Lovableu treba posebno provjeriti.

U imeniku mjesta s prefiksom `ap_` više ne dobivaju zadano radno vrijeme. Zdravstveni profili s prefiksom `hp-` povezuju se s evidencijom zdravstvenih ustanova. Odsutni podaci o dežurstvima ostaju nepoznati. Dio podataka i dalje dolazi iz statičkog imenika pa prije objave treba provjeriti sadržaj i duplikate. Prijava pogreške putem `ReportModal` otvara nacrt e-pošte. Terenska prijava i stari prikaz za vlasnika označeni su kao demonstracija. Generiranje dnevne ankete pri otvaranju vodiča dopušteno je samo na produkcijskoj domeni u produkcijskom buildu.

Provjere su prošle za 49 testova u Vitestu i 28 u Pythonu, oba TypeScript projekta i Vite build. `bunx` nedostaje pa je build preuzeo postojeći sitemap. Cjeloviti ESLint i dalje prijavljuje 121 pogrešku i 18 upozorenja. U izoliranom pregledniku provjerene su javne rute na širinama između 320 i 1280 px. Na 390 i 1280 px provjereni su pretraga i povratak iz poslovnice, prelazak između radara i popisa i karte, odabir gastro događanja, parking te povratak na prijavu vlasnika. Vanjski zahtjevi u tim provjerama bili su blokirani ili simulirani. Time nisu potvrđeni stvarni rasporedi, kartografske podloge, prijavljeni računi ni slanje podataka. Nema izmjena funkcija, migracija, produkcijskih podataka ni objave na Vercelu.
