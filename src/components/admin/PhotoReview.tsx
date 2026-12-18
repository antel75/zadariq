import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Check, RefreshCw, Star, X } from 'lucide-react';
import { featurePhoto, reviewList, moderatePhoto, type EditorHold, type ReviewEntry } from '@/lib/photos/client';

import { formats, sizes, monday } from '@/lib/photos/weekly';
import { addDays, zagrebDate } from '@/lib/radar/calendar';
import { isGuest } from '@/lib/photos/spotlight';
import { normalizePrintContact } from '@/lib/photos/print';
import { launchPhotos } from '@/lib/photos/collection';

const displayDate=new Intl.DateTimeFormat('hr-HR',{timeZone:'Europe/Zagreb',day:'numeric',month:'long',year:'numeric'});
type Action = Parameters<typeof moderatePhoto>[1] | 'feature' | 'unfeature';
const holdReasons: Record<EditorHold, string> = {
  privacy: 'Privatnost · Provjeri vide li se prepoznatljiva lica, registracije ili drugi osobni podaci.',
  credit: 'Potpis autora · Provjeri ime autora i čitljivost potpisa na svakom kadru.',
  quality: 'Kvaliteta fotografije · Povećaj svaki kadar i provjeri oštrinu i izrez.',
  rights: 'Prava na fotografiju · Provjeri ima li autor dopuštenje za objavu i dijeljenje pozadine.',
  links: 'Poveznice i kontakti · Provjeri kamo vode poveznice i koji se kontakt prikazuje uz fotografiju.',
  other: 'Dodatna provjera · Pregledaj fotografiju, naslov i popratne podatke prije odluke.',
};

