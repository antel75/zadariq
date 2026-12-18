# Kino u Zadru

Urednički izbor za 18. do 27. prosinca 2026. provjeren je 18. prosinca ujutro. Svaka od pet poveznica vodila je na stranicu konkretnog filma u Zadru. Za te naslove potvrđeno je ukupno 19 odabranih termina do 23. prosinca. Za 24. do 27. prosinca u provjerenim zadarskim programima još nismo našli odgovarajuće termine. Datum početka distribucije nije potvrda projekcije u Zadru.

| Film i službeni izvor | Dan u prosincu | Početak | Lokacija |
| --- | --- | --- | --- |
| [Dozvola za nove Fockere](https://cinestarcinemas.hr/zadar-city-galleria/dozvola-za-nove-fockere/6559) | 18. – 23. | 18:00 | CineStar, City Galleria, dvorana 4 |
| [Osvetnici – Uspon Doktora Dooma](https://cinestarcinemas.hr/zadar-city-galleria/osvetnici-uspon-doktora-dooma/6517) | 18. – 23. | 20:15 | CineStar, City Galleria, dvorana 4 |
| [Angry Birds film 3](https://cinestarcinemas.hr/zadar-city-galleria/angry-birds-film-3/6578) | 19. – 23. | 16:00 | CineStar, City Galleria, dvorana 4, sinkronizirana pretpremijera |
| [Hajka](https://www.kino-zona.com/filmovi/hajka) | 22. | 20:00 | Kino Zona, Providurova palača, polivalentna dvorana |
| [Dina – treći dio](https://www.kino-zona.com/filmovi/dina-treci-dio) | 23. | 20:30 | Kino Zona, Providurova palača, polivalentna dvorana |

Prije odlaska provjeriti eventualne izmjene na stranici filma. Prikazani termin ne potvrđuje raspoloživost sjedala.

## Kako obnoviti izbor

1. Provjeriti [CineStar Zadar](https://cinestarcinemas.hr/zadar-city-galleria) i [Kino Zonu](https://www.kino-zona.com/). Na stranici pojedinog naslova potvrditi dan, mjesto, dvoranu, vrijeme, trajanje, oznaku dobi i jezik projekcije. Kod Kino Zone provjeriti palaču za svaku projekciju.
2. U [uredničkom izboru](../src/lib/watch/cinema.ts) raspisati samo potvrđene datume. Navesti stvarni dan provjere. Pomak prema UTC-u određuje se za svaki termin po zagrebačkom vremenu. Prikazuje se samo prvi budući odabrani termin svakog filma. Početkom projekcije nestaje stari termin. Automatskog prenošenja u drugi tjedan nema.
3. Pokrenuti `./node_modules/.bin/vitest run src/lib/watch/cinema.test.ts`. Provjeriti prikaz prije i nakon početka projekcije, zadnju projekciju u izboru i stanje bez rezultata.

## Javni raspored iz Lovable Clouda

Postojeći prikazi `/cinema` i `/kino-zona` čitaju tablice za filmove i projekcije. Provjera čitanjem za 18. – 27. prosinca vratila je 48 redaka u `cinema_screenings` i tri u `kino_zona_screenings`. CineStarov prikaz iz baze izostavio je dio termina vidljivih na stranici kina. Zato ovaj izbor otvara izravne službene poveznice. Postojeće funkcije uvoza brišu stare unose prije ponovnog spremanja pa ih ne pokretati za običnu provjeru.
