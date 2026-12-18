import { fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { GalleryEntry } from '@/lib/photos/client';
import { authorPath, defaultPortfolio, exhibitions } from '@/lib/photos/exhibitions';
import { weeklySelection } from '@/lib/photos/weekly';
import Izlozbe from './Izlozbe';

const mock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/photos/useWallpapers', () => ({ useWallpapers: mock }));

const first: GalleryEntry = {
  author: 'Test Autor', title: 'Rano jutro', story: '', desktop: '/large.jpg', mobile: null,
  id: 'primjer', publishedAt: '2026-12-17T15:00:00Z', portfolio: 'https://example.org/',
};
const second = { ...first, id: 'drugi', title: 'Predvečer', desktop: null, mobile: '/phone.jpg' };
const brala = { ...first, author: 'Filip Brala', id: 'u-pripremi', publishedAt: '2026-12-27T23:00:00Z' };
const now = new Date('2026-12-18T16:00:00Z');

function show(path: string) {
  render(<HelmetProvider>
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/autori/:slug?" element={<Izlozbe />} />
      </Routes>
    </MemoryRouter>
  </HelmetProvider>);
}

beforeEach(() => {
  vi.setSystemTime(now);
  mock.mockReturnValue(weeklySelection([first, second, brala], now));
});
afterEach(() => vi.useRealTimers());

it('prikazuje samo autore s objavljenim radovima i otvara izložbu s ispravnim formatima', () => {
  show('/autori');
  expect(screen.getAllByRole('link', {name: /Otvori izložbu/})).toHaveLength(1);
  expect(screen.getByText('2 fotografije')).toBeVisible();
  expect(screen.queryByText(/Brala/)).toBeNull();
  expect(screen.getByRole('link', {name:'Prijava za autore'})).toHaveAttribute('href','/autori/prijava');
  fireEvent.click(screen.getByRole('link', {name:'Otvori izložbu · Test Autor'}));
  expect(screen.getByRole('link', {name:'example.org'})).toHaveAttribute('href', first.portfolio);
  expect(screen.getByRole('link', {name:'Pogledaj pozadinu · Rano jutro'})).toHaveAttribute('href','/pozadine?id=primjer');
  expect(screen.getByRole('link', {name:'Pogledaj pozadinu · Predvečer'})).toHaveAttribute('href','/pozadine?id=drugi');
  expect(screen.getAllByText('Mobitel · 2K')).toHaveLength(1);
  expect(screen.getAllByText('Računalo · 4K')).toHaveLength(1);
  expect(screen.getByText('Poklon tjedna')).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name:'Podijeli izložbu · Test Autor'}));
  expect(decodeURIComponent(screen.getByRole('link', {name:/WhatsApp/}).getAttribute('href'))).toContain(
    'https://www.zadariq.city/autori/test-autor',
  );
});

it('pripremljena izložba ima poveznicu, bez tuđih fotografija ili dijeljenja', () => {
  expect(defaultPortfolio('  Filip Brala ')).toBe('https://www.filipbrala.com/');
  expect(defaultPortfolio('Test Autor')).toBe('');
  show('/autori/filip-brala');
  expect(screen.getByRole('link', {name:'filipbrala.com'})).toHaveAttribute('href','https://www.filipbrala.com/');
  expect(screen.getByText(/još nema objavljenih pozadina/)).toBeVisible();
  expect(screen.queryByRole('button', {name:/Podijeli/})).toBeNull();
  expect(screen.queryAllByRole('img')).toHaveLength(0);
});

it('poštuje odluku autora o uklanjanju poveznice i ne propušta nesigurnu adresu', () => {
  const updated = { ...brala, portfolio: null };
  mock.mockReturnValue(weeklySelection([updated, { ...first, author: brala.author }], new Date(brala.publishedAt)));
  show('/autori/filip-brala');
  expect(screen.queryByRole('link', {name:/filipbrala.com|example.org/})).toBeNull();
  expect(exhibitions([{...first,portfolio:'javascript:void(0)'}]).get('test-autor')?.link).toBeNull();
});

