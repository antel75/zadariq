import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { CityShell } from './CityShell';
import { SearchBar } from './SearchBar';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getNextSunday } from '@/hooks/useShopSundaySchedule';

vi.mock('./InstantSearchDropdown', () => ({ InstantSearchDropdown: () => <div>Prijedlozi</div> }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

function Result() {
  const { pathname, search } = useLocation();
  return <p>{pathname + search}</p>;
}

function show() {
  render(
    <LanguageProvider>
      <ThemeProvider>
        <MemoryRouter initialEntries={['/grad']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route element={<CityShell />}>
              <Route path="/grad" element={<SearchBar />} />
              <Route path="/search" element={<Result />} />
              <Route path="/radar" element={<Result />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </LanguageProvider>,
  );
}

describe('ZadarIQ gradski vodič', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('zadariq-lang', 'hr');
    localStorage.setItem('zadariq-theme', 'light');
    window.scrollTo = vi.fn();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-15T23:20:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('predaje pojam i ako se prikazuju brzi rezultati', () => {
    show();
    const input = screen.getByRole('searchbox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: ' kruh & kava ' } });
    expect(screen.getByText('Prijedlozi')).toBeVisible();
    fireEvent.submit(input.closest('form')!);
    expect(screen.getByText('/search?q=kruh%20%26%20kava')).toBeVisible();
  });
  it('u srijedu nudi najavu za nedjelju i zatvara izbornik nakon odabira', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Grad i radar' }));
    const menu = within(screen.getByRole('dialog'));
    expect(menu.getByRole('link', { name: 'Radar Zadar' })).toHaveAttribute('href', '/radar');
    fireEvent.click(menu.getByRole('link', { name: 'Otvoreno ovu nedjelju' }));
    expect(screen.getByText('/radar?layer=sunday')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('povezuje pretragu otkrića s imenikom', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Pretraži' }));
    const panel = within(screen.getByRole('dialog'));
    fireEvent.change(panel.getByLabelText('Traži otkrića'), { target: { value: 'Ljekarna' } });
    fireEvent.click(panel.getByText('Pronađi u gradskom vodiču'));
    expect(screen.getByText('/search?q=Ljekarna')).toBeVisible();
  });
  it('izostavlja staru nedjelju čim u Zagrebu počne ponedjeljak', () => {
    vi.setSystemTime(new Date('2026-12-20T23:05:00Z'));
    const times = ['2026-12-20', '2026-12-27'].map(day => ({
      id: day, business_id: 'ap_1', sunday_date: day, open_time: null, close_time: null, notes: null,
    }));
    expect(getNextSunday(times, 'ap_1')).toEqual(times[1]);
  });
});
