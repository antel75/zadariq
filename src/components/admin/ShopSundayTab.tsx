import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Pencil, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { businesses } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useApprovedPlaces } from '@/hooks/useApprovedPlaces';
import { upcomingSunday, validSunday, zagrebDate } from '@/lib/radar/calendar';
import { checkDraft, editorSundays, linkToSource, type Draft } from '@/lib/sunday/editor';
import { clearSundayCache, loadSchedule } from '@/lib/sunday/load';
import { sundayLocation } from '@/lib/sunday/schedule';
import type { Database } from '@/integrations/supabase/types';

type Stored = Database['public']['Tables']['shop_sunday_schedule']['Row'];
const canonical = (id: string) => sundayLocation(id)?.businessId || id;
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
const displayDay = (day: string) => new Date(day + 'T12:00Z').toLocaleDateString('hr-HR', {
  timeZone: 'Europe/Zagreb', day: 'numeric', month: 'short', year: 'numeric',
});

function Evidence({ label, link, fetched }: { label?: string; link?: string | null; fetched?: string | null }) {
  const url = linkToSource(link);
  const title = label === 'manual' ? 'Ručni unos' : label || 'ZadarIQ';
  return (
    <p className="text-xs text-muted-foreground break-words">
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="underline">{title} ↗</a> : title}
      {fetched && Number.isFinite(Date.parse(fetched)) && (
        <time dateTime={fetched}> · {new Date(fetched).toLocaleString('hr-HR', {
          timeZone: 'Europe/Zagreb', dateStyle: 'short', timeStyle: 'short',
        })}</time>
      )}
    </p>
  );
}

