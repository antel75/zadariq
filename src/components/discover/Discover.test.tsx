import { fireEvent, render, screen, within } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Discover from '@/pages/Discover';

// Network-backed headlines have their own integration suite.
vi.mock('./Headlines', () => ({ default: () => null }));

function show(page = '/') {
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[page]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<Discover />} />
          <Route path="/otkrice/:slug" element={<Discover />} />
          <Route path="/spremljeno" element={<Discover />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('Otkrića u pregledniku', () => {
  beforeEach(() => {
    localStorage.clear();
    window.scrollTo = vi.fn();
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