function release(items: ReviewEntry[]) {
  for (const { mobile, desktop } of items) {
    for (const url of [mobile, desktop]) if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}

function reviewLink(value: string | null) {
  try {
    const link = new URL(value ?? '');
    if (link.protocol === 'https:' && !link.username && !link.password) return link.href;
  } catch { return; }
}

function ReviewCard({ item, locked, moderate, nextSlot }: {
  nextSlot: string;
  item: ReviewEntry;
  locked: boolean;
  moderate: (action: Action, title?: string) => void;
}) {
  const [confirm, setConfirm] = useState<Action>();
  const [checked, setChecked] = useState(false);
  const [ready, setReady] = useState({mobile:false, desktop:false});
  const [broken, setBroken] = useState(false);
  const [editorTitle, setEditorTitle] = useState('');
  const link = reviewLink(item.portfolio);
  const offer = item.printOffer;
  const printContact = offer && normalizePrintContact(offer.channel, offer.contact);
  const pending = item.status === 'pending';
  const holdReason = pending && item.editorHold && holdReasons[item.editorHold];
  const needsTitle = pending && item.title === '';
  const title = needsTitle ? editorTitle.trim() : item.title;
  const validTitle = /[^\s\p{Cf}]/u.test(title) && !/[\p{Cc}\u2028\u2029]/u.test(title);
  const caption = item.title || 'Fotografija bez naslova';
  const queued = !pending && Date.parse(item.publishedAt)>Date.now();
  const eligible = !pending && !queued && isGuest(item);
  const featured = eligible && item.featuredMonth===zagrebDate().slice(0,7);
  const selected = formats.filter(f=>f==='mobile'?item.hasMobile:item.hasDesktop);
  const canPublish = validTitle && selected.length>0 && selected.every(f=>ready[f]) && !broken && (!item.portfolio || link) && (!offer || printContact) && checked;

  return <article className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
    {typeof holdReason === 'string' && <div role="note" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-base">Potrebna tvoja odluka</strong>
          <span className="text-xs">Referenca <code>{item.id.slice(0,8)}</code></span>
        </div>
        <p className="font-semibold">{holdReason}</p>
        <p>Fotografija je na čekanju i neće se automatski objaviti.</p>
      </div>
    </div>}
    <div className="space-y-1 break-words">
      <span className="text-sm font-bold text-muted-foreground">{pending ? 'Čeka pregled'
        : (queued ? 'Zakazano za ' : 'U galeriji od ')+displayDate.format(new Date(item.publishedAt))}</span>
      <h3 className="text-xl font-bold">{needsTitle ? 'Naslov bira uredništvo' : item.title}</h3>
      <p className="font-bold">© {item.author}</p>
      {featured && <p className="font-bold">Fotograf mjeseca · Na naslovnici</p>}
      {item.story && <p className="whitespace-pre-line text-sm"><b>Priča iza fotografije</b><br/>{item.story}</p>}
      {offer && (printContact
        ? <p className="break-all text-sm"><b>Ispis · {{whatsapp:'WhatsApp', email:'E-mail', webshop:'Webshop'}[offer.channel]}</b><br/>
          {offer.channel==='webshop' ? <a href={printContact} className="underline" rel="noreferrer noopener" target="_blank">{printContact} <ArrowUpRight size={15} className="inline" /></a> : printContact}</p>
        : <p className="text-destructive">Provjeri kontakt za ispis.</p>)}
      {item.portfolio && (link
        ? <a className="inline-block break-all text-sm underline" href={link} rel="noreferrer noopener" target="_blank">
            {link} <ArrowUpRight size={15} className="inline" />
          </a>
        : <p className="text-destructive">Provjeri poveznicu na portfolio.</p>)}
    </div>
    {pending ? <div className={selected.length>1 ? 'grid gap-3 sm:grid-cols-[1fr_2fr]' : 'grid gap-3'}>
      {selected.map(format => {
        const {name,width,height}=sizes[format];
        const label = name+' · '+width+' × '+height;
        const url = item[format];
        return <figure key={format}>
          {url?.startsWith('blob:') ?
            <a href={url} rel="noopener noreferrer" target="_blank" aria-label={'Povećaj · ' + label + ' · ' + caption}>
              <img src={url} className="h-64 w-full rounded-xl bg-black object-contain" alt={caption + ' · ' + label}
                onLoad={({currentTarget:img}) => {
                  if (img.naturalWidth!==width || img.naturalHeight!==height) setBroken(true);
                  else setReady(state => ({ ...state, [format]: true }));
                }} onError={() => setBroken(true)} />
            </a> : <p className="text-destructive">Slika nije dostupna.</p>}
          <figcaption className="mt-1 text-sm font-bold">{label}{ready[format] && ' · klikni za povećanje'}</figcaption>
        </figure>;
      })}
    </div> : <p>{selected.map(f=>sizes[f].name).join(' · ')}</p>}
    {broken && <p role="alert">Pregled nije uspio. Provjeri dimenzije i osvježi popis prije objave.</p>}
    {needsTitle && <label className="block space-y-1">
      <span className="font-bold">Naslov za objavu</span>
      <input type="text" className="block w-full rounded-lg border bg-background px-3 py-2"
        required maxLength={70} value={editorTitle} disabled={locked || !!confirm}
        aria-invalid={!!editorTitle && !validTitle}
        onChange={event => { setEditorTitle(event.target.value); setChecked(false); }} />
      <span className="block text-sm text-muted-foreground">Prije odobrenja upiši naslov do 70 znakova.</span>
    </label>}
    {pending && <label className="flex items-start gap-2">
      <input type="checkbox" className="mt-1" checked={checked} disabled={locked || !!confirm || !validTitle} onChange={e => setChecked(e.target.checked)} />
      <span>Potpis je čitljiv na svakom kadru. Provjerio/la sam naslov, priču, privatnost i sve poveznice. Ako autor nudi ispis, provjerio/la sam odabrani kontakt ili stranicu za narudžbu ove fotografije.</span>
    </label>}
    {confirm ? <div className="space-y-3 rounded-xl border p-4">
      <p>{confirm === 'feature' ? 'Istaknuti autora ' + item.author + ' s fotografijom „' + caption + '” na naslovnici i u Autorskom kutku do kraja mjeseca? Time ćeš zamijeniti prethodni izbor.'
        : confirm === 'unfeature' ? 'Ukloniti isticanje za ovaj mjesec? Fotografija ostaje u galeriji.'
        : confirm === 'published'
        ? 'Odobriti „'+title+'” za prvi slobodan tjedan? Prema trenutnom rasporedu rad izlazi '+nextSlot+' i ostaje u galeriji.'
        : pending ? 'Odbiti ovu fotografiju i ukloniti je iz reda za pregled?'
          : queued ? 'Ukloniti pozadinu iz rasporeda prije objave?' : 'Povući pozadinu iz javne galerije? Ranije preuzete kopije ostaju kod korisnika.'}</p>
      <div className="flex flex-wrap gap-3">
        <button className="rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground" disabled={locked || (confirm === 'published' && !canPublish)}
          onClick={() => { moderate(confirm, confirm==='published' && needsTitle ? title : undefined); setConfirm(undefined); }}>
          {confirm === 'feature' ? 'Potvrdi izbor' : confirm === 'unfeature' ? 'Potvrdi uklanjanje isticanja'
            : confirm === 'published' ? 'Potvrdi objavu' : pending ? 'Potvrdi odbijanje' : 'Potvrdi povlačenje'}
        </button>
        <button className="rounded-full border px-4 py-2 font-bold" disabled={locked} onClick={() => setConfirm(undefined)}>Odustani</button>
      </div>
    </div> : <div className="flex flex-wrap gap-3">
      {pending && <button className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"
        disabled={locked || !canPublish} onClick={() => setConfirm('published')}><Check size={18} />Odobri za poklon tjedna</button>}
      {eligible && <button className="flex items-center gap-2 rounded-full border px-4 py-2 font-bold"
        disabled={locked} onClick={() => setConfirm(featured ? 'unfeature' : 'feature')}>
        <Star size={18} />{featured ? 'Ukloni izbor mjeseca' : 'Izdvoji kao fotografa mjeseca'}
      </button>}
      <button className="flex items-center gap-2 rounded-full border px-4 py-2 font-bold text-destructive"
        disabled={locked} onClick={() => setConfirm('withdrawn')}><X size={18} />{pending ? 'Odbij' : queued ? 'Povuci iz rasporeda' : 'Povuci iz galerije'}</button>
    </div>}
  </article>;
}

export function PhotoReview() {
  const [items, setItems] = useState<ReviewEntry[]>([]);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    let owned: ReviewEntry[] = [];
    setItems([]);
    setLoading(true);
    setProblem('');
    reviewList().then(result => {
      if (!active) { release(result); return; }
      owned = result;
      setItems([...result].sort((a,b) => Number(a.status === 'published') - Number(b.status === 'published')));
    }).catch(() => {
      if (active) setProblem('Pregled nije dostupan. Provjeri uredničku prijavu i pokušaj ponovno.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; release(owned); };
  }, [version]);

  async function moderate(item: ReviewEntry, action: Action, title?: string) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setNotice('');
    setProblem('');
    try {
      if (action === 'feature' || action === 'unfeature') {
        await featurePhoto(item.id, action === 'feature');
        setNotice(action === 'feature' ? 'Spremljen je izbor fotografa mjeseca.' : 'Isticanje je uklonjeno.');
      } else {
        await moderatePhoto(item.id, action, title);
        setNotice(action === 'published' ? 'Odobreno. Datum je uz naziv pozadine.' : item.status === 'pending' ? 'Fotografija je odbijena.' : 'Fotografija je povučena.');
      }
      setVersion(n => n + 1);
    } catch {
      setProblem('Promjena nije potvrđena. Osvježi popis prije novog pokušaja.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const week=monday(new Date());
  const taken=new Set([...launchPhotos,...items].filter(item=>item.publishedAt).map(item=>monday(new Date(item.publishedAt))));
  let slot=week;
  while (taken.has(slot)) slot=addDays(slot,7);
  const nextSlot=slot===week?'odmah':displayDate.format(new Date(slot+'T12:00Z'));
  return <section className="space-y-4" lang="hr">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Zadar na ekranu</h2>
      <button className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold"
        disabled={busy || loading} onClick={() => { setNotice(''); setVersion(n => n + 1); }}><RefreshCw size={16} />Osvježi popis</button>
    </div>
    {!loading && !problem && <p>Sljedeći odobreni rad izlazi {nextSlot}. Novi tjedan počinje u ponedjeljak u ponoć po zadarskom vremenu.</p>}
    {problem && <p role="alert" className="text-destructive">{problem}</p>}
    <p role="status">{busy ? 'Spremam odluku…' : loading ? 'Otvaram fotografije…' : notice || (!items.length && !problem ? 'Nema fotografija za prikaz.' : '')}</p>
    {items.map(item => <ReviewCard key={version + ':' + item.id} item={item} nextSlot={nextSlot} locked={busy || loading} moderate={(action, title) => moderate(item, action, title)} />)}
  </section>;
}
