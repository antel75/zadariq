import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { LanguageProvider } from '@/contexts/LanguageContext';
import type { UserMode } from '@/hooks/useUserMode';
import { useDailyPoll } from '@/hooks/useDailyPoll';
import { HomeRadarBanner } from './HomeRadarBanner';
import { ZadarClock } from './ZadarClock';
import { QuickActions } from './QuickActions';
import { ModePillSwitch } from './ModePillSwitch';

function Directory() {
  const [mode, setMode] = useState<UserMode>('resident');
  return (
    <>
      <ModePillSwitch mode={mode} onToggle={setMode} />
      <QuickActions mode={mode} />
    </>
  );
}

function show() {
  render(
    <LanguageProvider>
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <HomeRadarBanner />
        <ZadarClock />
        <Directory />
      </MemoryRouter>
    </LanguageProvider>
  );
}

describe('Gradski vodič', () => {
  beforeEach(() => {
    localStorage.setItem('zadariq-lang', 'hr');
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.removeItem('zadariq-lang');
  });

  it('od srijede po zagrebačkom vremenu dodaje poveznicu za nedjelju', () => {
    vi.setSystemTime(new Date('2026-12-15T22:59:50Z'));
    show();
    expect(screen.getByRole('link', { name: /Radar Zadar/ })).toHaveAttribute('href', '/radar');
    expect(screen.queryByText('Otvoreno ovu nedjelju')).toBeNull();
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByText('00:00:20')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Otvoreno ovu nedjelju' })).toHaveAttribute('href', '/radar?layer=sunday');
  });

  it('nedjeljom prikazuje samo Sunday Radar i vraća gradski radar u ponedjeljak', () => {
    vi.setSystemTime(new Date('2026-07-11T22:00:00Z'));
    show();
    expect(screen.getByRole('link', { name: /Sunday Radar/ })).toHaveAttribute('href', '/radar?layer=sunday');
    expect(screen.queryByText('Radar Zadar')).toBeNull();
    vi.setSystemTime(new Date('2026-07-12T22:00:00Z'));
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByText('Radar Zadar')).toBeVisible();
    expect(screen.queryByText('Sunday Radar')).toBeNull();
  });

  it('mijenja prioritete prečaca i zadržava gradske službe u oba prikaza', () => {
    show();
    const nav = within(screen.getByRole('navigation'));
    expect(nav.getAllByRole('link')[0]).toHaveAttribute('href', '/category/pharmacy?open=1');
    fireEvent.click(screen.getByRole('button', { name: 'U posjetu' }));
    expect(nav.getAllByRole('link')[0]).toHaveAttribute('href', '/place');
    expect(nav.getByRole('link', { name: 'Hitno' })).toHaveAttribute('href', '/emergency');
    expect(nav.getByRole('link', { name: 'Ljekarna' })).toHaveAttribute('href', '/category/pharmacy?open=1');
  });
});

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));

it('u razvojnom okruženju čita aktivnu anketu bez poziva za generiranje na dijeljenoj bazi', async () => {
  invoke.mockResolvedValue({ data: { poll: null }, error: null });
  const { result } = renderHook(() => useDailyPoll());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(invoke.mock.calls.map(args => args[0])).toEqual(['daily-poll']);
});
