import { render, screen, fireEvent, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '@/contexts/LanguageContext';
import Izleti from '@/pages/Izleti';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

function page(path: string, time: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(time));
  render(<LanguageProvider><HelmetProvider>
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Izleti />
    </MemoryRouter>
  </HelmetProvider></LanguageProvider>);
}

describe('Izleti bez prijave', () => {
  afterEach(() => vi.useRealTimers());
  it('otvara plan s izvorom, najavom, kartom i dijeljenjem istog odredišta', () => {
    page('/izleti', '2026-12-18T19:15:00Z');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    fireEvent.click(screen.getByRole('link', { name: /Otvori plan · Šibenik/ }));
    const plan = within(screen.getByRole('article'));
    expect(plan.getByRole('link', { name: /Ulaznice/ })).toHaveAttribute('href', expect.stringContaining('tvrdjava-kulture.hr'));
    expect(plan.getByRole('link', { name: /Pavel/ })).toHaveAttribute('href', '/events?event=sibenik-pavel-u-podne-2026');
    expect(plan.getByRole('link', { name: /Pogledaj na karti · Tvrđava Barone/ })).toHaveAttribute('href', expect.stringContaining('maps/search/'));
    fireEvent.click(plan.getByRole('button', { name: /Podijeli/ }));
    expect(screen.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', expect.stringContaining('izleti%3Fizlet%3Dsibenik-tvrdave'));
  });

  it('na početku tjedna miče stare cijene i najave i u arhivi te otvara dojavu bez slanja', () => {
    page('/izleti?tjedan=2026-12-14', '2027-03-01T10:00:00Z');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByText(/Pavel|do 28. veljače|18 €/i)).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: /Predloži izlet/ })[0]);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByLabelText('Kamo da odemo?')).toBeVisible();
  });
});
