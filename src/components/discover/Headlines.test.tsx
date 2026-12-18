import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Headlines from './Headlines';

vi.mock('@/hooks/useWeather', () => ({
  useWeather: () => ({ data: null, loading: false }),
  useLocalWarnings: () => ({ warnings: [], loading: false }),
}));
vi.mock('@/lib/headlines/sport', () => ({ loadSports: async () => [], sportHeadlines: () => [] }));
vi.mock('@/lib/headlines/sailings', () => ({ loadSailings: async () => null, sailingHeadlines: () => [] }));

function show(path = '/') {
  const client = new QueryClient();
  client.setQueryData(['derbies', '2026-12-18'], []);
  client.setQueryData(['sailings', '2026-12-18'], {});
  render(<QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Headlines />
    </MemoryRouter>
  </QueryClientProvider>);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-18T07:30Z'));
});
afterEach(() => { vi.useRealTimers(); });

it('zadržava zanimljivosti i otvara izvor i prijedlog za vikend kad nema podataka uživo', () => {
  show();
  expect(screen.getByText(/najkraćeg dana/)).toBeVisible();
  fireEvent.click(screen.getByText('Pipsi na zadarskoj pijaci'));
  const modal = within(screen.getByRole('dialog'));
  expect(modal.getByText(/na led pa na koncert/)).toBeVisible();
  expect(modal.getByRole('link', {name:'Advent u Kninu'})).toHaveAttribute('href','https://advent.knin.hr/program/');
  fireEvent.click(modal.getByRole('button', { name: 'Zatvori' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('ne zamjenjuje zastarjeli naslov tuđom obavijesti', () => {
  show('/?naslov=istekao');
  expect(screen.getByText(/više nije aktualan/)).toBeVisible();
  expect(within(screen.getByRole('dialog')).queryByRole('heading', { level: 3 })).toBeNull();
});
