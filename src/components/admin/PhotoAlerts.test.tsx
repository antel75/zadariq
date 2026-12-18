import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AdminPanel from '@/pages/AdminPanel';
import { PhotoAlerts } from './PhotoAlerts';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc, from: () => ({ select: () => ({ order: async () => ({ data: [] }) }) }) },
}));
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'editor' }, loading: false, adminChecked: true, isAdmin: true }),
}));
vi.mock('./PhotoReview', () => ({
  PhotoReview: () => <input aria-label="Naslov za objavu" />,
}));

const submitted = { kind: 'submitted', ref: 'aabbccdd', reason: null };
const hold = { kind: 'hold', ref: 'ab123def', reason: 'privacy' };
const response = (...alerts: unknown[]) => ({ data: { lastCheck: null, alerts }, error: null });
const link = () => screen.getByRole('link', { name: 'Otvori i osvježi fotografije' });
function show(page = <PhotoAlerts />) {
  return render(<MemoryRouter initialEntries={['/admin']} future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
    {page}
  </MemoryRouter>);
}

beforeEach(() => {
  vi.useFakeTimers();
  rpc.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('sažima aktualne događaje i ne ispisuje sadržaj odgovora ni nepoznate vrste', async () => {
  rpc.mockResolvedValue(response(submitted, hold, {...hold,ref:'bb123456'},
    {kind:'monday',ref:'2030-04-01'}, {kind:'offline',ref:'2030-03-31'}, {kind:'unknown',reason:'privatan opis'}));
  await act(async () => { show(); });
  expect(rpc.mock.calls).toEqual([['iq_photo_alerts']]);
  expect(screen.getByText(/Potrebna tvoja odluka/)).toBeVisible();
  expect(screen.getByText(/Na čekanju · 2/)).toBeVisible();
  expect(screen.getByText('Nove prijave · 1')).toBeVisible();
  expect(screen.getByText(/16 sati/)).toBeVisible();
  expect(screen.getByText(/ponedjeljak/)).toBeVisible();
  expect(screen.queryByText(/privacy|ab123def|privatan opis|unknown/)).toBeNull();
  expect(link()).toHaveAttribute('href','/admin?tab=photos');
});

it('preskače skrivenu stranicu i zanemaruje zakašnjele odgovore nakon povratka', async () => {
  let resolveSlow: (result: ReturnType<typeof response>) => void;
  const slow = new Promise(resolve => { resolveSlow = resolve; });
  rpc.mockResolvedValueOnce(response(submitted)).mockReturnValueOnce(slow).mockResolvedValue(response());
  const { unmount } = show();
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(rpc).toHaveBeenCalledTimes(2);
  const hidden = vi.spyOn(document,'hidden','get').mockReturnValue(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(rpc).toHaveBeenCalledTimes(2);
  hidden.mockReturnValue(false);
  await act(async () => { fireEvent(document,new Event('visibilitychange')); });
  expect(rpc).toHaveBeenCalledTimes(3);
  await act(async () => { resolveSlow(response(hold)); });
  expect(screen.queryByRole('complementary')).toBeNull();
  unmount();
  fireEvent(window,new Event('focus'));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(rpc).toHaveBeenCalledTimes(3);
});

it('ne prikazuje obavijest za prazan, nevaljan ili odbijen odgovor', async () => {
  rpc.mockResolvedValueOnce(response()).mockResolvedValueOnce(response({kind:'constructor'}))
    .mockResolvedValueOnce({...response(hold),error:{message:'odbija'}}).mockRejectedValueOnce(Error('nedostupno'));
  await act(async () => { show(); });
  expect(screen.queryByRole('complementary')).toBeNull();
  for (let i=0;i<3;i++) {
    await act(async () => { fireEvent(window,new Event('focus')); });
    expect(screen.queryByRole('complementary')).toBeNull();
  }
  expect(rpc).toHaveBeenCalledTimes(4);
});

it('otvara Fotografije s druge kartice i osvježava radove samo na izričit klik', async () => {
  rpc.mockResolvedValue(response(hold));
  await act(async () => { show(<AdminPanel/>); });
  expect(screen.getByRole('tab',{name:'Dežurstva', selected:true})).toBeVisible();
  await act(async () => { fireEvent.click(link()); });
  expect(screen.getByRole('tab',{name:'Fotografije', selected:true})).toBeVisible();
  const title = () => screen.getByLabelText('Naslov za objavu');
  fireEvent.change(title(),{target:{value:'Nespremljen naslov'}});
  rpc.mockResolvedValue(response(submitted));
  await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
  expect(title()).toHaveValue('Nespremljen naslov');
  expect(screen.getByText(/Nove prijave/)).toBeVisible();
  await act(async () => { fireEvent.click(link()); });
  expect(title()).toHaveValue('');
});
