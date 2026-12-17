import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { PriceExplorer } from '@/components/discover/PriceExplorer';
import { compare, DEFAULT_EAN, findProducts, GLUE_EAN, loadTargets, parseCents, products, TARGET_KEY } from './prices';

describe('usporedba cjenika od 17. prosinca', () => {
  beforeEach(() => localStorage.removeItem(TARGET_KEY));

  it('provjerava jedinstvene barkodove EAN-13 i cijene u centima', () => {
    expect(new Set(products.map(row => row.ean)).size).toBe(976);
    for (const { ean, first, second } of products) {
      expect(ean).toMatch(/^\d{13}$/);
      expect([...ean].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10).toBe(0);
      expect([first, second].every(n => Number.isSafeInteger(n) && n > 0)).toBe(true);
    }
  });

  it('nalazi drugi naziv, dijakritike, model bez razmaka i barkod', () => {
    expect(findProducts('ljepilo cm16')[0]?.ean).toEqual(GLUE_EAN);
    expect(findProducts('cistac Rovus tepiha')[0]?.ean).toEqual('3858894405749');
    expect(findProducts('delonghi EC685R')[0]?.ean).toEqual('8004399331204');
    expect(findProducts(DEFAULT_EAN)).toHaveLength(1);
  });

  it('obračunava trošak puta jednom po trgovini i preokret cijene', () => {
    const cm = findProducts(GLUE_EAN)[0];
    expect(compare(cm, '40', '0', '0')).toEqual({ first: 60360, second: 70360, gap: 10000 });
    expect(compare(cm, '40', '100', '0')?.gap).toEqual(0);
    expect(compare(cm, '40', '123,55', '13.50')).toEqual({ first: 72715, second: 71710, gap: 1005 });
    expect(compare(cm, '0', '0', '0')).toBeNull();
    expect(compare(cm, '1.1', '0', '0')).toBeNull();
    expect(compare(cm, '25', '0', '-1')).toBeNull();
    expect(parseCents('1,223')).toBeNull();
  });

  it('zanemaruje oštećene ili nepostojeće željene cijene', () => {
    localStorage.setItem(TARGET_KEY, '{');
    expect(loadTargets()).toEqual({});
    localStorage.setItem(TARGET_KEY, JSON.stringify({ [GLUE_EAN]: 1200, [DEFAULT_EAN]: -1, other: 300 }));
    expect(loadTargets()).toEqual({ [GLUE_EAN]: 1200 });
  });

  it('otvara konkretan artikl iz poveznice, sprema i uklanja ciljnu cijenu', () => {
    render(<MemoryRouter initialEntries={['/cijene?ean=' + GLUE_EAN]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PriceExplorer/>
    </MemoryRouter>);
    expect(screen.getByRole('heading', { name: /Ceresit/ })).toBeVisible();
    expect(screen.getByLabelText(/Broj vreća/)).toHaveValue('40');
    fireEvent.change(screen.getByLabelText(/Moja željena/), { target: { value: '14,05' } });
    fireEvent.click(screen.getByText('Spremi'));
    expect(loadTargets()[GLUE_EAN]).toBe(1405);
    fireEvent.click(screen.getByText('Moje cijene (1)'));
    fireEvent.click(screen.getByLabelText(/Ukloni željenu/));
    expect(loadTargets()).toEqual({});
    fireEvent.click(screen.getByText('Svi artikli'));
    const input = screen.getByLabelText(/Traži naziv/);
    fireEvent.change(input, { target: { value: DEFAULT_EAN } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('heading', { name: /Lavazza/ })).toBeVisible();
    expect(screen.getByLabelText('Količina')).toHaveValue('1');
  });
});
