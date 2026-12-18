import { CityHeading } from '@/components/CityShell';
import { Footer } from '@/components/Footer';

export default function Terms() {
  return (
    <div className="city-page reading">
      <CityHeading title="Uvjeti korištenja" back="/" section="ZadarIQ" />
      <main className="city-content reading-copy text-muted-foreground">
        <div>
          <p className="text-[10px] text-muted-foreground mb-4">Ažurirano 18. prosinca 2026.</p>
          <p className="text-foreground leading-relaxed">
            ZadarIQ je besplatni informativni gradski imenik koji agregira javno dostupne podatke o poslovnim objektima, 
            događanjima i uslugama na području Zadra i okolice.
          </p>
        </div>

        {[
          { title: '1. Prihvaćanje uvjeta', text: 'Korištenjem ZadarIQ platforme potvrđujete da ste pročitali, razumjeli i prihvatili ove uvjete korištenja. Ako se ne slažete s uvjetima, molimo prestanite koristiti platformu.' },
          { title: '2. Opis usluge', text: 'ZadarIQ je informativni agregator koji pruža podatke iz javnih izvora i zajednice. Podaci mogu kasniti ili odstupati od stvarnog stanja. Za službene i pravno važeće informacije uvijek provjerite izvorni servis ili nadležno tijelo.' },
          { title: '3. Odgovornost korisnika', text: 'Korisnici su isključivo odgovorni za točnost podataka koje unose. Zabranjeno je lažno predstavljanje, unos netočnih podataka, zlouporaba tuđih profila ili bilo kakvo djelovanje suprotno zakonima Republike Hrvatske.' },
          { title: '4. Preuzimanje profila', text: 'Preuzimanjem profila poslovnog objekta pod materijalnom i krivičnom odgovornošću potvrđujete da ste zakoniti vlasnik ili ovlašteni predstavnik navedenog objekta. Lažno predstavljanje kazneno je djelo prema čl. 294. Kaznenog zakona Republike Hrvatske.' },
          { title: '5. Prava ZadarIQ-a', text: 'ZadarIQ zadržava pravo suspendirati ili trajno ukinuti pristup profilu ili platformi u slučaju kršenja ovih uvjeta, bez prethodne najave i bez odgovornosti za eventualnu štetu. ZadarIQ također zadržava pravo izmjene, uklanjanja ili dopune podataka u javnom interesu.' },
          { title: '6. Intelektualno vlasništvo', text: 'Sadržaj platforme ZadarIQ, uključujući dizajn, logotip, kod i strukturu podataka, zaštićen je autorskim pravima. Osim izrijekom dopuštene upotrebe pozadina, za kopiranje, distribuciju ili komercijalnu uporabu potrebno je odobrenje nositelja prava.' },
          { title: '6.1. Pozadine', text: 'Fotografije ostaju autorska djela njihovih autora. Potpisane pozadine možeš besplatno preuzeti samo za osobnu, nekomercijalnu upotrebu na vlastitom mobitelu ili računalu. Zadrži potpis. Za druge namjene, uključujući preradu, ponovnu objavu, oglašavanje i prodaju, traži dopuštenje autora. Podijeli poveznicu na izložbu ili rad.' },
          { title: '6.2. Dopuštenje autora', text: 'Slanjem pojedine fotografije njezin autor dobrovoljno i bez naknade daje ZadarIQ-u neisključivo dopuštenje da potpisane kadrove i njihove preglede prikaže na naslovnici, u galeriji, u izboru fotografa mjeseca i na izložbama. Uz rad se prikazuju potpis, naslov, priložena priča i odabrane poveznice. Ako naslov izostane, određuje ga uredništvo. Autor dopušta preuzimanje prema točki 6.1. Svoja autorska prava zadržava. Rad može povući iz ponude u Autorskom kutku. Povlačenje ne uklanja već preuzete kopije s uređaja korisnika.' },
          { title: '6.2.1. Ispis fotografije', text: 'Autor po želji nudi ispis pojedine fotografije. Za tu fotografiju dopušta objavu odabranog poslovnog broja za WhatsApp, e-maila ili poveznice na webshop. O cijeni, narudžbi i dostavi dogovaraš se izravno s autorom. ZadarIQ ne prima narudžbe ni uplate i ne uzima proviziju. Dopuštenje za pozadinu ne daje pravo na prodaju otisaka.' },
          { title: '6.3. Zlouporaba fotografija', text: 'Korisnik odgovara za vlastitu zlouporabu. ZadarIQ ne odgovara za neovlašteno postupanje korisnika osim kad je odgovornost propisana zakonom. Zlouporabu prijavi na kontakt@zadariq.city uz poveznicu na fotografiju.' },
          { title: '7. Pohrana podataka i GDPR', text: 'ZadarIQ prikuplja i obrađuje osobne podatke u skladu s Općom uredbom o zaštiti podataka (GDPR, EU 2016/679) i Zakonom o provedbi Opće uredbe o zaštiti podataka (NN 42/2018). Detalji su dostupni u Politici privatnosti.' },
          { title: '8. Ograničenje odgovornosti', text: 'ZadarIQ ne jamči točnost, potpunost ni ažurnost prikazanih informacija. Platforma se pruža "kakva jest" bez ikakvih jamstava. ZadarIQ nije odgovoran za štetu nastalu korištenjem ili nemogućnošću korištenja platforme.' },
          { title: '9. Mjerodavno pravo', text: 'Na ove uvjete primjenjuje se pravo Republike Hrvatske. Za sve sporove nadležan je stvarno nadležan sud u Zadru.' },
          { title: '10. Kontakt', text: 'Za pitanja vezana uz uvjete korištenja obratite se na: admin@zadariq.city' },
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
