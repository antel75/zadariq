# Radne nedjelje u Zadru

Radar gleda četiri nadolazeće nedjelje uključujući današnju. Nedjelja se mijenja ponedjeljkom u ponoć po vremenu u Zagrebu. Ista se satnica koristi u radaru, popisu trgovina, kartici poslovnice i dnevnom pregledu. Kad nema podatka, stanje ostaje nepoznato. Redovno radno vrijeme ne popunjava prazninu.

## Odakle dolaze satnice

- [Popis izvora](../src/data/sunday/sources.json) sadrži 22 javna izvora. [Popis poslovnica](../src/data/sunday/locations.json) povezuje 97 lokacija s postojećim oznakama i njihovim alternativnim ID-jevima. Uspoređuju se marka, ulica, broj i nastavak broja. Za Ribolu u Ulici Krste Odaka 5a ostavljena je samo adresa jer se dostupne koordinate nisu slagale s lokacijom.
- [Čitanje izvora](../scripts/sunday/parse.mjs) i [usporedba](../scripts/sunday/collect.mjs) zajednički su poslužitelju i lokalnoj provjeri. Prednost ima izričita objava trgovine ili centra za datum i poslovnicu. Za Bipu i Pivac traži se dodatna datirana potvrda. Vrijeme centra ne prenosi se automatski na sve zakupce.
- [Konzum](https://www.konzum.hr/trgovine) daje raspored kroz [javni JSON](https://trgovine.konzum.hr/api/locations/). Čitač provjerava devet ID-jeva i točnu adresu svake poslovnice, kao i oba vremena za istu nedjelju. Red bez datuma ne dokazuje ni otvaranje ni zatvaranje.
- Ako nema službene satnice ni uredničkog unosa, traže se barem dvije različite stranice s jednakom satnicom. Imenici mogu dijeliti podatke, pa takvi rezultati nose posebnu oznaku. Koriste se [Radne nedjelje](https://radne-nedjelje.com/?location=zadar), [Nedjelja.hr](https://nedjelja.hr/zadar), [Portal.hr](https://www.portal.hr/trgovine/zadar/) i dvije stranice Škrtice.
- Izričito zatvaranje ili nerazriješeno neslaganje isključuje lokaciju za taj datum čak i kad postoji stariji podatak. Urednik može provjeriti izvor u administraciji. Za novi ručni unos mora upisati točan interval i poveznicu ili bilješku o provjeri. Ručni unos ima prednost pred usklađenim imenicima. Službena potvrda ima prednost pred ručnim unosom.

## Što radi automatski

Vite lokalno i Vercel nakon objave poslužuju [GET /api/sunday](../api/sunday.mjs). Funkcija provjerava izvore na zahtjev. Za tjedne provjere bez posjetitelja [Vercel cron](../vercel.json) nakon produkcijske objave poziva isti API u 04 sata UTC srijedom, petkom, subotom i nedjeljom. Vrijeme ovisi o [preciznosti paketa](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing). Provjera osvježava odgovor u kratkotrajnoj predmemoriji. Ne zapisuje podatke u Lovable. U dnevniku provjeriti statuse 503 i poruke o djelomičnom obuhvatu. Lokalni zadatak u Codexu provjerava rezultate u 6.15 po Zagrebu istih dana kad je Mac dostupan. Urednik odlučuje o objavi promjene u repozitoriju. Dohvaćaju se samo unaprijed određene adrese bez preusmjeravanja i korisničkih podataka, do šest paralelno. Ograničenja su 1,5 MB po odgovoru, 4,2 s po stranici i ukupno 8,5 s za dohvat.

- Instanca funkcije i Vercel CDN čuvaju redoviti rezultat 30 minuta, a djelomični 5 minuta. Zaglavlje `X-Sunday-Coverage` ima vrijednost `regular` ili `partial`. Ako nema ni satnica ni potvrđenih isključenja, funkcija vraća HTTP 503 i zabranjuje predmemoriranje odgovora.
- [Klijent](../src/lib/sunday/load.ts) objedinjuje istovremene pozive za isti datum. Na pogrešku pokušava ponovno pri sljedećem učitavanju nakon minute. Ako API nije dostupan, može iskoristiti posljednji uspješan odgovor u istoj sesiji, [lokalnu kopiju](../src/data/sunday/schedule.json) i provjerene zapise iz Lovable Clouda.
- [Pravila spajanja](../src/lib/sunday/schedule.ts) zadržavaju stvarno vrijeme provjere. Službeni automatski podatak istječe nakon 14 dana, a podatak iz imenika nakon 4 dana. Imaju smisla samo za izvorni datum. Nova uspješna provjera izvora zamjenjuje stariji podatak i kad se datum više ne objavljuje. Stari automatski uvoz samo s radne-nedjelje.com ne ulazi u rezultate.

## Tjedna provjera i oporavak

U korijenu projekta pokrenuti s Nodeom 22 ili 24. Prva naredba pristupa javnim stranicama i samo izvještava. Druge dvije koriste izolirane testne podatke.

```sh
node scripts/sunday/check.mjs
node --test scripts/sunday/*.test.mjs
./node_modules/.bin/vitest run src/lib/sunday src/lib/radar/layers/sunday.test.ts src/components/CityShell.test.tsx
```

Pratiti datum, broj izvora, broj službenih i podudarnih satnica, neprepoznate adrese i razlike. Kod pada broja rezultata otvoriti izvornu objavu za konkretan datum. Promjenu formata ispraviti u čitaču i dodati test. Novu poslovnicu povezati sa starim ID-jem tek nakon provjere adrese. Ne pomicati datume iz prethodnog tjedna.

`node scripts/sunday/check.mjs --write` obnavlja samo lokalnu kopiju. Zapis se zaustavlja ako su aktualna manje od dva od tri opća imenika, dostupno je manje od 65 % izvora, nema satnica za iduću nedjelju, nestala je više od polovice prethodnih satnica za isti datum uz više od četiri ranija rezultata ili nije moguće ponovno provjeriti izvor već potvrđene službene satnice unutar četiri tjedna. Zamjena je atomska. Provjeriti promjene prije objave.

## Dodatna pohrana u Lovable Cloudu

Objava frontenda ne instalira poslove u bazi. Primjenjuju se samo kroz Lovable u potvrđenom projektu. Preview i produkcija dijele bazu.

1. Jednokratni izvoz `node scripts/sunday/lovable-sql.mjs` ispisuje SQL za službene retke iz lokalne provjere mlađe od 24 sata. Štiti postojeće zapise i njihove alternativne oznake. Ne stvara poslovnice.
2. Prije automatskog uvoza provjeriti vraća li [produkcijski API](https://www.zadariq.city/api/sunday) očekivani JSON. [SQL za raspored](../scripts/lovable/sunday.sql) koristi privatnu shemu, pg_cron i pg_net. Nastaje naredbom `node scripts/sunday/lovable-sql.mjs --cron` iz [predloška](../scripts/sunday/cron-template.sql.in) i [popisa dozvoljenih poslovnica](../scripts/sunday/allowlist.json).
3. Posao `ziq-sunday-request-v1` dohvaća fiksni URL srijedom, petkom, subotom i nedjeljom u 03:15, 11:15 i 17:15 prema vremenskoj zoni pg_crona. Posao `ziq-sunday-consume-v1` provjerava odgovor četvrtu i četrnaestu minutu nakon poziva. Uvozi samo službene satnice dopuštenih ID-jeva i točno određenih izvora. Za `ap_` se provjeravaju odobrenje, kategorija, ime i adresa. Ažuriraju se samo vlastiti zapisi istog izvora bez bilješki i sa starijim vremenom provjere. Ručni unosi i postojeći poslovi ostaju sačuvani. Skripta ne briše povučene satnice, pa je za njihov prikaz važna provjera API-ja.
4. Nakon primjene u Lovableu provjeriti ishode i usporediti broj upisa s dopuštenim podskupom. Stari poslovi mogu imati zasebne pogreške.

```sql
select * from private.ziq_sunday_runs_v1 order by requested_at desc limit 8;
```

## Što je provjereno 18. prosinca 2026.

Lokalna provjera u 02:28 po Zagrebu dohvatila je sva 22 izvora. Za 20. prosinca pronađena je 41 satnica, 29 službenih i 12 podudarnih. Zbog razlika je izostavljeno pet Tommyjevih poslovnica i Sport Vision u Supernovi. Za [Supernovu](https://www.supernova-zadar.hr/radno-vrijeme/) vrijedi službeno zatvaranje u 21 h iako dva imenika navode 22 h.

Za 27. prosinca potvrđeni su [Lidl Put Murvice 18](https://www.lidl.hr/s/hr-HR/trazilica-trgovina/zadar/put-murvice-18/) od 8 do 21 h, [SPAR u Galleriji](https://citygalleria.hr/trgovine/spar/) od 7 do 14 h i [Müller u Galleriji](https://citygalleria.hr/trgovine/muller/) od 8 do 14 h. Za 3. i 10. siječnja u tom trenutku nije bilo potvrđenih satnica. Broj rezultata može se promijeniti pri svakom dohvaćanju.
