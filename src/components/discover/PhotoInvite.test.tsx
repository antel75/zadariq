import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import type { GalleryEntry } from '@/lib/photos/client';
import { PhotoInvite } from './PhotoInvite';

const example: GalleryEntry = {
  id: 'primjer', title: 'Riva', author: 'Probni autor', desktop: '/1.jpg', mobile: '/2.jpg',
  story: '', publishedAt: '2026-12-18T12:00:00Z', portfolio: 'https://www.instagram.com/primjer/',
};

function show(changes: Partial<GalleryEntry> = {}, archive = false) {
  const onFailure = vi.fn();
  const { container } = render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PhotoInvite shot={{...example, ...changes}} archive={archive} onFailure={onFailure} />
    </MemoryRouter>,
  );
  return { container, onFailure };
}

it('nudi izravno preuzimanje potpisanih pozadina i poveznice na rad, autora i galeriju', () => {
  const { container } = show();
  expect(screen.getByText('Poklon tjedna')).toBeVisible();
  expect(screen.getByRole('link', {name:'Riva'})).toHaveAttribute('href','/pozadine?id=primjer');
  expect(screen.getByRole('link', {name:'Galerija'})).toHaveAttribute('href','/pozadine');
  const profile = screen.getByRole('link', {name:/Probni autor.*Instagram/});
  expect(profile).toHaveAttribute('href', example.portfolio);
  expect(profile).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByRole('button', {name:/Preuzmi za mobitel · 2K/})).toHaveAttribute('title', '1440 × 3200 px · JPG');
  expect(screen.getByRole('button', {name:/Preuzmi za računalo · 4K/})).toHaveAttribute('title', '3840 × 2160 px · JPG');
  expect(container.querySelector('source')).toBeNull();
  expect(container.querySelector('img')).toHaveAttribute('src', example.desktop);
  fireEvent.click(screen.getByRole('button', {name:'Podijeli · Riva'}));
  expect(decodeURIComponent(screen.getByRole('link', {name:/WhatsApp/}).getAttribute('href'))).toContain(
    'https://www.zadariq.city/pozadine?id=primjer',
  );
});

it('nudi samo darovani format i čuva potpis bez nesigurne poveznice', () => {
  const { container, onFailure } = show({desktop:null, portfolio:'javascript:alert(1)'});
  expect(screen.queryByRole('button', {name:/Preuzmi za računalo/})).toBeNull();
  expect(screen.getByRole('button', {name:/Preuzmi za mobitel/})).toBeVisible();
  expect(screen.getByText('© Probni autor')).toBeVisible();
  expect(screen.getByRole('link', {name:/Probni autor/})).toHaveAttribute('href','/autori/probni-autor');
  expect(container.querySelector('a[target="_blank"]')).toBeNull();
  const image = container.querySelector('img');
  expect(image).toHaveAttribute('src', example.mobile);
  fireEvent.error(image);
  expect(onFailure).toHaveBeenCalledWith(example.mobile);
});

it('stariju ilustraciju jasno označava kao rad iz zbirke', () => {
  show({illustration:true, author:'ZadarIQ', portfolio:null}, true);
  expect(screen.getByText('Iz zbirke')).toBeVisible();
  expect(screen.queryByText('Poklon tjedna')).toBeNull();
  expect(screen.getByText('ZadarIQ · ilustracija')).toBeVisible();
});
