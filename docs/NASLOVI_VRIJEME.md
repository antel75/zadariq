# Kako vrijeme dospije na naslovnicu

Odabir koristi iste satne podatke i županijska upozorenja kao [prognoza](PROGNOZA.md). Za naslovnicu se traži hrvatski tekst. Nema dodatnog poziva prema pružateljima prognoze.

## Upozorenja

Prednost imaju crvena i narančasta upozorenja [DHMZ-a za Zadarsku županiju](https://meteo.hr/naslovnica-upozorenja-zupanije.php?tab=upozorenja). Od žutih izdvajamo vjetar kad opis izričito spominje olujnu ili orkansku snagu. Podudarnim susjednim intervalima istog dana prikazujemo jedan kraj upozorenja. U slučaju prekida prikazuju se odvojeno. Upozorenje za županiju nije dokaz otkazivanja plovidbe.

Upozorenje nestaje po isteku razdoblja ili kad prođe 20 minuta od posljednjeg uspješnog dohvata njegove datoteke. Podaci za danas i sutra imaju zasebna vremena preuzimanja.

## Odstupanje temperature

Koristimo [mjesečne prosjeke DHMZ-a za Zadar od 1961. do 2025.](https://meteo.hr/klima.php?Grad=zadar&param=k1&section=klima_podaci), provjerene 18. prosinca 2026. Budući da stranica može s vremenom produljiti niz, pri osvježavanju podataka ujedno promijeniti razdoblje navedeno u tekstu i testove.

Iz prognoze [Open-Metea](https://open-meteo.com/) za Zadar računamo približnu srednju dnevnu temperaturu prema [izrazu DHMZ-a](https://meteo.hr/klima.php). Zbrojimo vrijednosti u 7 i 14 sati te dvostruku vrijednost u 21 sat po lokalnom vremenu. Zbroj podijelimo s četiri. Satne temperature u aplikaciji već su zaokružene na cijeli stupanj.

Za naslov tražimo dva uzastopna dana od danas do tri dana unaprijed. Obje procjene moraju odstupati od višegodišnje srednje temperature pripadnog mjeseca za barem 6 °C u istom smjeru. Današnji dan sudjeluje samo prije 7 sati. Nedostaje li koji od tri termina, preskačemo taj dan. Na prijelazu mjeseca ili godine uspoređujemo svaki dan s njegovim mjesecom. Prikazujemo zaokruženo prosječno odstupanje za oba dana. Model prestajemo koristiti pri promjeni lokalnog datuma ili nakon 35 minuta.

Prag od 6 °C je urednički izbor. Procjena iz modela ne znači da je DHMZ izdao upozorenje ili proglasio toplinski odnosno hladni val.

Provjera se pokreće naredbom `./node_modules/.bin/vitest run src/lib/headlines/weather.test.ts src/lib/weather`.
