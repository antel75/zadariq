import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const states = { novo: 'Nove dojave', pregledano: 'Pregledano', arhiva: 'Arhiva' };
type State = keyof typeof states;
const keys = Object.keys(states) as State[];

export function GuideInbox() {
  const [state, setState] = useState<State>('novo');
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['guide-inbox', state, page],
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('guide_tips')
        .select('id,topic,subject,message,source_url,state,created_at')
        .eq('state',state).order('created_at',{ascending:false}).range(page*25,page*25+25);
      if (error) throw error;
      return data;
    },
  });
  async function move(id: string, next: State) {
    setBusy(true);
    try {
      const { error } = await supabase.from('guide_tips').update({ state: next }).eq('id',id).eq('state',state).select('id').single();
      if (error) throw error;
      if (page && data?.length === 1) setPage(page-1);
      await client.invalidateQueries({queryKey:['guide-inbox']});
    } catch { toast.error('Promjena nije spremljena. Osvježi prikaz.'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">Dojave čitatelja</h2>
    <p>Provjeri činjenice kod lokala ili organizatora. Izostavi privatne priče, slike, potpise i komentare.
      Ako se osoba može prepoznati po okolnostima, odbaci prijedlog. Promjena statusa ne objavljuje dojavu.</p>
    <div className="city-pills">
      {keys.map(s => <button key={s} aria-pressed={s===state} disabled={busy} onClick={()=>{setState(s);setPage(0);}}>{states[s]}</button>)}
      <button onClick={()=>refetch()}>Osvježi</button>
    </div>
    {isLoading ? <p>Učitavanje…</p> : isError ? <p role="alert">Dojave se nisu učitale.</p> : !data?.length && <p>Ovdje zasad nema dojava.</p>}
    {data?.slice(0,25).map(item=><article key={item.id} className="space-y-3 rounded-xl bg-card border p-5 break-words">
      <small>{item.topic} · {new Date(item.created_at).toLocaleString('hr',{timeZone:'Europe/Zagreb'})}</small>
      <h3 className="text-lg font-bold">{item.subject}</h3>
      <p className="whitespace-pre-line">{item.message}</p>
      {item.source_url?.startsWith('https://') && <a className="underline break-all" href={item.source_url} target="_blank" rel="noopener noreferrer nofollow ugc">{item.source_url}</a>}
      <div className="city-pills">{keys.filter(s=>s!==state).map(s=>
        <button disabled={busy} key={s} onClick={()=>move(item.id,s)}>{states[s]}</button>)}</div>
    </article>)}
    <div className="city-pills">
      {page>0 && <button onClick={()=>setPage(page-1)}>Natrag</button>}
      {data && data.length>25 && <button onClick={()=>setPage(page+1)}>Dalje</button>}
    </div>
  </section>;
}
