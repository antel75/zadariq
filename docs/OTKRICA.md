# ZadarIQ Otkrića

**Prvo izdanje za provjeru u Zadru, 18. prosinca 2026.**

Zadatak svake priče je dati čitatelju razlog da promijeni plan i dovoljno podataka da pozove ekipu. Za prvu provjeru koristimo plan puta u Furlaniju, kupnju za večeru i usporedbu gradnje po istom artiklu.

## Urednička pravila za cijeli ZadarIQ

Izbor počinje pitanjem što čitatelj može korisno napraviti s informacijom. Može li promijeniti put, isplanirati izlazak, pronaći servis, uštedjeti novac ili otkriti nešto što vrijedi doživjeti? Popularnost je povod za istraživanje. Za objavu su potrebni provjerena korist, izvor, mjesto, vrijeme i jasni uvjeti.

- Biraj širok raspon tema, od hrane, usluga i trgovine do sporta, izleta i događanja u Zadru ili dalje. Pojedina ponuda može zanimati samo dio ljudi. Svakom čitatelju treba biti jasno za koga vrijedi i kako je provjeriti.
- Izostavi politiku, stranačke i svjetonazorske kampanje, tračeve, osobne priče, prozivanje, privatne detalje i sadržaj kojemu je svrha izazvati podjele. Ne rangiraj sadržaj prema ljutnji, svađama ili broju komentara. Isto vrijedi za naslov, fotografiju, izvadak i tekst za dijeljenje.
- Kod poremećaja javne usluge prenesi samo provjerenu praktičnu posljedicu. Za zatvorenu ulicu čitatelju trebaju dionica, trajanje, obilazak i izvor. Odbaci tumačenja, pripisivanje krivnje i stranačke poruke. Ako su činjenice sporne, pričekaj potvrdu.
- Uspoređuj ponude po jednakim uvjetima. Ne proglašavaj popularnost, najbolju cijenu ili uštedu bez dokaza. Ispravi netočnost i povuci ono što više ne vrijedi. Za dnevne marende vrijedi [zaseban postupak](MARENDA.md).

## Jutarnji odabir

Za kratke naslove u rubrici Zadar danas primijeni [zasebnu provjeru izvora, privatnosti i isteka](JUTARNJI_IZBOR.md). Za trajne priče ostaju obvezni izvori izvan društvenih mreža.

Naslovnica izdvaja jedno otkriće i dva prijedloga za listanje. Ostatak se može pretražiti i filtrirati. Pratimo tri izvora ideja.

- **Ideje za provjeru.** Javna rasprava ili dobrovoljna dojava može biti povod za istraživanje. Novu priču pišemo svojim riječima na temelju neovisno provjerenih javnih izvora. Izostavljamo identitet autora, osobne anegdote, komentare, snimke zaslona te poveznice na objave, grupe i profile.
- **Razlike među cjenicima.** Urednički alat [uspoređuje javne cjenike](../scripts/otkrica/README.md) i izdvaja razlike od barem 20 % i 2 €. To je početni kriterij za pojedinačni artikl. Kod velike narudžbe računamo apsolutni iznos za cijelu količinu i trošak dostave. CM 16 pokazuje zašto treba provjeriti i manje postotke.
- **Gotov plan.** Povezujemo adrese u izlet ili proizvode u ideju za večeru. Jasno razlikujemo naš prijedlog od paketa trgovca. Za put dodajemo povratne troškove i broj obitelji, a za hranu količinu, datum i uvjete kupnje.

## Kako odlučiti o objavi

1. Zapiši samo javno provjerljive podatke o ponudi, mjestu i datumu. Izvorni razgovor, privatne poveznice i fotografije računa ne prenosi u repozitorij ni u bilješke za objavu.
2. Usporedi s primarnim izvorom. Pri usporedbi robe traži isti barkod, pakiranje i varijantu. Uračunaj porez, dostavu, kartice i potrebnu količinu. Kad su poznate samo dvije cijene, usporedba se odnosi samo na ta dva izvora.
3. Provjeri stanje prije preporuke zbog koje bi netko posebno putovao. Ako nema aktualne cijene, izostavi iznos i uputi na službeni kontakt. Ako nema potvrđene zalihe, izostavi obećanje dostupnosti.
4. Odaberi po tome bi li netko otišao, kupio ili podijelio priču. Nema obveznog broja objava. Aktivne promocije nakon isteka ukloni iz istaknutih i zadrži povijesni datum u starim poveznicama.
5. U ovoj se verziji priče uređuju u [stories.ts](../src/lib/discover/stories.ts). Stabilni slug čuva spremljene poveznice. Cijene, datum i dokaze u [prices.ts](../src/lib/discover/prices.ts) ažuriraj zajedno s uvezenim JSON-om. Priče s prethodnim izračunima ostaju datirani primjeri.

