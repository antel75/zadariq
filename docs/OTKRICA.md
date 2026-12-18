# ZadarIQ Otkrića

**Prvo izdanje za provjeru u Zadru, 18. prosinca 2026.**

Zadatak svake priče je dati čitatelju razlog da promijeni plan i dovoljno podataka da pozove ekipu. Za prvu provjeru koristimo plan puta u Furlaniju, kupnju za večeru i usporedbu gradnje po istom artiklu.

## Jutarnji odabir

Naslovnica izdvaja jedno otkriće i dva prijedloga za listanje. Ostatak se može pretražiti i filtrirati. Pratimo tri izvora ideja.

- **Preporuke kupaca.** Tražimo kamo ljudi ciljano putuju, zbog čega se vraćaju i što preporučuju bližnjima. Uspoređujemo javne rasprave na hrvatskom, slovenskom i talijanskom. Kopije jedne objave računaju se kao jedan izvor. Oslanjamo se na javno dostupne stranice, dopuštene integracije i dobrovoljne dojave.
- **Razlike među cjenicima.** Urednički alat [uspoređuje javne cjenike](../scripts/otkrica/README.md) i izdvaja razlike od barem 20 % i 2 €. To je početni kriterij za pojedinačni artikl. Kod velike narudžbe računamo apsolutni iznos za cijelu količinu i trošak dostave. CM 16 pokazuje zašto treba provjeriti i manje postotke.
- **Gotov plan.** Povezujemo adrese u izlet ili proizvode u ideju za večeru. Jasno razlikujemo naš prijedlog od paketa trgovca. Za put dodajemo povratne troškove i broj obitelji, a za hranu količinu, datum i uvjete kupnje.

## Kako odlučiti o objavi

1. Zapiši originalni trag, mjesto, datum i razlog za provjeru. Kod vlastite dojave prodavača zabilježi tko ga zastupa.
2. Usporedi s primarnim izvorom. Pri usporedbi robe traži isti barkod, pakiranje i varijantu. Uračunaj porez, dostavu, kartice i potrebnu količinu. Kad su poznate samo dvije cijene, usporedba se odnosi samo na ta dva izvora.
3. Provjeri stanje prije preporuke zbog koje bi netko posebno putovao. Ako nema aktualne cijene, jasno označi iskustvo posjetitelja i daj kontakt. Ako nema potvrđene zalihe, izostavi obećanje dostupnosti.
4. Odaberi po tome bi li netko otišao, kupio ili podijelio priču. Nema obveznog broja objava. Aktivne promocije nakon isteka ukloni iz istaknutih i zadrži povijesni datum u starim poveznicama.
5. U ovoj se verziji priče uređuju u [stories.ts](../src/lib/discover/stories.ts). Stabilni slug čuva spremljene poveznice. Cijene, datum i dokaze u [prices.ts](../src/lib/discover/prices.ts) ažuriraj zajedno s uvezenim JSON-om. Priče s prethodnim izračunima ostaju datirani primjeri.

## Što radi prva verzija

- /, /otkrice/:slug, /spremljeno i /cijene čitaju ugrađene podatke. Izbor stanica putuje u poveznici. Iznosi košarice ostaju u pregledniku. Oznake i ciljne cijene spremaju se lokalno.
- Iz lokalnog pregleda WhatsApp dobiva kartu ili izvor. Nakon javne objave dobiva poveznicu na priču. Prije objave treba provjeriti izvorni HTML i prikaz kartice na stvarnom Vercel URL-u.
- Dojava otvara nacrt e-pošte na postojeću kontaktnu adresu. Korisnik sam šalje poruku. Potvrditi sandučić prije pozivanja publike. Nema automatske objave dojava ni slanja obavijesti.
- Prethodni gradski sadržaj je na /grad. Poveznice u gradskom izborniku koriste zagrebački dan. U nedjelju se nudi nedjeljni radar, a od srijede je dostupan i pregled sljedeće nedjelje.

## Provjera poslovnog modela

Prva dva tjedna pratiti ručno je li netko vratio fotografiju računa, rezervirao termin ili stvarno posjetio otkriveno mjesto. Pitati što bi napravio bez preporuke. Tako možemo razlikovati dodatne posjete od promjene narudžbe već postojećeg gosta, kao u primjeru iz Harboura.

Prvi komercijalni pokus mogao bi biti jedna dogovorena večer u restoranu s fiksnim menijem. Partner unaprijed odredi cijenu, broj mjesta i uvjete otkazivanja. Partneru predložiti jednokratnu naknadu po realiziranoj rezervaciji, s potvrdom nakon dolaska. Plaćeni odnos označiti uz samu ponudu. Urednički izbor ostaje neovisan. Ne naplaćivati prije dogovora s partnerom.

Za ponovljive objave i mjerenje prvo s Lovableom usuglasiti odvojeno testno okruženje i potrebne ovlasti za red dojava, verifikaciju izvora, evidenciju izmjena, rokove, zakazani uvoz i dobrovoljna upozorenja. Razdvojiti otvaranje gumba dijeljenja od stvarnih dolazaka putem podijeljene poveznice. Dobrovoljna prijava posjeta ili potvrđena rezervacija pruža jači dokaz od klika. Nijedna integracija naplate, evidencija gostiju ili zakazana obavijest nije aktivirana.

## Dnevni pokus

[Jutarnji izbor](JUTARNJI_IZBOR.md) pokriva automatsko prikupljanje, istraživanje novih izvora i privatni odabir. Urednik i dalje donosi odluku o javnoj objavi.