it('razlikuje dijakritiku i znakove u potpisu, ne sudara se s prijavom i ne prikazuje ilustracije', () => {
  expect(authorPath('  Test  Autor ')).toBe('/autori/test-autor');
  expect(authorPath('PRIJAVA')).not.toBe('/autori/prijava');
  expect(authorPath('Test-Autor')).not.toBe(authorPath('Test Autor'));
  expect(authorPath('Ćuk')).not.toBe(authorPath('Cuk'));
  expect(exhibitions([{...first,illustration:true}]).size).toBe(0);
  mock.mockReturnValue(weeklySelection([{...first,author:'Đuro Žić'}],now));
  show(authorPath('Đuro Žić'));
  expect(screen.getByText('Rano jutro')).toBeVisible();
});

it('ne ispisuje nepoznate adrese i ne proglašava kvar galerije praznom izložbom', () => {
  const refetch = vi.fn();
  mock.mockReturnValue({ shots: [], isError:true, refetch });
  show('/autori/filip-brala');
  expect(screen.queryByRole('link', {name:'filipbrala.com'})).toBeNull();
  expect(screen.queryByText(/nema objavljenih/)).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Pokušaj ponovno'}));
  expect(refetch).toHaveBeenCalledOnce();
});

it('omogućuje prijelaz po godinama objave i dijeljenje odabrane godišnje izložbe', () => {
  const past = {...second, publishedAt:'2025-12-28T13:00:00Z', story:'S rive smo gledali prvi snijeg.'};
  mock.mockReturnValue(weeklySelection([first,past,brala],now));
  show('/autori');
  expect(screen.getByText('Izdvojeni gost')).toBeVisible();
  expect(screen.queryByText('Fotograf mjeseca')).toBeNull();
  fireEvent.click(screen.getByRole('link', {name:/Godišnja izložba/}));
  expect(screen.getByRole('link',{name:'2026.'})).toHaveAttribute('aria-current','page');
  expect(screen.getByText('Rano jutro')).toBeVisible();
  expect(screen.queryByText('Predvečer')).toBeNull();
  fireEvent.click(screen.getByRole('link',{name:'2025.'}));
  expect(screen.queryByText('Rano jutro')).toBeNull();
  expect(screen.getByText('Predvečer')).toBeVisible();
  expect(screen.getAllByText(past.story)).toHaveLength(1);
  expect(screen.getByRole('link', {name:'© Test Autor'})).toHaveAttribute('href','/autori/test-autor');
  fireEvent.click(screen.getByRole('button',{name:/Podijeli izložbu/}));
  expect(decodeURIComponent(screen.getByRole('link',{name:/WhatsApp/}).getAttribute('href'))).toContain(
    'https://www.zadariq.city/autori?godina=2025',
  );
});

it('u godišnjoj izložbi s jednim autorom čuva oba kadra i ne dodjeljuje izbor uredništvu', () => {
  const only = [{ ...first,author:'ZadarIQ',story:'Opis fotografije' },{ ...second,author:'ZadarIQ' }];
  mock.mockReturnValue(weeklySelection(only,now));
  show('/autori?godina=2026');
  expect(screen.getAllByRole('link',{name:/Pogledaj pozadinu/})).toHaveLength(2);
  expect(screen.getAllByRole('link',{name:'© ZadarIQ'})).toHaveLength(2);
  expect(screen.getByText('Opis fotografije').tagName).toBe('P');
  fireEvent.click(screen.getByRole('link',{name:'Svi autori'}));
  expect(screen.queryByText('Izdvojeni gost')).toBeNull();
  expect(screen.queryByText('Fotograf mjeseca')).toBeNull();
});

it('ne nudi dijeljenje nepostojeće godine', () => {
  show('/autori?godina=2099');
  expect(screen.getByText('Za tu godinu nema objavljenih fotografija.')).toBeVisible();
  expect(screen.queryByRole('button',{name:/Podijeli/})).toBeNull();
  expect(screen.queryByRole('link',{name:'2099.'})).toBeNull();
});

it('godišnja izložba radi i u lokalnom prikazu s HashRouterom', () => {
  const path = location.pathname + location.search + location.hash;
  window.history.replaceState(null,'','/#/autori?godina=2026');
  try {
    const view = render(<HelmetProvider>
      <HashRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
        <Routes><Route path="/autori/:slug?" element={<Izlozbe />} /></Routes>
      </HashRouter>
    </HelmetProvider>);
    expect(screen.getByRole('link',{name:'2026.'})).toHaveAttribute('href','#/autori?godina=2026');
    expect(screen.getByRole('link',{name:/Pogledaj pozadinu · Rano jutro/})).toHaveAttribute('href','#/pozadine?id=primjer');
    view.unmount();
  } finally { window.history.replaceState(null,'',path); }
});
