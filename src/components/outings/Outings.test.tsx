import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import Cinema from '@/pages/Cinema';
import KinoZona from '@/pages/KinoZona';
import Events from '@/pages/Events';
import Znamenitosti from '@/pages/Znamenitosti';
import ZadarQuest from '@/pages/ZadarQuest';
import { outingDates } from './calendar';

// All queries and progress updates use local test fixtures.
const backend = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: backend }));
vi.mock('@/data/events', () => ({ checkedEvents: [] }));

function page(content: ReactNode, client: QueryClient, path = '/') {
  localStorage.setItem('zadariq-lang', 'hr');
  render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <HelmetProvider>
        <LanguageProvider>
          <QueryClientProvider client={client}>{content}</QueryClientProvider>
        </LanguageProvider>
      </HelmetProvider>
    </MemoryRouter>,
  );
}

function client() {
  return new QueryClient({ defaultOptions: { queries: { enabled: false } } });
}

describe('City guide filters', () => {
  afterEach(() => { vi.useRealTimers(); });
  it.each(['cinestar', 'zona'])('groups times by day for %s and expands details', (cinema) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-03T11:00Z'));
    const cache = client();
    const { today, tomorrow } = outingDates(new Date());
    cache.setQueryData(['outing-movies', cinema], [{ id: 'm', title: 'Film', description: 'Opis filma' }]);
    cache.setQueryData(['outing-screenings', cinema, today], [
      { id: '1', movie_id: 'm', screening_date: today, screening_time: '18:30:00' },
      { id: '3', movie_id: 'm', screening_date: today, screening_time: '10:00:00' },
      { id: '2', movie_id: 'm', screening_date: tomorrow, screening_time: '21:00:00' },
    ]);
    page(cinema === 'cinestar' ? <Cinema /> : <KinoZona />, cache);
    expect(screen.queryByText('10:00')).toBeNull();
    expect(screen.getByText('18:30')).toBeVisible();
    expect(screen.queryByText('21:00')).toBeNull();
    fireEvent.click(screen.getByText('Sutra'));
    expect(screen.queryByText('18:30')).toBeNull();
    expect(screen.getByText('21:00')).toBeVisible();
    fireEvent.click(screen.getByText('Tjedan'));
    fireEvent.click(screen.getByText('Film'));
    expect(screen.getByText('Opis filma')).toBeVisible();
    expect(screen.getByText('18:30')).toBeVisible();
    expect(screen.getByText('21:00')).toBeVisible();
  });
  it('opens the category from the city guide and allows clearing it', () => {
    const cache = client();
    const { today } = outingDates(new Date());
    cache.setQueryData(['city-events'], [
      { id: 'a', region: 'zadar', category: 'sport', event_date_from: today, title: 'Utakmica' },
      { id: 'b', region: 'zadar', category: 'gastro', event_date_from: today, title: 'Gastro večer' },
    ]);
    page(<Events />, cache, '/events?category=gastro');
    expect(screen.getByRole('button', { name: 'Gastro' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Utakmica')).toBeNull();
    expect(screen.getByText('Gastro večer')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Sve kategorije' }));
    expect(screen.getByText('Utakmica')).toBeVisible();
  });
  it('combines area and category filters and resets an empty result', () => {
    const cache = client();
    const { today } = outingDates(new Date());
    cache.setQueryData(['city-events'], [
      { id: 'e', region: 'zadar', category: 'sport', event_date_from: today, title: 'Utakmica' },
      { id: 'f', region: 'tisno', category: 'kultura', event_date_from: today, title: 'Predstava' },
    ]);
    page(<Events />, cache);
    fireEvent.click(screen.getByRole('button', { name: 'Zadar' }));
    expect(screen.getByText('Utakmica')).toBeVisible();
    expect(screen.queryByText('Predstava')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Kultura' }));
    fireEvent.click(screen.getByText('Ukloni filtre'));
    expect(screen.getByText('Predstava')).toBeVisible();
  });
  it('filters free attractions and keeps map links', () => {
    page(<Znamenitosti />, client());
    fireEvent.click(screen.getByRole('button', { name: 'Besplatan ulaz' }));
    expect(screen.getByText('Morske orgulje')).toBeVisible();
    expect(screen.queryByText('Crkva sv. Donata')).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Otvori kartu' })).toHaveLength(4);
  });
  it('unlocks a nearby challenge and reports earned points using only mocked GPS and progress', async () => {
    const cache = client();
    cache.setQueryData(['active-quests'], [{ id: 'q', title: { hr: 'Igra' }, total_points: 10 }]);
    const checkpoint = {
      id: 'a', lat: 44, lng: 15, radius_inner: 25, radius_outer: 90, points: 10,
      challenge_type: 'multiple_choice', challenge_options: { hr: ['Prvi', 'Drugi'] }, challenge_correct: 'Drugi',
    };
    backend.from.mockReturnValueOnce({
      select: () => ({ eq: () => ({ order: async () => ({ data: [checkpoint] }) }) }),
    }).mockReturnValueOnce({
      insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'test' } }) }) }),
    });
    backend.rpc.mockResolvedValue({ error: null });
    const watchPosition = vi.fn(callback => {
      callback({ coords: { latitude: 44, longitude: 15 } });
      return 1;
    });
    vi.stubGlobal('navigator', { geolocation: { watchPosition, clearWatch: vi.fn() } });
    localStorage.setItem('quest_session_id', 'test');
    try {
      page(<ZadarQuest />, cache);
      expect(watchPosition).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText('Započni igru'));
      fireEvent.click(await screen.findByText('Prvi'));
      fireEvent.click(screen.getByText('Potvrdi'));
      expect(await screen.findByText('+5 bodova')).toBeVisible();
      fireEvent.click(screen.getByText('Završi igru'));
      expect(await screen.findByText('5 / 10 · 50%')).toBeVisible();
      expect(backend.rpc).toHaveBeenLastCalledWith('update_quest_progress', expect.objectContaining({
        p_status: 'completed', p_total_points: 5,
      }));
    } finally {
      vi.unstubAllGlobals();
      localStorage.removeItem('quest_session_id');
    }
  });
});
