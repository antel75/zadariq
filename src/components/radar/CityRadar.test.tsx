import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CityRadar from '@/pages/CityRadar';
import { isOpen, pinLabel, phoneLink } from './placeDisplay';
import type { RadarPin } from '@/lib/radar/types';

vi.mock('@/components/PageSEO', () => ({ PageSEO: () => null }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAdmin: false }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'hr' }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('./RadarMap', () => ({ RadarMap: () => <div data-testid="map" /> }));
vi.mock('@/lib/radar', () => {
  const RADAR_LAYERS = [
    {
      id: 'sunday', label: { hr: 'Radna nedjelja', en: 'Sunday' },
      async load({ sundayDate }: { sundayDate: string }) {
        return [{
          id: 'sunday:shop', layerId: 'sunday', sourceId: 'shop', name: 'Trgovina',
          address: 'Ulica 1', lat: null, lng: null, status: 'unknown', source: 'Izvor rasporeda',
          subtitle: sundayDate === '2027-01-03' ? '09:00–13:00' : undefined,
        }];
      },
    },
    {
      id: 'gas', label: { hr: 'Gorivo', en: 'Fuel' },
      async load() { throw new Error('Unreachable'); },
    },
  ];
  return {
    RADAR_LAYERS,
    getLayer: (id: string) => RADAR_LAYERS.find(layer => layer.id === id),
    loadStoredLayers: () => ['gas'],
    storeLayers: vi.fn(),
  };
});

function openRadar(url: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Zagreb has already crossed into Monday 28 Dec.
  vi.setSystemTime(new Date('2026-12-27T23:10:00Z'));
  render(
    <MemoryRouter initialEntries={[url]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <CityRadar />
    </MemoryRouter>,
  );
}

afterEach(() => vi.useRealTimers());

describe('Radar', () => {
  it('uses the Sunday deep link, shows the local calendar and keeps missing hours unknown', async () => {
    openRadar('/radar?layer=sunday');
    expect(await screen.findByText('09:00–13:00')).toBeVisible();
    expect(screen.getByLabelText('Datum nedjelje')).toHaveValue('2027-01-03');
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    fireEvent.change(screen.getByLabelText('Datum nedjelje'), { target: { value: '2027-01-10' } });
    expect(await screen.findByText('Radno vrijeme nije potvrđeno')).toBeVisible();
    expect(screen.getByText('Prema rasporedu')).toBeVisible();
    expect(screen.getByText(/Izvor rasporeda/)).toBeVisible();
  });

  it('clears a search and keeps the selected date and query between map and list views', async () => {
    openRadar('/radar?layer=sunday');
    await screen.findByText('Trgovina');
    const input = screen.getByLabelText('Pretraži naziv ili adresu');
    fireEvent.change(input, { target: { value: 'ABC' } });
    fireEvent.click(screen.getByText('Očisti filtre'));
    fireEvent.change(input, { target: { value: 'Ulica' } });
    fireEvent.click(screen.getByRole('button', { name: 'Karta' }));
    expect(await screen.findByTestId('map')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Popis' }));
    expect(input).toHaveValue('Ulica');
    expect(screen.getByLabelText('Datum nedjelje')).toHaveValue('2027-01-03');
    expect(screen.getByText('Trgovina')).toBeVisible();
  });

  it('shares a date, an arrival time and a single location, and clears an expired link visibly', async () => {
    openRadar('/radar?layer=sunday&id=shop&date=2026-12-27&sat=09%3A30&preview=2026-12-27');
    expect(await screen.findByText('Trgovina')).toBeVisible();
    expect(screen.getByText(/Datum iz poveznice/)).toBeVisible();
    expect(screen.getByLabelText('Datum nedjelje')).toHaveValue('2027-01-03');
    expect(screen.getByLabelText('Vrijeme dolaska')).toHaveValue('09:30');
    expect(screen.getByText('Pronađi adresu').closest('a')?.href).toContain('/maps/search/');
    fireEvent.change(screen.getByLabelText('Vrijeme dolaska'),{target:{value:'13:00'}});
    expect(await screen.findByText('Nema rezultata za odabrane filtre')).toBeVisible();
    fireEvent.click(screen.getByText('Očisti filtre'));
    expect(await screen.findByText('Trgovina')).toBeVisible();
    fireEvent.click(screen.getByText('Samo službeno'));
    expect(screen.queryByText('Trgovina')).toBeNull();
  });

  it('distinguishes a failure from no matching places', async () => {
    openRadar('/radar?layer=gas');
    expect(await screen.findByRole('alert')).toHaveTextContent('Gorivo');
    expect(screen.queryByText('Nema rezultata za odabrane filtre')).toBeNull();
  });

  it('never labels a busy EV charger as closing soon or creates a link for a placeholder phone', () => {
    const pin: RadarPin = {
      id: 'ev:1', sourceId: '1', layerId: 'ev', name: 'EV', address: '', lat: null, lng: null,
      phone: '—', status: 'closing-soon',
    };
    expect(pinLabel(pin, false, false)).toBe('Zauzeto');
    expect(pinLabel(pin, true, false)).toBe('In use');
    expect(isOpen(pin)).toBe(false);
    expect(phoneLink(pin)).toBeNull();
  });
});
