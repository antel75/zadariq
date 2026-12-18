import { useId, useState, type FormEvent } from 'react';
import { ChevronDown, Frame, Mail, MessageCircle, Store } from 'lucide-react';
import { normalizePrintContact, printMessage, type PrintChannel, type PrintProfile } from '@/lib/photos/print';
import './PrintOptions.css';

const channels:PrintChannel[]=['whatsapp','email','webshop'];
const fields={
  whatsapp:{label:'WhatsApp',name:'Broj za WhatsApp',type:'tel',example:'+385 91 …',hint:'Upiši broj s pozivnim brojem države, npr. +385 91 …',icon:MessageCircle},
  email:{label:'E-mail',name:'E-mail za upite',type:'email',example:'ime@primjer.hr',hint:'Upiši valjanu adresu e-pošte.',icon:Mail},
  webshop:{label:'Webshop',name:'Poveznica za ispis',type:'url',example:'https://…',hint:'Upiši punu HTTPS adresu stranice za narudžbu.',icon:Store},
};
type Settings = { profile: PrintProfile; disabled:boolean; save:(profile:PrintProfile)=>Promise<void> };

function ContactInput({channel,value,onChange,disabled,optional=false}:{
  channel:PrintChannel; value:string; onChange:(value:string)=>void; disabled:boolean; optional?:boolean;
}) {
  const id=useId();
  const field=fields[channel];
  const invalid=!!value.trim()&&!normalizePrintContact(channel,value);
  return <div>
    <label>{optional?'Profil · ':''}{field.name}
      <input type={field.type} value={value} onChange={event=>onChange(event.target.value)} disabled={disabled}
        required={!optional} maxLength={channel==='whatsapp'?32:channel==='email'?254:300}
        autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={invalid} aria-describedby={invalid?id:undefined} placeholder={field.example}/>
    </label>
    {invalid&&<p id={id} className="au-invalid">{field.hint}</p>}
  </div>;
}

export function ProfileContacts({profile,disabled,save}: Settings) {
  const [changes,setChanges]=useState<Partial<PrintProfile>>({});
  const [notice,setNotice]=useState('');
  const [error,setError]=useState(false);
  const draft={...profile,...changes};
  const valid=channels.every(key=>!draft[key].trim()||normalizePrintContact(key,draft[key]));
  const dirty=channels.some(key=>draft[key]!==profile[key]);
  async function submit(event:FormEvent){
    event.preventDefault();
    if(!valid||disabled||!dirty)return;
    const updated={...draft};
    for (const key of channels) updated[key]=normalizePrintContact(key,draft[key])??'';
    try {
      await save(updated);
      setChanges({});
      setNotice('Spremljeno. Ove kontakte možeš odabrati uz nove fotografije.');
      setError(false);
    } catch {setError(true);}
  }
  return <details className="au-contacts">
    <summary>Kontakti za ispis <ChevronDown size={16}/></summary>
    <form className="au-fields" onSubmit={submit} noValidate>
      <p>Upiši samo kontakte koje želiš koristiti za upite. Spremi ih jednom i ponudit ćemo ti ih uz svaku novu fotografiju. Možeš ih unijeti i pri slanju rada.</p>
      <div className="au-contacts-grid">{channels.map(key=><ContactInput key={key} channel={key} value={draft[key]} disabled={disabled} optional
        onChange={value=>{setChanges(prev=>({...prev,[key]:value}));setError(false);setNotice('');}}/>)}</div>
      <div className="au-row">
        <p>Za brisanje kontakta isprazni polje i spremi. Izmjena vrijedi za buduće prijave. Ako želiš ukloniti stari kontakt s objavljene fotografije, povuci rad.</p>
        <button type="submit" className="au-confirm" disabled={disabled||!dirty||!valid}>Spremi kontakte</button>
      </div>
      {notice&&<p role="status">{notice}</p>}
      {error&&<p className="au-invalid" role="alert">Kontakti nisu spremljeni. Provjeri unos i pokušaj ponovno.</p>}
    </form>
  </details>;
}

