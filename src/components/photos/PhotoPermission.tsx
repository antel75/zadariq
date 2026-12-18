import { Link } from 'react-router-dom';
import { ArrowRight, Crop, Images, PenLine } from 'lucide-react';

export function PhotoPermission({ onStart }: { onStart: () => void }) {
  return <section className="au-first" aria-labelledby="gift-intro">
    <div className="au-steps">
      <span className="au-eyebrow">Prije slanja</span>
      <h2 id="gift-intro">Hvala ti na pogledu <em>na Zadar.</em></h2>
      <p>Tvoja fotografija nekome može biti prvi pogled na grad svakog jutra. Uz nju će stajati tvoje ime i poveznica koju odabereš.</p>
      <ol>
        <li><Images aria-hidden/><div><b>Odaberi fotografiju</b>Izbjegni prepoznatljiva lica i privatne detalje. Izvornik ostaje kod tebe.</div></li>
        <li><Crop aria-hidden/><div><b>Namjesti kadar i potpis</b>Odaberi mobitel, računalo ili oba uređaja. Pregledaj svaki izrez zasebno.</div></li>
        <li><PenLine aria-hidden/><div><b>Pošalji na pregled</b>Naslov možeš prepustiti uredništvu. AI urednik može odobriti rad, a dvojbe prepušta čovjeku. Nakon odobrenja vidjet ćeš datum objave u svojim fotografijama.</div></li>
      </ol>
    </div>
    <form className="au-rights au-fields" onSubmit={event=>{
      event.preventDefault();
      if (new FormData(event.currentTarget).has('permission')) onStart();
    }}>
      <h3>Tvoja fotografija, tvoja prava</h3>
      <p>Zadržavaš autorska prava. Dopuštenje se odnosi samo na sliku koju pošalješ. Možeš je povući iz galerije. Već preuzete kopije ostaju kod korisnika.</p>
      <label className="au-consent">
        <input type="checkbox" name="permission" required autoComplete="off" aria-describedby="au-responsibility"/>
        <span>Potvrđujem da imam prava na fotografiju, potpis i opis. Dobrovoljno, bez naknade i neisključivo dopuštam ZadarIQ-u da na naslovnici, u galeriji i na izložbama objavi odabrane potpisane kadrove s mojim imenom, pričom i poveznicama koje priložim. Ako uključim ispis, dopuštam objavu odabranog poslovnog kontakta uz tu fotografiju. Dopuštam besplatno preuzimanje samo za osobnu, nekomercijalnu upotrebu kao pozadinu mobitela ili računala.</span>
      </label>
      <p id="au-responsibility">Korisnik odgovara za vlastitu zlouporabu. ZadarIQ ne odgovara za neovlašteno postupanje korisnika osim kad je odgovornost propisana zakonom.</p>
      <div className="au-legal"><Link to="/terms" target="_blank" rel="noopener noreferrer">Uvjeti korištenja</Link>
        <Link to="/privacy" target="_blank" rel="noopener noreferrer">Privatnost</Link>
        <a href="mailto:kontakt@zadariq.city?subject=Prijava%20zlouporabe%20fotografije">Prijavi zlouporabu</a></div>
      <button className="iq-btn iq-yellow" type="submit">Nastavi do fotografije <ArrowRight size={17}/></button>
    </form>
  </section>;
}
