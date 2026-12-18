import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DownloadButton } from './Wallpapers';

const src='/api/photos?action=image&id=test&format=mobile';
const receipt='a'.repeat(64);
const shot={id:'test',title:'Jugo',story:'',author:'Autor',portfolio:null,mobile:src,desktop:null,publishedAt:'2026-01-01'};
const jpeg=()=>new Response('sample',{headers:{'Content-Type':'image/jpeg','X-Photo-Receipt':receipt}});
function setup(source=src, width=1440) {
  const fetch=vi.fn();
  vi.stubGlobal('fetch',fetch);
  vi.stubGlobal('Image',class { naturalWidth=width; naturalHeight=3200; decode=async()=>{}; });
  vi.stubGlobal('URL',{createObjectURL:()=> 'blob:example', revokeObjectURL:vi.fn()});
  const save=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  render(<DownloadButton shot={{...shot,mobile:source}} format="mobile"/>);
  const button=screen.getByRole('button',{name:/Preuzmi za mobitel/});
  return {fetch,save,click:()=>fireEvent.click(button)};
}
afterEach(()=>{
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('evidentira samo provjereni JPG nakon predaje pregledniku, bez kolačića',async()=>{
  const {fetch,save,click}=setup();
  fetch.mockResolvedValueOnce(jpeg()).mockRejectedValueOnce(Error('offline'));
  expect(fetch).not.toHaveBeenCalled();
  click();
  await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(2));
  expect(fetch.mock.calls[0][0]).toBe(src.replace('action=image','action=download'));
  expect(fetch.mock.calls[1]).toEqual(['/api/photos?action=downloaded',expect.objectContaining({
    credentials:'omit',method:'POST',body:JSON.stringify({receipt}),
  })]);
  expect(save.mock.invocationCallOrder[0]).toBeLessThan(fetch.mock.invocationCallOrder[1]);
  expect(screen.queryByRole('alert')).toBeNull();
});
it('pri nedostupnom brojaču i dalje preuzima sliku bez potvrde',async()=>{
  const {fetch,save,click}=setup();
  fetch.mockResolvedValueOnce(new Response('',{status:503})).mockResolvedValueOnce(jpeg());
  click();
  await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
  expect(fetch.mock.calls.map(call=>call[0])).toEqual([src.replace('action=image','action=download'),src]);
});
it('ne broji datoteku pogrešne veličine',async()=>{
  const {fetch,save,click}=setup(src,800);
  fetch.mockResolvedValueOnce(jpeg());
  click();
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});
it('statičke pozadine nemaju zahtjev za statistiku',async()=>{
  const {fetch,save,click}=setup('/pozadine/galeb.jpg');
  fetch.mockResolvedValueOnce(jpeg());
  click();
  await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
  expect(fetch).toHaveBeenCalledTimes(1);
});
