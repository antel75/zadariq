import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { ContentRefresh, RefreshButton } from './ContentRefresh';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

const reload = vi.fn();
const request = vi.fn();
const latest = (id = 'new') => new Response(`<script type="module" src="/assets/index-${id}.js"></script>`);
const button = () => screen.getByRole('button', { name: /Osvježi sadržaj/ });
const resume = () => fireEvent(document, new Event('visibilitychange'));
const finished = () => waitFor(() => expect(button()).toBeEnabled());

beforeEach(() => {
  vi.stubGlobal('fetch', request.mockResolvedValue(undefined));
  vi.stubGlobal('scrollY', 0);
  Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
  const script = document.createElement('script');
  script.src = '/assets/index-old.js';
  script.type = 'module';
  document.head.appendChild(script);
});

afterEach(() => {
  document.head.querySelector('script[src="/assets/index-old.js"]')?.remove();
  Reflect.deleteProperty(navigator, 'standalone');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it('gumb osvježava i isto izdanje samo jednom te ne šalje podatke trenutne stranice', async () => {
  request.mockResolvedValueOnce(latest('old'));
  render(<RefreshButton home reload={reload} />);
  fireEvent.click(button());
  expect(button()).toBeDisabled();
  fireEvent.click(button());
  await finished();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith('/', expect.objectContaining({
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
  }));
  expect(reload).toHaveBeenCalledTimes(1);
});

it('povratak na naslovnicu učitava novo izdanje i spaja uzastopne signale', async () => {
  request.mockResolvedValueOnce(latest());
  render(<RefreshButton home reload={reload} />);
  resume();
  await finished();
  fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
  expect(request).toHaveBeenCalledTimes(1);
  expect(reload).toHaveBeenCalledTimes(1);
});

it('pri povratku na isto izdanje ne učitava naslovnicu iznova', async () => {
  request.mockResolvedValueOnce(latest('old'));
  render(<RefreshButton home reload={reload} />);
  resume();
  await finished();
  expect(reload).not.toHaveBeenCalled();
  expect(button()).not.toHaveAttribute('data-new');
});

it.each([[true, 210], [false, 0]] as const)('čuva čitanje i filtre (naslovnica %s, pomak %i)', async (home, y) => {
  request.mockResolvedValueOnce(latest());
  vi.stubGlobal('scrollY', y);
  render(<RefreshButton home={home} reload={reload} />);
  resume();
  await finished();
  expect(button()).toHaveAttribute('data-new', 'true');
  expect(reload).not.toHaveBeenCalled();
});

it('ne prekida dojavu otvorenu prije ni tijekom provjere', async () => {
  request.mockResolvedValueOnce(latest());
  const view = render(<RefreshButton home reload={reload} />);
  resume();
  view.rerender(<><RefreshButton home reload={reload} /><div role="dialog"><textarea /></div></>);
  await finished();
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(button());
  expect(request).toHaveBeenCalledTimes(1);
});

it('zanemaruje odgovor nakon odlaska na drugu stranicu', async () => {
  request.mockResolvedValueOnce(latest());
  const view = render(<RefreshButton home reload={reload} />);
  fireEvent.click(button());
  view.unmount();
  await act(async () => {});
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  expect(reload).not.toHaveBeenCalled();
});

it('kod prekida veze ili neispravnog odgovora čuva sadržaj i dopušta novi pokušaj', async () => {
  request.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(new Response('login'));
  render(<RefreshButton home reload={reload} />);
  for (let i = 0; i < 2; i++) {
    fireEvent.click(button());
    await finished();
  }
  expect(toast.error).toHaveBeenCalledTimes(2);
  expect(reload).not.toHaveBeenCalled();
});

it('povlačenje nadolje ne ometa listanje fotografija, kratak dodir ili odustajanje', async () => {
  request.mockResolvedValueOnce(latest());
  render(<RefreshButton home reload={reload} />);
  function drag(x: number, y: number, cancel = false) {
    fireEvent.touchStart(document.body, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchMove(document.body, { touches: [{ clientX: x, clientY: y }] });
    if (cancel) fireEvent.touchCancel(document.body);
    fireEvent.touchEnd(document.body);
  }
  drag(220, 200);
  drag(100, 143);
  drag(100, 228, true);
  expect(request).not.toHaveBeenCalled();
  drag(100, 228);
  await finished();
  expect(reload).toHaveBeenCalledTimes(1);
});

it('u običnoj kartici preglednika ostavlja izvorne geste', () => {
  Reflect.deleteProperty(navigator, 'standalone');
  render(<RefreshButton home reload={reload} />);
  resume();
  fireEvent.touchStart(document.body, { touches: [{ clientX: 100, clientY: 100 }] });
  fireEvent.touchMove(document.body, { touches: [{ clientX: 100, clientY: 250 }] });
  fireEvent.touchEnd(document.body);
  expect(request).not.toHaveBeenCalled();
  expect(button()).toBeEnabled();
});

it.each(['/autori/prijava', '/owner/edit/example', '/admin', '/reset-password'])('bez gumba u obrascu %s', path => {
  render(<MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <ContentRefresh />
  </MemoryRouter>);
  expect(screen.queryByRole('button', { name: /Osvježi sadržaj/ })).toBeNull();
});
