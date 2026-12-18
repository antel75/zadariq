import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { CityPulseSection } from './CityPulseSection';
import { localKey, type ZoneId } from '@/lib/pulse';

const fake = vi.hoisted(() => ({ from: vi.fn(), insert: vi.fn(), read: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: fake }));

function display(zone: ZoneId) {
  const client = new QueryClient();
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <LanguageProvider><QueryClientProvider client={client}>
      <CityPulseSection zone={zone} choose={vi.fn()} />
    </QueryClientProvider></LanguageProvider>
  </MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('zadariq-lang', 'hr');
  const get = {
    insert: (body: object) => ({ abortSignal: () => fake.insert(body) }), select: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(), abortSignal: fake.read,
  };
  fake.from.mockReturnValue(get);
  fake.read.mockResolvedValue({ data: [], count: 0, error: null });
});

describe('Dojava, samo simulirani backend', () => {
  it('ne potvrđuje neuspjeli upis i svaki put stvara nov UUID', async () => {
    fake.insert.mockResolvedValueOnce({ error: { code: 'denied' }, status: 403 })
      .mockResolvedValueOnce({ error: null, status: 201 });
    display('visnjik');
    const button = screen.getByRole('button', { name: 'Umjereno' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Greška');
    expect(localStorage.getItem(localKey('visnjik'))).toBeNull();
    expect(screen.queryByText('Hvala na doprinosu!')).toBeNull();
    fireEvent.click(button);
    expect(await screen.findByText('Hvala na doprinosu!')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Umjereno' })).toBeNull();
    expect(localStorage.getItem(localKey('visnjik'))).toMatch(/^\d+$/);
    expect(fake.from).toHaveBeenCalledWith('city_pulse_votes');
    expect(fake.insert).toHaveBeenCalledTimes(2);
    const [a, b] = fake.insert.mock.calls.map(args => args[0]);
    expect(a).toEqual({ zone_id: 'visnjik', vote_level: 'moderate', fingerprint_hash: expect.stringMatching(/^[\da-f-]{36}$/i) });
    expect(a.fingerprint_hash).not.toBe(b.fingerprint_hash);
    await waitFor(() => expect(fake.read).toHaveBeenCalledTimes(2));
  });

  it('poštuje zadnji glas u pregledniku i bez potvrde svježeg slanja', () => {
    localStorage.setItem(localKey('borik'), String(Date.now() - 3 * 60_000));
    display('borik');
    expect(screen.getByText('Ponovno možeš javiti za 27 min.')).toBeVisible();
    expect(screen.queryByText('Hvala na doprinosu!')).toBeNull();
    expect(fake.insert).not.toHaveBeenCalled();
  });
});
