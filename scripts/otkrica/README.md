# Usporedba za urednika

Za današnju usporedbu iz korijena projekta pokreni

```sh
python3 -B scripts/otkrica/cjenici.py --danas
```

Za određeni dan uz izvoz parova pokreni

```sh
python3 -B scripts/otkrica/cjenici.py --datum 2026-12-17 --izvoz /tmp/usporedba-20261217.json
```

Potreban je Python 3.9+ s podacima vremenskih zona, a za dohvat i `curl`. Skripta pronalazi datoteku za **Zadar, Ulica bleiburških žrtava 17, SUPER-3280** u [Konzumovoj arhivi](https://www.konzum.hr/cjenici). Za [Pevexov webshop – roba](https://www.pevex.hr/objava-cjenika) koristi obrazac javne adrese s datumom i oznakom vremena 1000 iz prosinca 2026. Ako cjenik još nije objavljen, promijeni se naziv ili je datum izvan arhive, obrada se zaustavlja bez zamjene drugim datumom. Uspješan ispis uključuje obje adrese.

Ručno se mogu zadati dvije javne arhivske poveznice za isti datum

```sh
python3 -B scripts/otkrica/cjenici.py \
  'https://www.pevex.hr/Documents/cjenici/store-3/73660371074_webshop_www-pevex-hr_store-3_ROBA_0001_20261217_1000.csv' \
  'https://d2depcln7eup0h.cloudfront.net/20261217-62226620908,HIPERMARKET,ULICA%20BLEIBUR%C5%A0KIH%20%C5%BDRTAVA%2017%2023000%20ZADAR,SUPER-3280,ROBA,125717,20261217_0525.CSV'
```

Za lokalni rad umjesto poveznica upiši putanje do preuzetih datoteka. Bez opcije `--izvoz` dobivaš samo sažetak. Datum i prodajno mjesto čitaju se iz naziva, pa sačuvaj izvorne nazive i adrese. Budući datum prema Zagrebu, različiti dani, neočekivano zaglavlje ili prazan presjek zaustavljaju obradu.

Skripta ispisuje po deset najvećih razlika u svakom smjeru među artiklima koji su barem 20 % i 2 € jeftiniji. Izvoz u novu datoteku sadrži sve podudarne parove u obliku `[EAN13, Pevex u centima, Konzum u centima, naziv Pevex, naziv Konzum]`. Izostavljaju se nevaljani ili ponovljeni barkodovi, neupotrebljive cijene i nedostupni artikli na Pevex webu. Za 17. prosinca rezultat je 975 parova. CM 16 zasebna je usporedba s Fero-Termom.

Prije preporuke provjeri oba naziva i pakiranja, fizičku zalihu u Zadru, uvjete popusta, trošak puta i druge prodavače. Konzumov CSV nema polje zalihe. Pri prijenosu u aplikaciju ažuriraj datum i izvore uz odgovarajući skup cijena. Skripta ne objavljuje podatke i ne mijenja bazu.

Testovi bez mreže

```sh
python3 -B -m unittest discover -s scripts/otkrica
```
