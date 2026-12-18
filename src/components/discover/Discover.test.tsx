import { fireEvent, render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Discover from '@/pages/Discover';
import { featured } from '@/lib/discover/stories';
import { zagrebDate } from '@/lib/radar/calendar';
import type { GalleryEntry } from '@/lib/photos/client';

// Network-backed headlines have their own integration suite.
vi.mock('./Headlines', () => ({ default: () => null }));
const gallery = vi.hoisted(() => vi.fn());
vi.mock('@/lib/photos/client', () => ({ getGallery: gallery }));
vi.mock('@/lib/photos/collection', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/photos/collection')>(), launchPhotos:[],
}));

const gift: GalleryEntry = {
  id:'riva', title:'Na rivi', author:'Probni autor', desktop:'/1.jpg', mobile:'/2.jpg',
  story:'', publishedAt:new Date().toISOString(), portfolio:null,
};

function show(page = '/') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <HelmetProvider>
        <MemoryRouter initialEntries={[page]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Discover />} />
            <Route path="/otkrice/:slug" element={<Discover />} />
            <Route path="/spremljeno" element={<Discover />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('Otkrića u pregledniku', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn();
    gallery.mockResolvedValue([]);
  });

  it('nema praznog slajda ako nema darovane pozadine', async () => {
    show();
    expect(await screen.findByRole('link', {name:'Istraži rutu'})).toBeVisible();
    expect(screen.getAllByRole('button', {name:/^Prikaži · /})).toHaveLength(featured.length);
  });

  it('stavlja poklon na prvo mjesto i zadržava otkrića dostupna strelicama i dodirom', async () => {
    gallery.mockResolvedValue([gift]);
    show();
    const carousel = screen.getByRole('region', {name:'Izdvojena otkrića'});
    const hit = within(carousel);
    expect(await hit.findByRole('heading', {name:gift.title})).toBeVisible();
    expect(screen.queryByText('Fotograf mjeseca')).toBeNull();
    expect(hit.getAllByRole('button', {name:/^Prikaži · /})).toHaveLength(featured.length + 1);
    expect(hit.getByRole('button', {name:/^Prikaži · Pozadina/})).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading',{name:featured[0].title,level:3})).toBeVisible();
    fireEvent.click(hit.getByRole('button', {name:'Sljedeće otkriće'}));
    expect(hit.getByRole('link',{name:'Istraži rutu'})).toHaveAttribute('href','/otkrice/put-do-udina');
    expect(screen.queryByRole('heading',{name:featured[0].title,level:3})).toBeNull();
    fireEvent.touchStart(carousel, {touches:[{clientX:12}]});
    fireEvent.touchEnd(carousel, {changedTouches:[{clientX:186}]});
    expect(hit.getByText('Poklon tjedna')).toBeVisible();
    fireEvent.click(hit.getByRole('button', {name:'Prethodno otkriće'}));
    expect(hit.getByRole('button', {name:'Prikaži · '+featured[featured.length - 1].title})).toHaveAttribute('aria-pressed','true');
  });

  it('samo urednički izbor mjeseca vodi u autorovu izložbu i ne zamjenjuje poklon tjedna', async () => {
    const featuredMonth = zagrebDate().slice(0,7);
    gallery.mockResolvedValue([
      {...gift,author:'ZadarIQ',title:'Protiv vjetra',featuredMonth},
      {...gift,id:'izbor',title:'Bonaca',author:'Novi autor',publishedAt:'2020-07-14T20:00:00Z',featuredMonth},
    ]);
    show();
    const invite = await screen.findByRole('link',{name:/Fotograf mjeseca.*Novi autor.*Bonaca.*Pogledaj izložbu/});
    expect(invite).toHaveAttribute('href','/autori/novi-autor');
    const hit = within(screen.getByRole('region',{name:'Izdvojena otkrića'}));
    expect(hit.getByRole('heading',{name:'Protiv vjetra'})).toBeVisible();
    expect(hit.queryByText('Fotograf mjeseca')).toBeNull();
    fireEvent.click(hit.getByRole('button',{name:'Sljedeće otkriće'}));
    expect(invite).toBeVisible();
  });

  it('na naslovnici ne prikazuje staru ni buduću mjesečnu pozivnicu', async () => {
    gallery.mockResolvedValue([
      {...gift,featuredMonth:'2020-01'},
      {...gift,id:'sutra',publishedAt:'2099-12-01T10:00:00Z',featuredMonth:zagrebDate().slice(0,7)},
    ]);
    show();
    expect(await screen.findByRole('heading',{name:gift.title})).toBeVisible();
    expect(screen.queryByText('Fotograf mjeseca')).toBeNull();
  });

  it('uklanja neispravan format, a kada nema druge pozadine prikazuje priču', async () => {
    gallery.mockResolvedValue([gift]);
    show();
    const carousel = screen.getByRole('region', {name:'Izdvojena otkrića'});
    await screen.findByText('Poklon tjedna');
    fireEvent.error(carousel.querySelector('img'));
    expect(screen.queryByRole('button',{name:/Preuzmi za računalo/})).toBeNull();
    expect(screen.getByRole('button',{name:/Preuzmi za mobitel/})).toBeVisible();
    fireEvent.error(carousel.querySelector('img'));
    expect(screen.getByRole('link',{name:'Istraži rutu'})).toBeVisible();
    expect(screen.queryByText('Poklon tjedna')).toBeNull();
  });

  it('filtrira naslovnicu i uklanja spremljenu priču', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Dom i gradnja' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    fireEvent.click(within(screen.getByRole('article')).getByRole('button', { name: /Spremi/ }));
    fireEvent.click(screen.getByRole('link', { name: 'Spremljeno (1)' }));
    expect(screen.getByRole('heading', { name: /Isto ljepilo/ })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Ukloni iz spremljenih/ }));
    expect(screen.getByText('Još nema spremljenih otkrića')).toBeVisible();
  });

  it('čuva korisnikov odabir stanica u spremljenom izletu', () => {
    show('/otkrice/put-do-udina');
    fireEvent.click(screen.getByRole('button', { name: /Spremi · Po čokoladu/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fratelli Russian' }));
    fireEvent.click(screen.getByRole('link', { name: 'Spremljeno (1)' }));
    expect(screen.getByRole('link', { name: /Po čokoladu i vino/ })).toHaveAttribute(
      'href',
      '/otkrice/put-do-udina?stanice=134',
    );
  });

  it('otvara nacrt, a dojava se ne šalje iz aplikacije', () => {
    show();
    fireEvent.click(screen.getAllByRole('button', { name: 'Dojavi otkriće' })[0]);
    const modal = within(screen.getByRole('dialog'));
    expect(modal.getByRole('button', { name: 'Pripremi dojavu' })).toBeDisabled();
    fireEvent.change(modal.getByLabelText('Naziv otkrića'), { target: { value: 'Nova kava' } });
    fireEvent.change(modal.getByLabelText('Gdje?'), { target: { value: 'Zadar' } });
    fireEvent.change(modal.getByLabelText('Zašto vrijedi?'), { target: { value: 'Test & provjera' } });
    fireEvent.click(modal.getByRole('button', { name: 'Pripremi dojavu' }));
    const mail = new URL(modal.getByRole<HTMLAnchorElement>('link', { name: 'Otvori e-poštu' }).href);
    expect(mail.protocol).toEqual('mailto:');
    expect(mail.searchParams.get('body')).toContain('Test & provjera');
  });
});
