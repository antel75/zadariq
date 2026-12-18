import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { featurePhoto, moderatePhoto, reviewList, type ReviewEntry } from '@/lib/photos/client';
import { zagrebDate } from '@/lib/radar/calendar';
import { PhotoReview } from './PhotoReview';

vi.mock('@/lib/photos/client', () => ({ reviewList:vi.fn(), featurePhoto:vi.fn(), moderatePhoto:vi.fn() }));
const work:ReviewEntry = {
  id:'prvi', status:'published', author:'Test Autor', title:'Galeb', story:'', portfolio:null,
  desktop:null, mobile:null, hasMobile:true, hasDesktop:false, publishedAt:'2020-12-01T00:00:00Z',
};
const selected = {...work,featuredMonth:zagrebDate().slice(0,7)};
const held:ReviewEntry = {...work,id:'ab123cd4-0000-4000-8000-012345678901',status:'pending',publishedAt:'',editorHold:'privacy'};
beforeEach(()=>{ vi.resetAllMocks(); });
afterEach(()=>{ vi.unstubAllGlobals(); });

it.each([
  ['privacy','Privatnost'], ['credit','Potpis autora'], ['quality','Kvaliteta fotografije'],
  ['rights','Prava na fotografiju'], ['links','Poveznice i kontakti'], ['other','Dodatna provjera'],
] as const)('za oznaku %s samo rad na čekanju prikazuje razlog i kratku referencu',async(editorHold,reason)=>{
  vi.mocked(reviewList).mockResolvedValue([
    {...held,editorHold}, {...held,id:'drugi',editorHold:null}, {...work,editorHold},
  ]);
  render(<PhotoReview/>);
  const note=await screen.findByRole('note');
  expect(within(note).getByText('Potrebna tvoja odluka')).toBeVisible();
  expect(within(note).getByText('ab123cd4')).toBeVisible();
  expect(note).toHaveTextContent(reason);
  expect(note).toHaveTextContent('Fotografija je na čekanju i neće se automatski objaviti.');
  expect(moderatePhoto).not.toHaveBeenCalled();
});

it('označeni rad i dalje traži pregled kadra, označavanje i potvrdu objave',async()=>{
  vi.stubGlobal('URL',class extends URL { static revokeObjectURL = vi.fn(); });
  vi.mocked(reviewList).mockResolvedValueOnce([{...held,mobile:'blob:preview'}]).mockResolvedValue([]);
  render(<PhotoReview/>);
  const approve=await screen.findByRole('button',{name:'Odobri za poklon tjedna'});
  const image=screen.getByRole('img');
  Object.defineProperties(image,{naturalWidth:{value:1440},naturalHeight:{value:3200}});
  fireEvent.load(image);
  expect(approve).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(approve).toBeEnabled();
  fireEvent.click(approve);
  expect(moderatePhoto).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Potvrdi objavu'}));
  expect(await screen.findByText(/Odobreno\./)).toBeVisible();
  expect(vi.mocked(moderatePhoto).mock.calls).toEqual([[held.id,'published',undefined]]);
});

it('urednik može odbiti označeni rad nakon potvrde',async()=>{
  vi.mocked(reviewList).mockResolvedValueOnce([held]).mockResolvedValue([]);
  render(<PhotoReview/>);
  fireEvent.click(await screen.findByRole('button',{name:'Odbij'}));
  expect(moderatePhoto).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Potvrdi odbijanje'}));
  expect(await screen.findByText('Fotografija je odbijena.')).toBeVisible();
  expect(vi.mocked(moderatePhoto).mock.calls).toEqual([[held.id,'withdrawn',undefined]]);
});

it('odabir i uklanjanje traže potvrdu te ne povlače rad iz galerije',async()=>{
  vi.mocked(reviewList).mockResolvedValueOnce([work]).mockResolvedValueOnce([selected]).mockResolvedValue([work]);
  render(<PhotoReview/>);
  const click=async (name:string)=>{
    const button=await screen.findByRole('button',{name});
    await act(async()=>{ fireEvent.click(button); });
  };
  await click('Izdvoji kao fotografa mjeseca');
  await click('Odustani');
  expect(featurePhoto).not.toHaveBeenCalled();
  await click('Izdvoji kao fotografa mjeseca');
  await click('Potvrdi izbor');
  expect(await screen.findByText('Fotograf mjeseca · Na naslovnici')).toBeVisible();
  await click('Ukloni izbor mjeseca');
  await click('Potvrdi uklanjanje isticanja');
  expect(await screen.findByText('Isticanje je uklonjeno.')).toBeVisible();
  expect(vi.mocked(featurePhoto).mock.calls).toEqual([[work.id,true],[work.id,false]]);
  expect(moderatePhoto).not.toHaveBeenCalled();
});

it('urednički, zakazani i neodobreni radovi ne ulaze u izbor',async()=>{
  vi.mocked(reviewList).mockResolvedValue([
    {...work,author:'ZadarIQ'}, {...work,id:'drugi',publishedAt:'2099-12-01T00:00:00Z'},
    {...work,id:'treci',status:'pending'},
  ]);
  render(<PhotoReview/>);
  expect(await screen.findByText('Čeka pregled')).toBeVisible();
  expect(screen.queryByRole('button',{name:/fotografa mjeseca/})).toBeNull();
});
