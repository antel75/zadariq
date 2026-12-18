import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { featurePhoto, moderatePhoto, reviewList, type ReviewEntry } from '@/lib/photos/client';
import { zagrebDate } from '@/lib/radar/calendar';
import { PhotoReview } from './PhotoReview';

vi.mock('@/lib/photos/client', () => ({ reviewList:vi.fn(), featurePhoto:vi.fn(), moderatePhoto:vi.fn() }));
const work:ReviewEntry = {
  id:'prvi', status:'published', author:'Test Autor', title:'Galeb', story:'', portfolio:null,
  desktop:null, mobile:null, hasMobile:true, hasDesktop:false, publishedAt:'2020-12-01T00:00:00Z',
};
const selected = {...work,featuredMonth:zagrebDate().slice(0,7)};
beforeEach(()=>{ vi.resetAllMocks(); });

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