export function ShopSundayTab() {
  const [picked, setPicked] = useState(() => upcomingSunday());
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const client = useQueryClient();
  const approved = useApprovedPlaces();
  const dates = editorSundays(new Date());
  const day = validSunday(picked) && picked >= dates[0] ? picked : dates[0];
  const stored = useQuery({
    queryKey: ['admin-sunday', day],
    queryFn: async () => {
      const { data, error } = await supabase.from('shop_sunday_schedule')
        .select('*').eq('sunday_date', day).order('business_id');
      if (error) throw error;
      return data;
    },
    retry: 1,
  });
  const published = useQuery({
    queryKey: ['sunday-preview', day],
    queryFn: () => loadSchedule(day),
    staleTime: 60_000, retry: 1,
  });
  const shops = useMemo(() => {
    const labels = new Map<string, string>();
    for (const shop of [...businesses, ...(approved.data || [])]) {
      if (shop.category !== 'shops') continue;
      const place = sundayLocation(shop.id) || shop;
      labels.set(canonical(shop.id), place.name + ' · ' + place.address);
    }
    return [...labels].sort((a, b) => a[1].localeCompare(b[1], 'hr'));
  }, [approved.data]);
  function label(id: string) {
    const place = sundayLocation(id);
    return place ? place.name + ' · ' + place.address : shops.find(([key]) => key === id)?.[1] || id;
  }
  const matches = (id: string) => normalize(label(id)).includes(normalize(search.trim()));
  const available = shops.filter(([id]) => matches(id) || id === draft?.business_id);
  const official = (published.data || []).filter(row => row.evidence === 'official');
  const error = draft && checkDraft(draft, stored.data || [], new Date());
  const canWrite = Boolean(stored.data) && !saving && !stored.isFetching && !stored.isError;

  function select(date: string) {
    if (validSunday(date) && date >= dates[0]) {
      setPicked(date);
      setDeleting(null);
    }
  }

  function edit(row?: Stored) {
    setDeleting(null);
    setDraft({
      id: row?.id, updated_at: row?.updated_at, business_id: row?.business_id || '',
      sunday_date: day, open_time: row?.open_time?.slice(0, 5) || '',
      close_time: row?.close_time?.slice(0, 5) || '', notes: row?.notes || '', source_url: row?.source_url || '',
    });
  }

  async function refresh() {
    clearSundayCache();
    await Promise.all(['admin-sunday', 'sunday-preview', 'shop-sunday-schedule', 'shop-sunday-count']
      .map(key => client.invalidateQueries({ queryKey: [key] })));
  }

  async function write(remove?: Stored) {
    if (!canWrite || day < zagrebDate()) return;
    if (remove ? remove.id !== deleting || remove.sunday_date !== day
      : !draft || draft.sunday_date !== day || checkDraft(draft, stored.data || [], new Date())) return;
    setSaving(true);
    try {
      const table = () => supabase.from('shop_sunday_schedule');
      if (remove) {
        const { error } = await table().delete().eq('id', remove.id).eq('updated_at', remove.updated_at)
          .eq('source', 'manual').select('id').single();
        if (error) throw error;
      } else if (draft) {
        const record = {
          business_id: draft.business_id, sunday_date: draft.sunday_date,
          open_time: draft.open_time, close_time: draft.close_time,
          source: 'manual', source_url: linkToSource(draft.source_url.trim()),
          fetched_at: null, notes: draft.notes.trim() || null,
        };
        const { error } = draft.id && draft.updated_at
          ? await table().update(record).eq('id', draft.id).eq('updated_at', draft.updated_at)
            .eq('source', 'manual').select('id').single()
          : await table().insert(record).select('id').single();
        if (error) throw error;
      }
      setDraft(null);
      setDeleting(null);
      toast({ title: remove ? 'Ručni unos je obrisan' : 'Ručni unos je spremljen' });
      await refresh();
    } catch {
      toast({ title: 'Promjena nije potvrđena', description: 'Osvježi prikaz i provjeri je li netko već izmijenio raspored.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 text-sm">
      <div className="rounded-2xl bg-card border p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays size={20} />Radne nedjelje</h2>
        <div className="flex flex-wrap gap-2">
          {dates.map(date => (
            <Button key={date} size="sm" variant={date === day ? 'default' : 'outline'} aria-pressed={date === day}
              disabled={Boolean(draft) || saving} onClick={() => select(date)}>{displayDay(date)}</Button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0">
            <Label htmlFor="sunday-day">Odabrana nedjelja</Label>
            <Input id="sunday-day" type="date" min={dates[0]} step={7} value={day} disabled={Boolean(draft) || saving}
              onChange={e => select(e.target.value)} />
          </div>
          <Button size="sm" variant="outline" onClick={refresh} disabled={saving || stored.isFetching || published.isFetching}>
            <RefreshCw size={15} /> Osvježi
          </Button>
          <Link to={'/radar?layer=sunday&preview=' + day} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 py-2 font-semibold underline">
            Pregled radara <ArrowUpRight size={16} />
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          Službeni raspored ima prednost. Kad ga nema, vrijedi ručno uneseno vrijeme ili podudarne satnice iz više izvora.
          Proturječne satnice bez službene potvrde izostavljamo. Datumi i vremena odnose se na Zadar.
        </p>
        <Label htmlFor="sunday-search" className="sr-only">Traži po nazivu ili adresi</Label>
        <Input id="sunday-search" type="search" placeholder="Naziv ili adresa poslovnice" value={search}
          onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-2">
        <h3 className="font-bold">Unosi u bazi · {displayDay(day)}</h3>
        {stored.isError ? <p role="alert">Baza je nedostupna. Uređivanje je privremeno isključeno.</p>
          : stored.isLoading ? <p>Učitavanje…</p>
          : !stored.data?.length && <p className="text-muted-foreground">Nema unosa u bazi za ovaj datum.</p>}
        {!draft && <Button size="sm" onClick={() => edit()} disabled={!canWrite}>
          <Plus size={16} /> Dodaj provjerenu satnicu
        </Button>}
        {draft && (
          <form className="rounded-2xl bg-card border p-4 space-y-3" onSubmit={e => { e.preventDefault(); void write(); }}>
            <h4 className="font-bold">{draft.id ? 'Uredi' : 'Dodaj'} · {displayDay(draft.sunday_date)}</h4>
            {draft.id ? <p>{label(draft.business_id)}</p> : (
              <div>
                <Label htmlFor="sunday-shop">Poslovnica</Label>
                <select id="sunday-shop" value={draft.business_id} className="w-full h-11 rounded-xl border bg-background px-2"
                  onChange={e => setDraft({ ...draft, business_id: e.target.value })} required>
                  <option value="">Odaberi poslovnicu</option>
                  {available.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                </select>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="sunday-from">Otvaranje</Label>
                <Input id="sunday-from" type="time" required value={draft.open_time} onChange={e => setDraft({ ...draft, open_time: e.target.value })} /></div>
              <div><Label htmlFor="sunday-until">Zatvaranje</Label>
                <Input id="sunday-until" type="time" required value={draft.close_time} onChange={e => setDraft({ ...draft, close_time: e.target.value })} /></div>
            </div>
            <div><Label htmlFor="sunday-url">Poveznica na izvor</Label>
              <Input id="sunday-url" type="url" maxLength={1024} value={draft.source_url} onChange={e => setDraft({ ...draft, source_url: e.target.value })} /></div>
            <div><Label htmlFor="sunday-note">Javna bilješka o provjeri, bez osobnih podataka</Label>
              <Input id="sunday-note" maxLength={250} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></div>
            {official.some(row => row.business_id === canonical(draft.business_id)) &&
              <p role="status">Za ovu trgovinu vrijedi službeni raspored. Ručni unos ga neće zamijeniti.</p>}
            {error && <p className="text-xs text-muted-foreground">{error}</p>}
            <div className="flex gap-2">
              <Button size="sm" type="submit" disabled={!canWrite || Boolean(error) || day !== draft.sunday_date}>
                <Save size={16} /> Spremi
              </Button>
              <Button size="sm" type="button" variant="outline" disabled={saving} onClick={() => setDraft(null)}>Odustani</Button>
            </div>
          </form>
        )}
        {stored.data?.filter(row => matches(row.business_id)).map(row => (
          <article key={row.id} className="bg-card rounded-xl border p-3 space-y-2">
            <strong>{label(row.business_id)}</strong>
            <p>{row.open_time && row.close_time ? row.open_time.slice(0, 5) + '–' + row.close_time.slice(0, 5) : 'Satnica je nepotpuna'}</p>
            <Evidence label={row.source} link={row.source_url} fetched={row.fetched_at} />
            {row.notes && <p className="text-xs break-words">{row.notes}</p>}
            {row.source === 'manual' && !draft && (
              <div className="flex flex-wrap gap-2">
                {deleting === row.id ? (
                  <>
                    <p className="w-full">Obrisati samo ovaj ručni unos za {displayDay(day)}?</p>
                    <Button disabled={!canWrite} size="sm" variant="destructive" onClick={() => write(row)}>Potvrdi brisanje</Button>
                    <Button disabled={saving} size="sm" variant="outline" onClick={() => setDeleting(null)}>Odustani</Button>
                  </>
                ) : (
                  <>
                    <Button disabled={!canWrite} size="sm" variant="outline" onClick={() => edit(row)}><Pencil size={14} /> Uredi</Button>
                    <Button disabled={!canWrite} size="sm" variant="outline" onClick={() => setDeleting(row.id)}><Trash2 size={14} /> Obriši</Button>
                  </>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      <div className="rounded-2xl border bg-card p-4 space-y-3">
        <h3 className="font-bold">Na radaru · {displayDay(day)}</h3>
        {published.isError ? <p role="alert">Nije moguće prikazati raspored.</p>
          : published.isLoading ? <p>Učitavanje…</p> : published.data?.length
            ? <p>{published.data.length} na popisu · {official.length} iz službenih izvora</p>
            : <p>Još nema rasporeda. To ne znači da su sve poslovnice zatvorene.</p>}
        {published.data?.filter(row => matches(row.business_id)).map(row => (
          <article key={row.id} className="pt-2 border-t">
            <div className="flex flex-wrap justify-between gap-2">
              <span>{label(row.business_id)}</span>
              <strong>{row.open_time && row.close_time ? row.open_time + '–' + row.close_time : 'Nepotvrđeno'}</strong>
            </div>
            <Evidence label={row.source} link={row.source_url} fetched={row.fetched_at} />
          </article>
        ))}
      </div>
    </section>
  );
}