export type PrintChoice = {channel:PrintChannel; value?:string};
type Options = Settings & {choice:PrintChoice|null; change:(value:PrintChoice|null)=>void; title:string};
export function PrintOptions({profile,disabled,save,choice,change,title}:Options) {
  const [status,setStatus]=useState<'saved'|'failed'>();
  const channel=choice?.channel;
  const raw=choice ? choice.value??profile[channel] : '';
  const contact=channel&&normalizePrintContact(channel,raw);
  const stored=!!contact&&profile[channel]===contact;
  function choose(next:PrintChoice|null){
    setStatus(undefined);
    change(next);
  }
  async function remember(){
    if(!contact||disabled||stored) return;
    try {
      await save({...profile,[channel]:contact});
      setStatus('saved');
      change({channel});
    } catch {setStatus('failed');}
  }
  return <section className="au-offer">
    <label className="au-consent">
      <input type="checkbox" checked={!!choice} disabled={disabled}
        onChange={e=>choose(e.target.checked?{channel:channels.find(k=>profile[k])??'whatsapp'}:null)}/>
      <span>Nudim profesionalni ispis ove fotografije</span>
    </label>
    {!choice?<p>Ako nudiš ispis, posjetitelji će ti se moći javiti izravno. ZadarIQ ne uzima proviziju.</p>:<>
      <strong>Kako želiš primati upite?</strong>
      <div className="au-choices" role="group" aria-label="Kontakt za ovaj rad">
        {channels.map(key=>{
          const {icon:Icon,label}=fields[key];
          return <button type="button" key={key} disabled={disabled} aria-pressed={key===channel}
            onClick={()=>{if(key!==channel) choose({channel:key});}}><Icon size={17} aria-hidden/>{label}</button>;
        })}
      </div>
      <ContactInput key={channel} channel={channel} value={raw} disabled={disabled} onChange={value=>choose({channel,value})}/>
      {channel==='webshop'&&<p>Provjeri da poveznica vodi na narudžbu baš ove fotografije.</p>}
      {stored?<p role="status">{status==='saved'?'Kontakt je spremljen.':'Koristiš kontakt iz profila.'} Ovdje ga možeš promijeniti samo za ovaj rad.</p>:
        <button type="button" className="au-remember" disabled={!contact||disabled} onClick={remember}>
          {profile[channel]?'Zamijeni kontakt u profilu':'Spremi u profil za sljedeći put'}
        </button>}
      {status==='failed'&&<p role="alert" className="au-invalid">Nisam uspio spremiti kontakt u profil. I dalje ga možeš koristiti za ovaj rad.</p>}
      <p>Koristi svoj poslovni kontakt. Posjetiteljima će uz ovu fotografiju biti dostupan samo odabrani {channel==='whatsapp'?'broj za WhatsApp':channel==='email'?'e-mail':'link za narudžbu'}.</p>
      <div className="au-help-inline"><PrintHelp channel={channel} title={title}/></div>
    </>}
  </section>;
}

export function PrintHelp({channel,title}:{channel:PrintChannel;title:string}) {
  return <aside className="au-print-help">
      <h3><Frame size={18}/> Želim ovu fotografiju na zidu</h3>
      <p>{channel==='webshop'?'Kad posjetitelj klikne ovaj gumb, otvara se tvoja stranica za narudžbu ispisa.':
        'Kad posjetitelj klikne ovaj gumb, otvorit će se '+(channel==='email'?'e-mail':'WhatsApp')+' s naslovom i poveznicom na ovu fotografiju. Posjetitelj može urediti poruku i sam je šalje.'}</p>
      {channel!=='webshop'&&<details><summary>Primjer upita <ChevronDown size={15}/></summary>
        <blockquote>{printMessage(title||'Naslov fotografije','[poveznica na fotografiju]')}</blockquote>
      </details>}
      <p>Cijenu, dimenzije i dostavu dogovaraš izravno s kupcem. ZadarIQ ne uzima proviziju.</p>
    </aside>;
}
