import { fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import type { PrintOffer } from '@/lib/photos/print';
import Pozadine from './Pozadine';

const mock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/photos/useWallpapers', () => ({ useWallpapers: mock }));

function show(offer?: PrintOffer, path = '/pozadine?id=more') {
  const gift = {
    author:'Probni autor', title:'Jutro & večer', id:'more', story:'', desktop:'/m.jpg', mobile:null,
    portfolio:'https://example.org/', publishedAt:'2026-12-17T15:00:00Z', printOffer:offer,
  };
  mock.mockReturnValue({ gift, shots:[gift,{...gift, title:'Riva',id:'riva',printOffer:null}] });
  render(<HelmetProvider>
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes><Route path="/pozadine" element={<Pozadine />} /></Routes>
    </MemoryRouter>
  </HelmetProvider>);
}

afterEach(() => vi.unstubAllGlobals());

it('adresu portfelja ne pretvara u ponudu ispisa', () => {
  show();
  expect(screen.getByRole('link',{name:'example.org'})).toBeVisible();
  expect(screen.queryByRole('complementary',{name:'Ispis fotografije'})).toBeNull();
});

it('otvara samo odobreni kanal i omogućuje kopiranje poruke bez slanja', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator',{ clipboard:{writeText} });
  const contact = '+12025550182';
  show({channel:'whatsapp', contact});
  const link = screen.getByRole('link',{name:'Želim ovu fotografiju na zidu'});
  expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/12025550182\?text=/);
  expect(link).toHaveAttribute('rel','noopener noreferrer');
  expect(screen.getByText(/^Otvara se WhatsApp/)).toBeVisible();
  expect(document.body).not.toHaveTextContent(contact);
  expect(writeText).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Kopiraj tekst upita'}));
  expect(await screen.findByText('Upit je kopiran')).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Jutro & večer'));
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('https://www.zadariq.city/pozadine?id=more'));
});

it('prikazuje ručni odabir teksta kad međuspremnik nije dostupan i uklanja ponudu pri promjeni rada', async () => {
  const contact = 'abc+ispis@example.org';
  show({channel:'email',contact});
  expect(screen.getByText(/^Otvara se aplikacija za e-poštu/)).toBeVisible();
  expect(document.body).not.toHaveTextContent(contact);
  fireEvent.click(screen.getByRole('button',{name:'Kopiraj tekst upita'}));
  const message = await screen.findByRole('textbox',{name:'Označi i kopiraj tekst upita'});
  expect(message).toHaveAttribute('readonly');
  expect((message as HTMLTextAreaElement).value).toContain('Jutro & večer');
  document.getElementById('zadar-na-ekranu').scrollIntoView = vi.fn();
  fireEvent.click(screen.getByRole('button',{name:/Riva/}));
  expect(screen.queryByRole('complementary',{name:'Ispis fotografije'})).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('izravna poveznica na nedostupan rad ne prikazuje ponudu za drugi rad', () => {
  show({channel:'webshop',contact:'https://shop.example.org/'},'/pozadine?id=nema');
  expect(screen.queryByRole('complementary',{name:'Ispis fotografije'})).toBeNull();
  expect(screen.getByText('Ta pozadina više nije dostupna.')).toBeVisible();
});
