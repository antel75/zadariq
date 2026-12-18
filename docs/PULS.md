# Puls grada

`/puls?zona=riva` otvara poziv za dojavu iz odabrane zone. Postoje još `poluotok`, `visnjik`, `borik` i `gazenica`. Isti prikaz na `/grad` omogućuje izravnu dojavu. Dijeli se pitanje za određeni dio grada. Poruka ne sadrži podatke o osobi ni procjenu koja bi mogla zastarjeti.

Uključene su samo dojave iz prošlih 60 minuta. Zadnje vrijeme prikazuje se u Europe/Zagreb. Dojava istječe i bez novog odgovora poslužitelja. React Query osvježava prikaz svake minute i nakon potvrđenog upisa. Ako upit nije uspio, postoji posebna poruka i mogućnost ponovnog pokušaja. Ako poslužitelj skrati rezultat, prikaz označava djelomične podatke.

Zaključak traži najmanje dvije suglasne dojave i nijednu suprotnu. Ista osoba može poslati više dojava. Broj je broj dojava. Preglednik pamti sat uspješnog slanja i omogućuje novu dojavu u istoj zoni nakon 30 minuta.

Postojeći stupac `fingerprint_hash` dobiva novi slučajni UUID za svaku dojavu. Prikaz ga nikad ne čita. Aplikacija ne dohvaća GPS, ne stvara otisak uređaja i ne sprema trajni identifikator za glasanje. Ograničenje slanja je lokalno i može se zaobići. Prema migraciji iz veljače 2026., tablica dopušta javno čitanje i upis. Istek u prikazu ne briše redak u bazi. Preko Lovablea valja ograničiti čitanje na javne agregate, uvesti poslužiteljsku provjeru učestalosti, dopuštenih zona i vremena te definirati rok brisanja.

Javno čitanje 18. prosinca 2026. vratilo je HTTP 200 bez dojava u zadnjem satu. Provjere uspješnog i neuspješnog slanja, ponovnog učitavanja i dijeljenja koriste simulirani backend. U produkciju nisu upisivani probni glasovi.

```sh
./node_modules/.bin/vitest run src/lib/pulse src/components/dashboard/CityPulse.test.tsx
```
