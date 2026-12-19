import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';

// Only public reading pages. Keep sign-in, author uploads and editing flows intact.
const sections = new Set([
  '/', '/grad', '/danas', '/marenda', '/events', '/radar', '/prognoza', '/puls',
  '/izleti', '/gledaj', '/cinema', '/kino-zona', '/transport', '/parking', '/pozadine',
  '/spremljeno', '/cijene', '/emergency', '/ev-chargers',
]);

export function ContentRefresh() {
  const { pathname, search, hash } = useLocation();
  const path = pathname.replace(/\/$/, '') || '/';
  if (!sections.has(path) && !/^\/(otkrice|gledaj|pozadine)\//.test(path)) return null;
  return <RefreshButton key={pathname + search + hash} home={path === '/'} />;
}

function standalone() {
  return (navigator as Navigator & { standalone?: boolean }).standalone ||
    window.matchMedia('(display-mode: standalone)').matches;
}

function dialogOpen() {
  return !!document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]');
}

// Editorial picks and menus ship inside Vite chunks. Refetching API data alone
// would leave the installed app on the previous edition.
function entry(doc: Document) {
  return doc.querySelector('script[type="module"][src^="/assets/index-"]')?.getAttribute('src');
}

const reloadPage = () => window.location.reload();

export function RefreshButton({ home, reload = reloadPage }: {
  home: boolean;
  reload?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [pull, setPull] = useState(0);
  const request = useRef<AbortController | null>(null);

  const check = useCallback(async (manual: boolean) => {
    if (request.current || dialogOpen()) return;
    const url = window.location.href;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    try {
      if (!navigator.onLine) throw new Error('offline');
      const response = await fetch('/', {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal,
      });
      if (!response.ok) throw new Error('unavailable');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const latest = entry(page);
      if (!latest && !page.querySelector('script[src="/src/main.tsx"]')) throw new Error('invalid page');
      if (request.current !== controller || window.location.href !== url || document.hidden) return;
      const current = entry(document);
      const changed = !!latest && !!current && latest !== current;
      if (!manual && !changed) return;
      if (dialogOpen() || (!manual && (!home || window.scrollY > 0 || window.location.search || window.location.hash))) {
        if (changed) setUpdated(true);
        return;
      }
      reload();
    } catch {
      if (manual && request.current === controller) {
        toast.error('Osvježavanje nije uspjelo. Provjeri vezu i pokušaj ponovno.');
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }, [home, reload]);

  useEffect(() => {
    const cancel = () => {
      request.current?.abort();
      request.current = null;
    };
    if (!standalone()) return cancel;
    let lastCheck = 0;
    const resume = () => {
      if (document.hidden || dialogOpen() || Date.now() - lastCheck < 15_000) return;
      lastCheck = Date.now();
      void check(false);
    };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) resume(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', restored);
    return () => {
      cancel();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', restored);
    };
  }, [check]);

  useEffect(() => {
    if (!home || !standalone()) return;
    let start: Touch | undefined;
    let distance = 0;
    const reset = () => {
      start = undefined;
      distance = 0;
      setPull(0);
    };
    function begin(event: TouchEvent) {
      reset();
      if (event.touches.length !== 1 || window.scrollY > 0 || request.current || dialogOpen()) return;
      if (!(event.target instanceof Element) ||
        event.target.closest('input, textarea, select, [contenteditable], [role="slider"]')) return;
      start = event.touches[0];
    }
    function move(event: TouchEvent) {
      if (!start) return;
      if (event.touches.length !== 1 || window.scrollY > 0) return reset();
      const dx = Math.abs(event.touches[0].clientX - start.clientX);
      const dy = event.touches[0].clientY - start.clientY;
      if (dy < -5 || (dx > 10 && dx > dy * 0.6)) return reset();
      distance = Math.min(1, Math.max(0, (dy - 12) / 76));
      setPull(distance);
    }
    function end() {
      const ready = distance === 1;
      reset();
      if (ready) void check(true);
    }
    document.addEventListener('touchstart', begin, { passive: true });
    document.addEventListener('touchmove', move, { passive: true });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', reset);
    return () => {
      document.removeEventListener('touchstart', begin);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', reset);
    };
  }, [check, home]);

  const label = updated ? 'Dostupne su novosti. Osvježi sadržaj' : 'Osvježi sadržaj';
  return <>
    <button className="iq-round iq-refresh" type="button" aria-label={label} title={label}
      disabled={busy} aria-busy={busy} data-new={updated || undefined} onClick={() => void check(true)}>
      <RotateCw aria-hidden style={pull ? { transform: 'rotate(' + pull * 270 + 'deg)' } : undefined} />
    </button>
    {pull > 0 && <span className="iq-pull" aria-hidden>
      {pull === 1 ? 'Pusti za osvježavanje' : 'Povuci za osvježavanje'}
    </span>}
  </>;
}
