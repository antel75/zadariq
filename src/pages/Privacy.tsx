import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';

export default function Privacy() {
  return (
    <div className="city-page reading">
      <CityHeading title="Politika privatnosti" back="/" section="ZadarIQ" />
      <main className="city-content reading-copy text-muted-foreground">
        <div>
          <p className="text-[10px] text-muted-foreground mb-4">Ažurirano 18. prosinca 2026.</p>
          <p className="text-foreground leading-relaxed">
            ZadarIQ ozbiljno shvaća zaštitu vaših osobnih podataka. Ova politika opisuje koje podatke prikupljamo, 
            kako ih koristimo i koja su vaša prava.
          </p>
        </div>

        <section>
          <h2 className="font-bold">Dojave i dijeljenje</h2>
          <p>Uredništvu se na provjeru šalju odabrana tema, naziv, sadržaj dojave i poveznica ako je uneseš. Sustav sprema i vrijeme zaprimanja te slučajnu oznaku za prepoznavanje ponovljenog slanja. Izostavi svoje i tuđe osobne podatke. Puls grada sprema odabranu zonu, procjenu gužve, vrijeme i slučajnu oznaku. Za glasanje u Pulsu ne treba GPS.</p>
          <p>Radar na tvoj zahtjev koristi tvoju lokaciju u pregledniku za poredak po blizini. Karta dohvaća podlogu od OpenStreetMapa. Otvaranjem navigacije ili dijeljenjem prelaziš na odabranu vanjsku uslugu. Poveznice za dijeljenje ne sadrže tvoje GPS koordinate.</p>
        </section>
        <section>
          <h2 className="font-bold">Autorski kutak</h2>
          <p>Za provjeru i odobravanje radova koristimo OpenAI Codex. Pregledava poslane kadrove, potpis, naslov, priču, odabrane javne poveznice i podatke za ispis ako si ih uključio. Ako nedostaje naslov, može ga predložiti i dodati. U dvojbenim slučajevima rad ostaje privatan dok ga ne pregleda urednik. Za ljudski pregled javi se na kontakt@zadariq.city.</p>
          <p>Za pristup fotografa koristimo korisničko ime, zaštićenu lozinku i sesijski kolačić koji vrijedi najviše sedam dana. Izvornik i zasebni logo ostaju na uređaju. Prilikom slanja primamo odabrane potpisane JPG kopije, naslov ako ga upišeš, priču i odabrane poveznice. Uz svaku prijavu bilježimo vrijeme i verziju dopuštenja.</p>
          <p>Autor u ateljeu vidi broj potvrđenih preuzimanja po fotografiji i formatu. Za zbrajanje koristimo kratkotrajnu jednokratnu potvrdu. U tim brojilima ne pohranjujemo IP adresu, ime ni identifikator posjetitelja.</p>
          <p>Kontakte za ispis možeš spremiti u svoj privatni profil, mijenjati ih ili izbrisati. Samo ako za pojedini rad uključiš ispis, uz njega će javno biti dostupan odabrani poslovni broj, e-mail ili poveznica na webshop. Promjene profila vrijede za buduće prijave. Za uklanjanje kontakta s već prijavljene fotografije povuci taj rad.</p>
          <p>Gumb za ispis otvara webshop ili priprema upit s naslovom i poveznicom na rad u WhatsAppu ili aplikaciji za e-poštu. Posjetitelj sam šalje poruku. ZadarIQ ne prima poruke ni podatke o narudžbama. Na odabranom vanjskom servisu primjenjuju se njegova pravila privatnosti.</p>
          <p>Do objave rad vide autor i uredništvo. Nakon objave ime autora, potpisani kadrovi, naslov, priča i odabrane javne poveznice dostupni su posjetiteljima. Preko opcije „Povuci” možeš ukloniti svoj rad iz prikaza. Kopije fotografija uklanjamo iz aktivne baze, a zapis o prijavi i dopuštenju ostaje. Povlačenje ne briše kopije s uređaja posjetitelja.</p>
        </section>
        {[
          { title: '1. Voditelj obrade', text: 'Voditelj obrade osobnih podataka je ZadarIQ (zadariq.city). Kontakt za pitanja privatnosti: admin@zadariq.city' },
          { title: '2. Koje podatke prikupljamo', text: 'Prikupljamo: email adresu (obvezno za registraciju), ime i prezime, broj telefona (opcionalno), IP adresu pri registraciji i prijavi, GPS koordinate objekta (samo uz vašu izričitu suglasnost), podatke o korištenju platforme (stranice koje posjećujete, akcije koje poduzimate).' },
          { title: '3. Svrha obrade', text: 'Podatke koristimo isključivo za: pružanje usluge ZadarIQ platforme, verifikaciju identiteta vlasnika objekata, slanje transakcijskih emailova (potvrda registracije, obavijesti o statusu), zaštitu od zlouporabe i prijevare, poboljšanje kvalitete usluge.' },
          { title: '4. Pravna osnova', text: 'Obrada se temelji na: izvršenju ugovora (pružanje usluge koju ste zatražili), legitimnom interesu (zaštita od prijevare, sigurnost platforme), privoli (GPS lokacija, marketinške komunikacije).' },
          { title: '5. Dijeljenje podataka', text: 'Vaše osobne podatke ne prodajemo niti dijelimo s trećim stranama u komercijalne svrhe. Podatke možemo dijeliti s: pružateljima tehničkih usluga (Supabase za bazu podataka, Resend za email), nadležnim tijelima isključivo na temelju zakonske obveze.' },
          { title: '6. Pohrana i sigurnost', text: 'Podaci se pohranjuju na serverima unutar EU (Supabase Frankfurt). Koristimo enkripciju u prijenosu (HTTPS/TLS) i pohrani. Lozinke se nikada ne pohranjuju u čitljivom obliku.' },
          { title: '7. Rok čuvanja', text: 'Podatke čuvamo dok god imate aktivan račun. Nakon brisanja računa, osobne podatke brišemo u roku od 30 dana, osim podataka koje smo zakonski obvezni čuvati dulje (npr. računovodstveni podaci — 11 godina).' },
          { title: '8. Vaša prava', text: 'Imate pravo na: pristup vašim podacima, ispravak netočnih podataka, brisanje podataka ("pravo na zaborav"), prenosivost podataka, prigovor na obradu, povlačenje privole u svakom trenutku. Za ostvarivanje prava obratite se na admin@zadariq.city.' },
          { title: '9. Kolačići', text: 'ZadarIQ koristi isključivo funkcionalne kolačiće nužne za rad platforme (autentifikacija, postavke). Ne koristimo kolačiće za praćenje ili oglašavanje.' },
          { title: '10. Pritužbe', text: 'Ako smatrate da se vaši podaci obrađuju nezakonito, imate pravo podnijeti pritužbu Agenciji za zaštitu osobnih podataka (AZOP), Martićeva 14, 10000 Zagreb, azop@azop.hr.' },
        ].map(({ title, text }) => (
          <div key={title}>
            <h3 className="font-semibold text-foreground mb-2">{title}</h3>
            <p className="leading-relaxed">{text}</p>
          </div>
        ))}
      </main>
      <Footer />
    </div>
  );
}
