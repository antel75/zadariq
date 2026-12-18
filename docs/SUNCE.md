# Sunce nad Zadrom

[Odabir naslova](../src/lib/headlines/sun.ts) radi bez mrežnog zahtjeva za razdoblje od 2026. do 2031. Uvrštava astronomski početak godišnjeg doba i najranije te najkasnije zalaske do tri kalendarska dana unaprijed. Obični dani ostaju prazni. Najava se mijenja u ponoć po Zagrebu. Suncostaj i duljina dana čine jednu priču.

## Podaci i provjere

- Zvjezdarnica USNO objavljuje [trenutke ravnodnevica i suncostaja](https://aa.usno.navy.mil/data/Earth_Seasons). Za svaki red koristiti [godišnje podatke u UTC-u](https://aa.usno.navy.mil/api/seasons?year=2026) za ožujak, lipanj, rujan i prosinac. Promijeniti godinu u poveznici. Prikaz računa lokalni datum i sat prema zoni Europe/Zagreb. Tablice različitih izvora mogu se razlikovati za minutu.
- Za [lipanj u Zadru](https://www.timeanddate.com/sun/croatia/zadar?month=6&year=2027) i [prosinac u Zadru](https://www.timeanddate.com/sun/croatia/zadar?month=12&year=2026) korištene su astronomske tablice Time and Date za svaku godinu. Provjeriti i napomenu o ekstremima ispod tablice. Više redaka može imati istu zaokruženu minutu, a dva susjedna dana mogu imati gotovo identičan zalazak. Oba datuma iz napomene tada ulaze u jednu najavu.
- Za pregledane godine duljina dana uz suncostaje približno je 15 sati i 30 minuta u lipnju te 8 sati i 52 minute u prosincu. Zalazak u razdoblju najkasnijih zalazaka pada oko 20:46, a najranijih oko 16:20 po današnjem računanju vremena. To su astronomska vremena. Vidljivost Sunca uz stvarni obzor ovisi o vremenu i položaju promatrača.

Prije 2032. dopuniti retke nakon provjere istih izvora. Pri promjeni pravila ljetnog računanja vremena ponovno usporediti lokalne satnice zalazaka. Testirati naredbom `./node_modules/.bin/vitest run src/lib/headlines/sun.test.ts`.
