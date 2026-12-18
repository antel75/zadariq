import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { PhotoInvite } from './PhotoInvite';

const gallery = vi.hoisted(() => vi.fn());
vi.mock('@/lib/photos/client', () => ({ getGallery: gallery }));

function show() {
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PhotoInvite />
    </MemoryRouter>,
  );
}

it('označava ilustraciju i vodi na ogledni prikaz dok nema fotografija', async () => {
  gallery.mockResolvedValueOnce([]);
  show();
  const link = await screen.findByRole('link', { name: /Prva kolekcija fotografija/ });
  expect(link).toHaveAttribute('href', '/pozadine');
  expect(link).toHaveTextContent('AI ilustracija');
  expect(link).toHaveTextContent('Isprobaj čuvar zaslona');
  expect(link).not.toHaveTextContent('©');
});

it('prikazuje autora na dostupnoj fotografiji i uklanja potpis ako se slika ne učita', async () => {
  gallery.mockResolvedValueOnce([
    { id: 'prazno', mobile: null, desktop: null },
    { id: 'foto-1', title: 'Riva', author: 'Probni autor', desktop: '/1.jpg', mobile: '/2.jpg' },
  ]);
  show();
  const link = await screen.findByRole('link', { name: /© Probni autor · Riva/ });
  expect(link).toHaveAttribute('href', '/pozadine?id=foto-1');
  expect(link).not.toHaveTextContent('AI ilustracija');
  expect(link.querySelector('source')).toHaveAttribute('srcset', '/2.jpg');
  expect(link.querySelector('img')).toHaveAttribute('src', '/1.jpg');
  fireEvent.error(link.querySelector('img')!);
  expect(link).toHaveAttribute('href', '/pozadine');
  expect(link).toHaveTextContent('AI ilustracija');
  expect(link).not.toHaveTextContent('Probni autor');
});
