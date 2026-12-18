import { Link } from 'react-router-dom';
import { TipButton } from './community/TipButton';
import { Activity } from 'lucide-react';

export function FieldReportButton() {
  return <section className="zi-field">
    <div><h2>Što vidiš u gradu<span>?</span></h2>
      <p>Javi ako je trgovina zatvorena ili se lokal preselio. Dovoljni su naziv i kratka napomena.</p>
    </div>
    <TipButton topic="mjesto" label="Javi promjenu" />
    <Link to="/puls"><Activity size={17} />Kakva je gužva?</Link>
  </section>;
}
