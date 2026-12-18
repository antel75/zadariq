# Prognoza za Zadar

Provjera izvora 18. prosinca 2026. Stranica `/prognoza` koristi zajedničke podatke s prikazima `/grad` i `/danas`. `?dan=YYYY-MM-DD` otvara odabrani dan. Uz `&plan=coffee#riva` otvara se i prijedlog za kavu. Postoje i `walk` te `run`. Ako je datum istekao, stranica to izričito javlja.

## Podaci i dostupnost

- [Open-Meteo](https://open-meteo.com/en/docs) za točku 44,12° N i 15,23° E. Trenutačna procjena temelji se na meteorološkom modelu. Sat procjene i sat preuzimanja prikazuju se odvojeno. Zaokruživanje, dnevni sažeci, odabir ikona i izračun prijedloga lokalne su obrade. Navedeni su izvor i [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Uvjeti Open-Metea](https://open-meteo.com/en/terms) ograničavaju besplatni javni API na nekomercijalnu uporabu i propisuju kvote. Prije monetizacije, uključujući oglase, treba ugovoriti odgovarajući pristup ili prijeći na dopušten izvor. Plaćeni plan nije aktiviran. Ključevi za privatni pristup pripadaju poslužitelju.
- [DHMZ](https://www.meteo.hr/proizvodi.php?param=xml_korisnici&section=podaci) javno objavljuje [današnja](https://meteo.hr/upozorenja/cap_hr_today.xml) i [sutrašnja](https://meteo.hr/upozorenja/cap_hr_tomorrow.xml) upozorenja te [mjerenja temperature mora](https://vrijeme.hr/more_n.xml). Vite i Vercel povezuju tri stalne putanje `/dhmz/danas.xml`, `/dhmz/sutra.xml` i `/dhmz/more.xml`. Klijent koristi `credentials: omit`. U Vercelu pravilo za SPA izuzima `/api/` i `/dhmz/`. Nakon objave provjeriti da ove adrese vraćaju XML, a `/api/sunday` odgovor funkcije.
- [Županijska upozorenja](https://meteo.hr/naslovnica-upozorenja-zupanije.php?tab=upozorenja) koriste područje Zadarske županije, oznake HR023 ili HR033, početak i istek iz CAP-a. Obuhvaćaju danas i sutra. Za plovidbu treba provjeriti zasebnu pomorsku prognozu. Poruke se prikazuju u izvornom jeziku DHMZ-a, hrvatskom ili engleskom.
- Prikazuje se posljednje stvarno očitanje postaje Zadar s datumom i satom iz današnje ili jučerašnje datoteke. Bez mjerenja ostaje veza na [DHMZ](https://meteo.hr/podaci.php?param=more_n&section=podaci_vrijeme).

## Vrijeme i izračun

React Query dijeli zahtjeve između prikaza dok je stranica otvorena. Prognozu i upozorenja osvježava svakih deset minuta, more svakih trideset. Datum i sat računaju se u zoni Europe/Zagreb iz stvarnih trenutaka. Sedam prikazanih dana koristi i prvi granični sat osmog dana. Ljetno i zimsko računanje vremena mogu dati 23 ili 25 sati u danu. Temperatura i vjetar odgovaraju početku sata. Oborina, njezina vjerojatnost iznad 0,1 mm, UV i udari koriste sljedeću vremensku oznaku koja zaključuje interval. Dnevni postotak je najviša satna vjerojatnost. Izostaje za nepotpun niz.

Procjena starija od 35 minuta ili iz drugog lokalnog dana se odbacuje. Neispravne jedinice, nepotpun niz ili nedostupni podaci vode na službeni izvor. Ako preuzimanje upozorenja nije uspjelo, planer ne predlaže termin. Kod udaljenijih dana posebno naglašava doseg upozorenja. U slučaju nedostupnosti Open-Metea upozorenja i more i dalje se učitavaju zasebno.

Prijedlozi služe odabiru ugodnijeg termina na otvorenom. Za šetnju traže se dva puna sata, za kavu ili trčanje jedan. Uvjeti uključuju dnevno svjetlo, osjet temperature, brzinu i udare vjetra, UV ispod 6, izostanak oborine, vjerojatnost oborine ispod 30 % i izostanak preuzetog upozorenja u tom razdoblju. To je urednički izbor, bez jamstva sigurnosti ili stvarnih uvjeta.

## Provjera

Pokrenuti `./node_modules/.bin/vitest run src/lib/weather`. Pokriveni su promjena datuma i sata, nedostajuće vrijednosti, interval za oborinu, granice upozorenja, odabir sata i temperatura mora. Ručno provjeriti dijeljenje odabranog dana i termin s poveznice. Provjeriti da pri nedostupnom izvoru ostaje poveznica na DHMZ.

Stranica `/danas` prikazuje stvarni raspored dežurstva iz `duty_services` kada postoji. Ako je prazan, prikazuje [Ljekarnu Jadran](https://ljekarna-zadar.hr/cesta-pitanja/) prema [adresi i broju Ljekarne Zadar](https://ljekarna-zadar.hr/lokacije/), provjerenima 18. prosinca 2026. Redovito treba provjeriti i taj zamjenski podatak.
