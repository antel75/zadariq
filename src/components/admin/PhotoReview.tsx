import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, RefreshCw, X } from 'lucide-react';
import { reviewList, moderatePhoto, type ReviewEntry } from '@/lib/photos/client';

import { formats, sizes, monday } from '@/lib/photos/weekly';
import { addDays } from '@/lib/radar/calendar';
import { launchPhotos } from '@/lib/photos/collection';

const displayDate=new Intl.DateTimeFormat('hr-HR',{timeZone:'Europe/Zagreb',day:'numeric',month:'long',year:'numeric'});
type Action = Parameters<typeof moderatePhoto>[1];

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
  moderate: (action: Action) => void;
}) {
  const [confirm, setConfirm] = useState<Action>();
  const [checked, setChecked] = useState(false);
  const [ready, setReady] = useState({mobile:false, desktop:false});
  const [broken, setBroken] = useState(false);
  const link = reviewLink(item.portfolio);
  const pending = item.status === 'pending';
  const queued = !pending && Date.parse(item.publishedAt)>Date.now();
  const selected = formats.filter(f=>f==='mobile'?item.hasMobile:item.hasDesktop);
  const canPublish = selected.length>0 && selected.every(f=>ready[f]) && !broken && (!item.portfolio || link) && checked;

  return <article className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
    <div className="space-y-1 break-words">
      <span className="text-sm font-bold text-muted-foreground">{pending ? 'Čeka pregled'
        : (queued ? 'Zakazano za ' : 'U galeriji od ')+displayDate.format(new Date(item.publishedAt))}</span>
      <h3 className="text-xl font-bold">{item.title}</h3>
      <p className="font-bold">© {item.author}</p>
      {item.story && <p className="whitespace-pre-line text-sm">{item.story}</p>}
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
            <a href={url} rel="noopener noreferrer" target="_blank" aria-label={'Povećaj · ' + label + ' · ' + item.title}>
              <img src={url} className="h-64 w-full rounded-xl bg-black object-contain" alt={item.title + ' · ' + label}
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
    {pending && <label className="flex items-start gap-2">
      <input type="checkbox" className="mt-1" checked={checked} disabled={locked || !!confirm} onChange={e => setChecked(e.target.checked)} />
      <span>Provjerio/la sam potpis i logo na svakom kadru, opis, privatnost i poveznicu autora.</span>
    </label>}
    {confirm ? <div className="space-y-3 rounded-xl border p-4">
      <p>{confirm === 'published'
        ? 'Odobriti poklon za prvi slobodan tjedan? Prema trenutnom rasporedu rad izlazi '+nextSlot+' i ostaje u galeriji.'
        : pending ? 'Odbiti ovu fotografiju i ukloniti je iz reda za pregled?'
          : queued ? 'Ukloniti pozadinu iz rasporeda prije objave?' : 'Povući pozadinu iz javne galerije? Ranije preuzete kopije ostaju kod korisnika.'}</p>
      <div className="flex flex-wrap gap-3">
        <button className="rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground" disabled={locked || (confirm === 'published' && !canPublish)}
          onClick={() => { moderate(confirm); setConfirm(undefined); }}>
          {confirm === 'published' ? 'Potvrdi objavu' : pending ? 'Potvrdi odbijanje' : 'Potvrdi povlačenje'}
        </button>
        <button className="rounded-full border px-4 py-2 font-bold" disabled={locked} onClick={() => setConfirm(undefined)}>Odustani</button>
      </div>
    </div> : <div className="flex flex-wrap gap-3">
      {pending && <button className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"
        disabled={locked || !canPublish} onClick={() => setConfirm('published')}><Check size={18} />Odobri za poklon tjedna</button>}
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

  async function moderate(item: ReviewEntry, action: Action) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setNotice('');
    setProblem('');
    try {
      await moderatePhoto(item.id, action);
      setNotice(action === 'published' ? 'Odobreno. Datum je uz naziv pozadine.' : item.status === 'pending' ? 'Fotografija je odbijena.' : 'Fotografija je povučena.');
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
    {items.map(item => <ReviewCard key={version + ':' + item.id} item={item} nextSlot={nextSlot} locked={busy || loading} moderate={action => moderate(item, action)} />)}
  </section>;
}
