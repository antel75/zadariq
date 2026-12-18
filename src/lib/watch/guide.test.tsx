import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { beforeEach, afterEach, describe, it, vi, expect } from 'vitest';
import Watch from '@/pages/Watch';
import { choices, currentPicks, finish, initialChoice, seenKey, watchHeadlines, watchPath } from './guide';
import { cinemaPicks } from './cinema';
import { publicShareUrl } from '@/lib/share';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
const date = new Date('2026-12-18T08:30:00+01:00');
const picks = currentPicks(date);
const page = (path = '/gledaj') => render(
  <HelmetProvider>
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes><Route path="/gledaj/:id?" element={<Watch />} /></Routes>
    </MemoryRouter>
  </HelmetProvider>,
);
describe('Filmovi, serije i kino', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({toFake:['Date']});
    vi.setSystemTime(date);
  });
  afterEach(() => { vi.useRealTimers(); });
  it('raspoređuje tri različita formata i poštuje provjerene datume i izvore', () => {
    expect(choices(picks, initialChoice, [], date).slice(0,3).map(p=>p.format)).toEqual(['film','series','cinema']);
    expect(currentPicks(new Date('2026-12-25T23:00Z'))).toEqual([]);
    expect(cinemaPicks(date, true)).toHaveLength(19);
    expect(new Set(picks.map(p=>p.id)).size).toBe(picks.length);
    for (const p of picks) {
      expect(p.id).toMatch(/^[a-z0-9-]+$/);
      expect(new URL(p.url).protocol).toBe('https:');
      expect(publicShareUrl(watchPath(p))).toBe('https://www.zadariq.city/gledaj/' + p.id);
    }
  });
  it('preskače pogledani film i kada je u kinu dobio novi termin', () => {
    const tomorrow = new Date('2026-12-19T13:00Z');
    const seen = seenKey(cinemaPicks(date)[0]);
    expect(choices(currentPicks(tomorrow), initialChoice, [seen], tomorrow).map(seenKey)).not.toContain(seen);
  });
  it('računa prelazak ponoći i ističe samo odabrane večeri', () => {
    const short = picks.find(p=>p.id==='niska-trava');
    expect(finish(short, new Date('2026-12-18T22:50Z'))).toBe('sutra u 00:16');
    expect(watchHeadlines(date)).toEqual([]);
    expect(watchHeadlines(new Date('2026-12-18T15:00Z'))[0].path).toBe('/gledaj/niska-trava');
    expect(watchHeadlines(new Date('2026-12-19T18:00Z'))).toEqual([]);
    expect(watchHeadlines(new Date('2026-12-20T20:00Z'))[0].path).toBe('/gledaj/ponos-i-predrasude');
  });
  it('nudi kratku seriju, spremanje i vraćanje pogledanih, bez prijave', () => {
    page();
    fireEvent.click(screen.getByRole('button',{name:'Serija'}));
    fireEvent.change(screen.getByLabelText('Trajanje'), {target:{value:'30'}});
    fireEvent.change(screen.getByLabelText('Gdje'), {target:{value:'Disney+'}});
    expect(screen.getByRole('heading', {name:'The Bear'})).toBeVisible();
    expect(screen.getByText(/Prva epizoda · 26 min/)).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:'Spremi za poslije'}));
    fireEvent.click(screen.getByRole('button',{name:'Već gledao'}));
    expect(screen.getByText(/Nemamo prijedlog/)).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:/Vrati pogledane/}));
    fireEvent.click(screen.getByRole('button',{name:'Za poslije (1)'}));
    expect(screen.getByRole('heading', {name:'The Bear'})).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:/Podijeli/}));
    expect(within(screen.getByRole('dialog')).getByRole('link',{name:/WhatsApp/}).getAttribute('href')).toContain('gledaj%2Fthe-bear');
  });
  it('stara poveznica za projekciju ne nudi isti naslov na drugi datum', () => {
    const before = cinemaPicks(date)[0];
    vi.setSystemTime(new Date(before.showing));
    page(watchPath(before));
    expect(screen.getByText(/više nije aktualna/)).toBeVisible();
    expect(screen.queryByText(before.title)).toBeNull();
  });
});
