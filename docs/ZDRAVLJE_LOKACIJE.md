# Adresne oznake zdravstvenih objekata

Pregled 18. prosinca 2026. obuhvatio je 147 javnih zapisa. U `src/data/health-points.json` nalazi se 96 dodatnih adresnih oznaka za 60 zgrada. Dvije druge lokacije imaju odvojeno potvrđene točke OpenStreetMapa. Za 49 preostalih zapisa ne postoji jednoznačan kućni broj, odgovarajući zapis DGU-a ili potvrda zdravstvene namjene. Takvi zapisi ostaju bez oznake.

Lokacija zgrade služi kao orijentir za pretraživanje na karti. Svih 14 bolničkih zapisa dijeli [adresu Opće bolnice Zadar](https://www.bolnica-zadar.hr/o-nama/kontakt/) u Ulici Bože Peričića 5. Ulaze, lokacije odjela, radno vrijeme, dostupnost liječnika i aktualnost pojedine ordinacije ovaj postupak ne potvrđuje. Za njih treba provjeriti obavijesti ustanove.

## Izvori i pravila

- Koordinate potječu iz [DGU INSPIRE Adrese](https://geoportal.dgu.hr/services/atom/ad/xml), izdanje od 13. prosinca 2026. Prihvaća se samo jedna točka za puni naziv i kućni broj. Slovni dodatak ostaje obvezan. Tako se 12 ne može zamijeniti s 12B.
- Za namjenu zgrada provjereni su [HZZO](https://hzzo.hr/zdravstvena-zastita/zdravstvena-zastita-pokrivena-obveznim-zdravstvenim-osiguranjem/ugovoreni), popisi [obiteljske](https://www.dzzdzup.hr/obiteljska-medicina) i [dentalne medicine](https://www.dzzdzup.hr/dentalna-medicina) Doma zdravlja, [Županija](https://www.zadarska-zupanija.hr/upravni-odjeli/upravni-odjel-za-zdravstvo/ordinacija-primarne-zdravstvene-za%C5%A1tite-po-djelatnostima-i-lokacijama), javne stranice ordinacija i imenici. Izvori za pojedine adrese popisani su u skripti. Podudaranje vrijedi samo za pregledanu vrstu ustanove.
- Varijante naziva ulica i naselja izričito su navedene uz konkretan broj. Primjeri su Hrvatskih branitelja 56 u Murvici na području Poličnika te Petra Zoranića 61 u Maslenici na području Jasenica. [Županijski popis](https://www.zadarska-zupanija.hr/upravni-odjeli/upravni-odjel-za-zdravstvo/ordinacija-primarne-zdravstvene-za%C5%A1tite-po-djelatnostima-i-lokacijama/op%C4%87a-obiteljska-medicina) potvrđuje oba naselja.
- Javni izlaz sadrži identifikator, izvornu adresu, koordinate, izvor DGU-a i vrstu `address-point`. Imena i kontakti ne izvoze se.

## Obnova

U lokalnom direktoriju pregleda potrebni su `health_places.json` i `dgu.checked.json`. Pokrenuti `python3 -B scripts/locations/health.py PUTANJA`. Skripta bez dodatnih opcija provjerava postojeće parove identifikatora, adrese i koordinata. Nove ili izmijenjene zapise moguće je pregledati opcijom `--reviewed`. Nakon provjere izvora i razlika dodati `--write` za ažuriranje datoteke. Ponoviti provjeru redovnim postupkom u `scripts/locations/check.py`. Izvorni lokalni popis ostaje izvan javne aplikacije.