## Pregled prije objave

Sve datoteke namijenjene repozitoriju tretiraj kao javne. Pregledaj cijeli zapis prije slanja u repozitorij, uključujući dodatna polja, poveznice, nazive slika i popis stanica. Naslov, sažetak i slika mogu se prikazati u pretpregledima poveznica. U samoj aplikaciji javno je dostupan i sadržaj koji se ne prikazuje na kartici.

[Provjera](../scripts/otkrica/review.ts) pri izgradnji Viteom uspoređuje svaku statičku priču s [pregledanim otiskom](../scripts/otkrica/reviewed.json). Za priču `put-do-udina` ulazi i cijeli uređeni popis stanica. Promjene i novi unosi zaustavljaju izgradnju. Poznate društvene mreže, forumi i poveznice na komentare odbijaju se kao izvori za Otkrića. Provjera otkriva promjene zapisa. Ne prepoznaje sama sve osobne podatke, ne provjerava sadržaj slika ni vanjskih stranica i ne utvrđuje tko je obavio pregled.

Nakon uredničkog pregleda jedne priče pokreni ovu naredbu iz korijena projekta uz Node 24. Zamijeni `mossa` oznakom pregledane priče.

```sh
node --input-type=module -e 'import { stories } from "./src/lib/discover/stories.ts"; import { storyDigest } from "./scripts/otkrica/review.ts"; console.log(storyDigest(stories.find(s => s.slug === process.argv[1])))' mossa
```

U `reviewed.json` unesi dobiveni SHA-256 samo za pregledanu oznaku. Ako se promijeni zajednička stanica, zasebno pregledaj i pripadajuću rutu. Uz trajno povlačenje priče ukloni i njezin otisak. Pokreni `./node_modules/.bin/vitest run src/lib/discover/review.test.ts`.

## Što radi prva verzija

- /, /otkrice/:slug, /spremljeno i /cijene čitaju ugrađene podatke. Izbor stanica putuje u poveznici. Iznosi košarice ostaju u pregledniku. Oznake i ciljne cijene spremaju se lokalno.
- Dijeljenje koristi javnu adresu na www.zadariq.city i upozorava na neobjavljene stranice tijekom pregleda. Može se poslati i sama ruta. Položaj čitatelja i privatni parametri iz URL-a ostaju u pregledniku.
- Nakon pripreme čitatelj bira slanje uredništvu kroz privatni sandučić u Lovable Cloudu ili nacrt e-pošte. Objavljivanje ostaje zasebna odluka urednika.
- Prethodni gradski sadržaj je na /grad. Poveznice u gradskom izborniku koriste zagrebački dan. U nedjelju se nudi nedjeljni radar, a od srijede je dostupan i pregled sljedeće nedjelje.

## Provjera poslovnog modela

Prva dva tjedna pratiti samo ukupan broj dobrovoljno potvrđenih rezervacija i posjeta. Odvojeno brojiti nove posjete i promjene narudžbe postojećih gostiju. Izostaviti imena, pojedinačne odgovore i fotografije računa.

Prvi komercijalni pokus mogao bi biti jedna dogovorena večer u restoranu s fiksnim menijem. Partner unaprijed odredi cijenu, broj mjesta i uvjete otkazivanja. Partneru predložiti jednokratnu naknadu po realiziranoj rezervaciji, s potvrdom nakon dolaska. Plaćeni odnos označiti uz samu ponudu. Urednički izbor ostaje neovisan. Ne naplaćivati prije dogovora s partnerom.

Za ponovljive objave i mjerenje prvo s Lovableom usuglasiti odvojeno testno okruženje i potrebne ovlasti za red dojava, verifikaciju izvora, evidenciju izmjena, rokove, zakazani uvoz i dobrovoljna upozorenja. Razdvojiti otvaranje gumba dijeljenja od stvarnih dolazaka putem podijeljene poveznice. Dobrovoljna prijava posjeta ili potvrđena rezervacija pruža jači dokaz od klika. Nijedna integracija naplate, evidencija gostiju ili zakazana obavijest nije aktivirana.

## Dnevni pokus

[Jutarnji izbor](JUTARNJI_IZBOR.md) pokriva automatsko prikupljanje, istraživanje novih izvora i privatni odabir. Urednik i dalje donosi odluku o javnoj objavi.
