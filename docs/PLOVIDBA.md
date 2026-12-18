# Prekidi plovidbe na naslovnici

Provjereno 18. prosinca 2026. Poslužitelj [GET /api/sailings](../api/sailings.mjs) na zahtjev čita javne obavijesti dvaju prijevoznika. Ne mijenja red plovidbe, ne upisuje podatke u Lovable i ne šalje obavijesti putnicima.

- [Krilo](https://krilo.hr/hr/news) objavljuje otkazane polaske. Prepoznajemo izričito otkazivanje na relaciji Zadar – Pula i Pula – Zadar s datumom, vremenom i smjerom. Za svaki smjer traži se zasebna potvrda. Naslov nestaje najkasnije u trenutku planiranog polaska.
- [Jadrolinija](https://www.jadrolinija.hr/hr/obavijesti/stanje-u-prometu/) objavljuje dnevni pregled. Datum u popisu i članku mora odgovarati današnjem danu u Zagrebu. Uzimaju se samo izričiti prekidi u zadarskom okružju s brojem linije i spomenom Zadra ili Gaženice. Ako prijevoznik u istom odlomku navodi zamjenski polazak iz Gaženice sljedećeg dana, prikazujemo novi termin. Preskačemo nejasne formulacije, druge regije, prekide samo jednog dijela linije i neprepoznate izmjene.
- [HAK](https://www.hak.hr/info/stanje-na-cestama/) je dodatna urednička provjera pod rubrikom Pomorski promet. Ne ulazi u automatski prikaz. Vozni red, vjetar ili izostanak obavijesti ne dokazuju otkazivanje ni redovito prometovanje.

Poslužitelj prosljeđuje samo prepoznata polja i oznaku izvora. Za dohvat su dopuštene dvije fiksne stranice i strogo ograničena adresa članka Jadrolinije. Dohvat traje najviše 4,5 sekundi, bez praćenja preusmjeravanja, do 750 kB po odgovoru. Predmemorija instance i Vercel CDN imaju rok po dvije minute. Klijent odbacuje rezultat nakon deset minuta ili pri promjeni lokalnog datuma. Djelomičan rezultat sadrži samo uspješno učitane izvore. Ako oba izvora zakažu, odgovor je HTTP 503. Promjenu obrasca objave treba provjeriti na izvornim stranicama.

## Primjer provjere

Ujutro 18. prosinca [Krilo](https://krilo.hr/hr/news/captain-cancel-1797510090433) je otkazalo polazak iz Zadra prema Puli u 16 sati. [Polazak u suprotnom smjeru](https://krilo.hr/hr/news/captain-cancel-1797510067444) u 7 sati više nije bio budući polazak. [Jadrolinija](https://www.jadrolinija.hr/hr/novost/linije-u-prekidu-za-18122026) je za liniju 401 navela novi termin 19. prosinca u 9 sati iz Gaženice. Provjera lokalnog rukovatelja HTTP zahtjeva vratila je tri objave. Klijentski test pokriva uklanjanje proteklog polaska iz tog skupa.

```sh
node --test scripts/sailings/*.test.mjs
./node_modules/.bin/vitest run src/lib/headlines/sailings.test.ts
```
