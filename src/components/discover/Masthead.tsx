import { isDiscovery } from '@/lib/discover/guide';
import { Link, useLocation } from 'react-router-dom';
import { Bookmark, ChevronDown, Menu, Plus, Search } from 'lucide-react';
import type { Panel } from './Panels';
import { ZadarIQLogo } from '@/components/ZadarIQLogo';
import { ContentRefresh } from './ContentRefresh';

export function Wordmark() {
  return (
    <Link className="iq-brand" to="/" aria-label="ZadarIQ početna">
      <ZadarIQLogo size="large" />
    </Link>
  );
}

export function Masthead({ open, count }: { open: (panel: Panel) => void; count: number }) {
  const { pathname } = useLocation();
  return (
    <header className="iq-top">
      <div className="iq-wrap iq-header">
        <Wordmark />
        <nav className="iq-nav" aria-label="Glavni izbornik">
          <Link
            aria-current={pathname === '/' || pathname.startsWith('/otkrice/') ? 'page' : undefined}
            to="/"
          >
            Otkrića
          </Link>
          <Link aria-current={pathname === '/cijene' ? 'page' : undefined} to="/cijene">
            Usporedi cijene
          </Link>
          <button aria-current={isDiscovery(pathname) ? undefined : 'page'} onClick={() => open('city')}>
            Grad i radar <ChevronDown size={16} />
          </button>
        </nav>
        <div className="iq-quick">
          <ContentRefresh />
          <button className="iq-round" aria-label="Pretraži" onClick={() => open('search')}>
            <Search />
          </button>
          <Link className="iq-round" aria-label={'Spremljeno (' + count + ')'} to="/spremljeno">
            <Bookmark fill={pathname === '/spremljeno' ? 'currentColor' : 'none'} />
            {count > 0 && <span className="iq-count">{count}</span>}
          </Link>
          <button className="iq-btn iq-yellow iq-tip" onClick={() => open('tip')}>
            <Plus size={19} />
            Dojavi otkriće
          </button>
          <button className="iq-round iq-menu" aria-label="Izbornik" onClick={() => open('menu')}>
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}
