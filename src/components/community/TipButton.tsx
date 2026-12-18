import { useState } from 'react';
import { CheckCircle2, LoaderCircle, Mail, MessageSquarePlus, Send } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { submitTip, type Topic } from './tips';
import './community.css';

type Props = { topic: Topic; label: string; subject?: string; context?: string; compact?: boolean };
const fields = {
  izlet: ['Predloži izlet', 'Kamo da odemo?', 'Kako bi proveo dan tamo? Dodaj savjet o putu ili trošku.'],
  marenda: ['Dojavi marendu', 'Koji lokal i gdje?', 'Što se nudi, po kojoj cijeni i kojeg dana?'],
  radar: ['Ispravi radar', 'Koja poslovnica i adresa?', 'Što si primijetio? Dodaj datum i radno vrijeme ako ga znaš.'],
  mjesto: ['Dojavi s mjesta', 'Naziv i adresa mjesta', 'Je li otvoreno? Je li adresa točna? Napiši što si vidio.'],
  dogadaj: ['Predloži događaj', 'Događaj i mjesto', 'Koji dan, u koliko sati i koliko košta?'],
  otkrice: ['Podijeli otkriće', 'Što i gdje?', 'Zašto vrijedi javiti ekipi?'],
};

export function TipButton({ topic, label, subject = '', context = '', compact = false }: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <button className={'zi-tip' + (compact ? ' zi-tip-small' : '')} type="button" onClick={() => setOpen(true)}>
      <MessageSquarePlus size={17} aria-hidden />{label}
    </button>
    {open && <Dialog open onOpenChange={setOpen}><DialogContent className="zi-tip-modal">
      <DialogTitle>{fields[topic][0]}</DialogTitle>
      <DialogDescription>Uredništvo provjerava dojave. Izostavi osobne podatke, komentare i poveznice na privatne profile.</DialogDescription>
      <TipForm topic={topic} subject={subject} context={context} />
    </DialogContent></Dialog>}
  </>;
}

export function TipForm({ topic, subject = '', context = '' }: Omit<Props, 'label'>) {
  const [name, setName] = useState(subject.slice(0, 140));
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [ticket, setTicket] = useState<string>();
  const [state, setState] = useState<'write'|'pending'|'sent'|'error'|'limit'>('write');
  const message = [context, body.trim()].filter(Boolean).join('\n');
  const mail = 'mailto:kontakt@zadariq.city?subject=' + encodeURIComponent(fields[topic][0] + ' · ' + name)
    + '&body=' + encodeURIComponent([message, link].join('\n'));
  const busy = state === 'pending';
  if (state === 'sent') return <div role="status" className="zi-tip-form">
    <CheckCircle2 size={32} /><strong>Hvala! Dojava je stigla uredništvu.</strong>
    <DialogClose className="zi-tip">Zatvori</DialogClose>
  </div>;
  return <form className="zi-tip-form" onSubmit={async e => {
    e.preventDefault();
    if (busy || name.trim().length < 2 || body.trim().length < 3) return;
    setState('pending');
    try {
      const id = ticket || crypto.randomUUID();
      setTicket(id);
      const accepted = await submitTip({ id, topic, name: name.trim(), message, url: link.trim() });
      setState(accepted ? 'sent' : 'limit');
    } catch { setState('error'); }
  }}>
    {context && <p>{context}</p>}
    <label>{fields[topic][1]}<input required maxLength={140} minLength={2} value={name} disabled={busy}
      onChange={e => { setTicket(undefined); setName(e.target.value); }} /></label>
    <label>{fields[topic][2]}<textarea rows={3} minLength={3} maxLength={Math.max(3, 895 - context.length)} required
      value={body} disabled={busy} onChange={e => { setTicket(undefined); setBody(e.target.value); }} /></label>
    <label>{topic === 'marenda' ? 'Službena objava lokala (neobavezno)' : 'Poveznica na izvor (neobavezno)'}<input type="url" pattern="https://.+" maxLength={500}
      placeholder="https://" value={link} disabled={busy} onChange={e => { setTicket(undefined); setLink(e.target.value); }} /></label>
    {state === 'error' && <p role="alert">Nemamo potvrdu primitka. Pokušaj ponovno ili pošalji e-poštom.</p>}
    {state === 'limit' && <p role="alert">Ista je dojava već stigla ili je trenutno previše prijava. Pokušaj kasnije.</p>}
    <button className="zi-tip" type="submit" disabled={busy || name.trim().length < 2 || body.trim().length < 3}>
      {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}{busy ? 'Šaljem…' : 'Pošalji uredništvu'}
    </button>
    {(state === 'error' || state === 'limit') && <a className="zi-tip" href={mail}><Mail size={18} />Otvori e-poštu</a>}
  </form>;
}
