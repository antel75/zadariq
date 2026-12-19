import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '@/contexts/LanguageContext';
import Marenda from '@/pages/Marenda';
import { assertLunchReview } from '../../../scripts/otkrica/review';
import { menuToday, publishedLunches, validLunch, type DailyLunch } from './dailyLunch';
import { lunches } from './marenda';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

const capo = lunches.find(p => p.slug === 'capo')!;
const sample: DailyLunch = {
  venue: 'capo', day: '2026-12-18', until: '14:00', checkedAt: '2026-12-18T08:15:00Z',
  source: 'https://www.facebook.com/100091227717782/posts/123456',
  dishes: [['Probno jelo', 9.5], ['Drugo jelo', null]],
};

describe('Samo provjerene dnevne ponude', () => {
  it('ne objavljuje bez odobrenja, odbija tuđe objave, komentare i dodatna polja', () => {
    expect(validLunch(sample)).toBe(true);
    expect(() => assertLunchReview([sample])).toThrow(/pregledana ponuda/);
    for (const change of [
      { venue: 'batak' }, { venue: 'pjat' }, { author: 'privatno' }, { until: '14:30' },
      { day: '2026-12-17' }, { checkedAt: '2026-12-18T08:15:00' }, { dishes: [['Kontakt 099 123 4567', 9]] },
      { dishes: [['Jelo', 0]] }, { source: 'https://www.facebook.com/groups/123/posts/456' },
      { source: sample.source + '?comment_id=1' }, { source: sample.source + '#comment' },
      { source: sample.source.replace('facebook.com','facebook.com.example.org') },
      { source: 'https://www.facebook.com/profile.php?id=123' },
    ]) expect(validLunch({ ...sample, ...change } as DailyLunch)).toBe(false);
  });

  it('provjerava sat posluživanja i promjenu dana po Zagrebu neovisno o zoni preglednika', () => {
    const active = (time: string) => menuToday(capo,new Date(time),[sample]);
    expect(active('2026-12-18T08:14:59Z')).toBeNull();
    expect(active('2026-12-18T08:15:00Z')?.time).toBe('09:15');
    expect(active('2026-12-18T13:00:00Z')).toBeNull();
    expect(menuToday(capo,new Date(sample.checkedAt),[sample,sample])).toBeNull();
    const bistro = lunches.find(p => p.slug === 'pjat')!;
    const summer = { ...sample, venue: bistro.slug, source:bistro.source, day:'2026-06-01',
      checkedAt:'2026-05-31T22:30:00Z', until:undefined };
    expect(menuToday(bistro,new Date('2026-06-01T12:59:59Z'),[summer])?.time).toBe('00:30');
    expect(menuToday(bistro,new Date('2026-06-01T13:00:00Z'),[summer])).toBeNull();
    expect(menuToday(bistro,new Date('2026-06-01T22:00:00Z'),[summer])).toBeNull();
  });

  it('provjerava dopuštenu objavu, lokaciju, satnicu i duplikate prije objave', () => {
    expect(() => assertLunchReview()).not.toThrow();
    const reel = { ...sample, venue:'heritage', source:'https://www.facebook.com/reel/1042860008881531/' };
    expect(validLunch(reel)).toBe(true);
    expect(validLunch({ ...reel, venue:'capos' })).toBe(false);
    expect(validLunch({ ...reel, source:reel.source+'?comment_id=1' })).toBe(false);
    expect(validLunch({ ...reel, source:'https://www.facebook.com/reel/12345/' })).toBe(false);
    expect(validLunch({ ...sample, venue:'capos', source:'https://www.facebook.com/61590322715450/' })).toBe(false);
    expect(validLunch({ ...sample, from:'14:00' })).toBe(false);
    expect(validLunch({ ...sample, from:'10:00' })).toBe(true);
    expect(validLunch({ ...sample, dishes:[['Riba',10],['Riba',12]] })).toBe(false);
  });

  it('prikazuje vikend ručkove samo na odgovarajući zagrebački datum', () => {
    const place = lunches.find(p=>p.slug==='story-vir')!;
    const meal: DailyLunch = {
      venue:place.slug, source:place.source, day:'2026-12-19', checkedAt:'2026-12-18T23:00:00Z',
      dishes:[['Peka',40]], familyBillDiscount:10,
      weekend:[{dish:'Peka',kind:'Obiteljski ručak',people:4,reservationRequired:true}],
    };
    expect(menuToday(place,new Date('2026-12-18T22:59:59Z'),[meal])).toBeNull();
    expect(menuToday(place,new Date(meal.checkedAt),[meal])?.familyBillDiscount).toBe(10);
    expect(menuToday(place,new Date('2026-12-19T23:00:00Z'),[meal])).toBeNull();
    expect(validLunch({...meal,day:'2026-12-20',checkedAt:'2026-12-20T08:00:00Z'})).toBe(true);
    expect(validLunch({...meal,day:'2026-12-21',checkedAt:'2026-12-21T08:00:00Z'})).toBe(false);
    expect(validLunch({...meal,familyBillDiscount:101})).toBe(false);
    expect(validLunch({...meal,weekend:[{dish:'Drugo',kind:'Pečenje'}]})).toBe(false);
    expect(validLunch({...meal,weekend:[{dish:'Peka',kind:'Pečenje',people:0}]})).toBe(false);
  });

  it('razdvaja cijenu po osobi, broj osoba, rezervaciju i obiteljski popust', () => {
    vi.useFakeTimers({toFake:['Date']});
    vi.setSystemTime(new Date('2026-12-20T11:00:00Z'));
    const place = lunches.find(p=>p.slug==='story-vir')!;
    const saved = publishedLunches.splice(0,publishedLunches.length,{
      venue:place.slug, source:place.source, day:'2026-12-20', checkedAt:'2026-12-20T08:00:00Z',
      dishes:[['Peka',18]], familyBillDiscount:10,
      weekend:[{dish:'Peka',kind:'Obiteljski ručak',people:4,perPerson:true,reservationRequired:true}],
    });
    try {
      render(<LanguageProvider><HelmetProvider><MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
        <Marenda />
      </MemoryRouter></HelmetProvider></LanguageProvider>);
      expect(screen.getByRole('heading',{name:'Marende i vikend ručkovi'})).toBeVisible();
      for (const text of ['Obiteljski ručak','Broj osoba · 4','Obvezna rezervacija','po osobi','Obiteljski popust · 10 % na ukupan račun'])
        expect(screen.getByText(text)).toBeVisible();
      fireEvent.click(screen.getByRole('button',{name:'Do 10 €'}));
      expect(screen.queryByText('Obiteljski ručak')).toBeNull();
    } finally { publishedLunches.splice(0,publishedLunches.length,...saved); }
  });

  afterEach(() => vi.useRealTimers());
  it('izdvaja današnju objavu, skriva jelo bez cijene pod filtrom i uklanja isteklo', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T11:00:00Z'));
    const saved = publishedLunches.splice(0, publishedLunches.length, sample);
    try {
      render(<LanguageProvider><HelmetProvider>
        <MemoryRouter initialEntries={['/marenda']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Marenda />
        </MemoryRouter>
      </HelmetProvider></LanguageProvider>);
      const card = within(screen.getAllByRole('article')[0]);
      expect(card.getByRole('heading', { name:'Capo Grill' })).toBeVisible();
      expect(card.getByText('Cijena na upit')).toBeVisible();
      expect(card.getByRole('link',{name:'Objava lokala'})).toHaveAttribute('href',sample.source);
      fireEvent.click(screen.getByRole('button',{name:'Do 10 €'}));
      expect(screen.queryByText('Drugo jelo')).toBeNull();
      expect(screen.getByText('Probno jelo')).toBeVisible();
      vi.setSystemTime(new Date('2026-12-18T13:00:00Z'));
      fireEvent.focus(window);
      expect(screen.queryByText('Probno jelo')).toBeNull();
      expect(screen.getAllByText('Iz redovnog jelovnika').length).toBeGreaterThan(0);
    } finally {
      publishedLunches.splice(0, publishedLunches.length, ...saved);
    }
  });
});
