import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '@/contexts/LanguageContext';
import Events from '@/pages/Events';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

function page(path = '/events') {
  localStorage.setItem('zadariq-lang', 'hr');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-17T23:15:00Z'));
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
  client.setQueryData(['city-events'], []);
  render(
    <LanguageProvider>
      <QueryClientProvider client={client}>
        <HelmetProvider>
          <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Events />
          </MemoryRouter>
        </HelmetProvider>
      </QueryClientProvider>
    </LanguageProvider>,
  );
}

describe('Događanja bez veze s bazom', () => {
  afterEach(() => vi.useRealTimers());
  it('po Zagrebu prikazuje večerašnje događanje i izvor', () => {
    page('/events?dan=today&region=zadar&category=koncerti');
    const entry = screen.getByRole('link', { name: /Pips, Chips/ });
    fireEvent.click(entry);
    expect(screen.getByRole('link', { name: 'Izvor' })).toHaveAttribute('href', expect.stringContaining('zadar.travel/'));
    fireEvent.click(screen.getByRole('button', { name: /Podijeli/ }));
    expect(screen.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', expect.stringContaining('events%3Fevent%3D'));
  });
  it('filtrira po mjesecu, cijeni i pojmu bez kvačica i zadržava uvjete ponude', () => {
    page();
    fireEvent.change(screen.getByRole('combobox', { name: 'Mjesec' }), { target: { value: '2027-03' } });
    fireEvent.click(screen.getByRole('button', { name: 'Besplatno' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'matulic' } });
    expect(screen.getByRole('link', { name: /OPG Matulić/ })).toHaveAttribute('href', '/events?event=matulic-pasman-2027');
    expect(screen.getByText(/barem dan unaprijed/)).toBeVisible();
    expect(screen.queryByText(/OPG Rozalinda/)).toBeNull();
  });
  it('ne šalje nekoga s isteklim linkom prema proizvoljnom drugom događanju', () => {
    page('/events?event=istekla-najava');
    expect(screen.getByText(/Ovo je događanje završilo/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Sva događanja' })).toHaveAttribute('href', '/events');
  });
});
