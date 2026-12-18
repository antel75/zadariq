import { fireEvent, render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { avdCitySource, avdLocations } from '@/data/avd';
import Emergency from './Emergency';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: async () => ({ data: [] }) }) },
}));

function show(path: string) {
  localStorage.setItem('zadariq-lang', 'hr');
  render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <HelmetProvider><LanguageProvider><Emergency /></LanguageProvider></HelmetProvider>
    </MemoryRouter>,
  );
}

it('izravno otvara četiri orijentira, izvor i pozive te dijeli točan odjeljak', () => {
  show('/emergency#avd');
  const section = screen.getByRole('region', { name: /Defibrilatori na Poluotoku/ });
  expect(section).toHaveFocus();
  const avd = within(section);
  expect(avd.getAllByRole('listitem')).toHaveLength(4);
  expect(avd.getByText(/trenutačna dostupnost nisu potvrđeni/)).toBeVisible();
  expect(avd.getByRole('link', {name: /Grad Zadar/})).toHaveAttribute('href', avdCitySource);
  for (const number of ['112', '194']) {
    expect(avd.getByRole('link', {name: new RegExp(number)})).toHaveAttribute('href', 'tel:' + number);
  }
  fireEvent.click(avd.getByRole('button', {name: /Podijeli lokacije/}));
  const share = within(screen.getByRole('dialog')).getByRole('link', {name: 'WhatsApp'});
  const message = new URL(share.getAttribute('href')!).searchParams.get('text');
  expect(message).toContain('https://www.zadariq.city/emergency#avd');
  for (const loc of avdLocations.hr) expect(message).toContain(loc);
});

it('zadržava hitne brojeve na početku stranice i prevodi orijentire u sva četiri jezika', () => {
  show('/emergency');
  for (const number of ['112', '192', '193', '194']) {
    expect(screen.getByRole('link', {name: new RegExp(number)})).toHaveAttribute('href', 'tel:' + number);
  }
  for (const [language, locations] of Object.entries(avdLocations)) {
    fireEvent.click(screen.getByRole('button', {name: language.toUpperCase()}));
    for (const loc of locations) expect(screen.getByText(loc)).toBeVisible();
  }
});
