import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { ShopSundayTab } from '@/components/admin/ShopSundayTab';

const mocks = vi.hoisted(() => ({ insert: vi.fn(), remove: vi.fn(), results: vi.fn(), query: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({order: mocks.query}) }), insert:mocks.insert, delete:mocks.remove }) },
}));
vi.mock('@/lib/sunday/load', () => ({loadSchedule:mocks.results,clearSundayCache:vi.fn()}));
vi.mock('@/data/mockData', () => ({businesses: [{id:'shop1',name:'Trgovina',address:'Ulica 1',category:'shops'}]}));
vi.mock('@/hooks/useApprovedPlaces', () => ({useApprovedPlaces:()=>({data:[]})}));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

function show() {
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(new Date('2026-12-27T08:30:00Z'));
  const client = new QueryClient({defaultOptions:{queries:{retry:false}}});
  render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
    <QueryClientProvider client={client}><ShopSundayTab /></QueryClientProvider>
  </MemoryRouter>);
}

it('opens an empty editor, protects blank times, and previews the selected Sunday in January', async () => {
  mocks.query.mockResolvedValue({data:[],error:null});
  mocks.results.mockResolvedValue([{id:'p',business_id:'shop1',open_time:'08:00',close_time:'18:00',source:'Lidl',source_url:'https://www.lidl.hr/',evidence:'official'}]);
  show();
  expect(await screen.findByRole('link',{name:/Lidl/})).toHaveAttribute('href','https://www.lidl.hr/');
  fireEvent.change(screen.getByLabelText('Odabrana nedjelja'),{target:{value:'2027-01-03'}});
  expect(screen.getByRole('link',{name:/Pregled radara/})).toHaveAttribute('href','/radar?layer=sunday&preview=2027-01-03');
  await screen.findByText(/Nema unosa/);
  fireEvent.click(screen.getByText('Dodaj provjerenu satnicu'));
  expect(screen.getByLabelText('Otvaranje')).toHaveValue('');
  expect(screen.getByLabelText('Zatvaranje')).toHaveValue('');
  expect(screen.getByText('Spremi')).toBeDisabled();
  expect(mocks.insert).not.toHaveBeenCalled();
});

it('guards deletion with explicit confirmation and suppresses unsafe links', async () => {
  mocks.query.mockResolvedValue({data:[{id:'p',business_id:'shop1',sunday_date:'2026-12-27',source:'manual',source_url:'javascript:alert(1)'}],error:null});
  mocks.results.mockResolvedValue([]);
  show();
  fireEvent.click(await screen.findByText('Obriši'));
  expect(screen.queryByRole('link',{name:/Ručni unos/})).toBeNull();
  expect(screen.getByText('Potvrdi brisanje')).toBeVisible();
  expect(mocks.remove).not.toHaveBeenCalled();
});
