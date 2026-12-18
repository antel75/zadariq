import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Bell } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

function summarize(data: Json) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.alerts)) return null;
  const counts = { hold: 0, submitted: 0, offline: 0, monday: 0 };
  for (const alert of data.alerts) {
    if (!alert || typeof alert !== 'object' || Array.isArray(alert)) continue;
    const { kind } = alert;
    if (kind === 'hold' || kind === 'submitted' || kind === 'offline' || kind === 'monday') counts[kind]++;
  }
  return Object.values(counts).some(Boolean) ? counts : null;
}

export function PhotoAlerts() {
  const { key } = useLocation();
  const [counts, setCounts] = useState<ReturnType<typeof summarize>>(null);

  useEffect(() => {
    let revision = 0;
    async function refresh() {
      const request = ++revision;
      if (document.hidden) return;
      try {
        const { data, error } = await supabase.rpc('iq_photo_alerts');
        if (request === revision) setCounts(error ? null : summarize(data));
      } catch {
        if (request === revision) setCounts(null);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      revision++;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [key]);

  if (!counts) return null;
  const urgent = counts.hold > 0 || counts.offline > 0 || counts.monday > 0;
  return <aside aria-label="Obavijesti o fotografijama" className={'mb-4 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-sm ' +
    (urgent ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100' : 'bg-card')}>
    <Bell size={19} aria-hidden="true" className="shrink-0 self-start mt-0.5" />
    <div role="status" className="min-w-0 flex-1 basis-64 space-y-1">
      <strong>{counts.hold ? 'Fotografije · Potrebna tvoja odluka' : 'Fotografije'}</strong>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {counts.hold > 0 && <li><b>Na čekanju · {counts.hold}</b> · Bez automatske objave</li>}
        {counts.submitted > 0 && <li>Nove prijave · {counts.submitted}</li>}
        {counts.offline > 0 && <li>HP nije potvrdio pregled dulje od 16 sati.</li>}
        {counts.monday > 0 && <li>Za ponedjeljak još nema zakazane pozadine.</li>}
      </ul>
    </div>
    <Link replace to="/admin?tab=photos" className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground">
      Otvori i osvježi fotografije <ArrowRight size={16} aria-hidden="true" />
    </Link>
  </aside>;
}
