import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TripPlan } from './TripPlan';

function SearchParams() {
  return <span data-testid="query">{useLocation().search}</span>;
}

function showRoute(query = '') {
  render(
    <MemoryRouter
      initialEntries={['/otkrice/put-do-udina' + query]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <TripPlan variant="route" />
      <SearchParams />
    </MemoryRouter>,
  );
}

function directions() {
  const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'Otvori rutu' });
  return new URL(link.href).searchParams;
}

describe('Sastavljanje izleta', () => {
  it('počinje u Zadru, uključuje sve četiri stanice i zasebne poveznice', () => {
    showRoute();
    expect(directions().get('origin')).toBe('Zadar, Hrvatska');
    expect(directions().get('waypoints')?.split('|')).toHaveLength(3);
    expect(directions().get('destination')).toMatch(/IperTosano/);
    expect(screen.getAllByRole('link', { name: /Italia/ })).toHaveLength(4);
  });

  it('vraća odabrane stanice iz poveznice, mijenja odredište i čuva ostale parametre', () => {
    showRoute('?ref=abc&stanice=13');
    expect(directions().get('waypoints')).toMatch(/Witor/);
    expect(directions().get('destination')).toMatch(/Tenuta Stella/);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tenuta Stella' }));
    expect(directions().has('waypoints')).toBe(false);
    expect(directions().get('destination')).toMatch(/Witor/);
    fireEvent.click(screen.getByRole('checkbox', { name: /Witor/ }));
    expect(screen.getByRole('button', { name: 'Otvori rutu' })).toBeDisabled();
    expect(screen.getByTestId('query')).toHaveTextContent('?ref=abc&stanice=0');
  });

  it('prazan odabir ostaje prazan nakon otvaranja dijeljene poveznice', () => {
    showRoute('?stanice=0');
    expect(screen.queryByRole('link', { name: 'Otvori rutu' })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /IperTosano/ }));
    expect(screen.getByTestId('query')).toHaveTextContent('?stanice=4');
  });
});

describe('Putni trošak po obitelji', () => {
  it('preračunava uštedu, gubitak i izjednačenje uz decimalni zarez', () => {
    render(<TripPlan variant="cost" />);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByLabelText(/Košarica u Zadru/)).toHaveValue('300');
    expect(screen.getByLabelText(/Ista u Italiji/)).toHaveValue('230');
    const result = screen.getByRole('status');
    expect(result).toHaveTextContent(/Ušteda po obitelji.*20,00 €/);
    fireEvent.change(screen.getByLabelText('Broj obitelji'), { target: { value: '1' } });
    expect(result).toHaveTextContent(/Dodatni trošak po obitelji.*30,00 €/);
    fireEvent.change(screen.getByLabelText(/Put u oba/), { target: { value: '70,00' } });
    expect(result).toHaveTextContent('Ukupni trošak je jednak');
    fireEvent.change(screen.getByLabelText(/Ista u Italiji/), { target: { value: '229,53' } });
    expect(result).toHaveTextContent('0,47 €');
  });

  it('sprječava nevaljane cijene i dijeljenje nulom', () => {
    render(<TripPlan variant="cost" />);
    fireEvent.change(screen.getByLabelText(/Put u oba/), { target: { value: '-3' } });
    expect(screen.getByRole('alert')).toHaveTextContent('nenegativne');
    fireEvent.change(screen.getByLabelText('Broj obitelji'), { target: { value: '0' } });
    expect(screen.getByRole('alert')).toHaveTextContent('broj obitelji');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
