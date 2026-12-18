import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Autori from '@/pages/Autori';
import { frameBox, centered, makeSignedPair, renderFrame } from './compose';

const api = vi.hoisted(() => ({
  getStudio:vi.fn(), redeemInvite:vi.fn(), logoutStudio:vi.fn(), submitPhoto:vi.fn(), withdrawPhoto:vi.fn(),
}));
vi.mock('@/lib/photos/client',()=>api);

function display() {
  render(<HelmetProvider>
    <MemoryRouter initialEntries={['/autori']} future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
      <Autori/>
    </MemoryRouter>
  </HelmetProvider>);
}
afterEach(()=>{
  vi.restoreAllMocks();
  vi.clearAllMocks();
  window.history.replaceState(null,'','/');
});

it('uklanja pozivnicu iz adrese i čeka dvije jednake lozinke prije aktivacije', async()=>{
  window.history.replaceState(null,'','/autori#poziv=probni-kod');
  api.getStudio.mockResolvedValueOnce(null);
  api.redeemInvite.mockResolvedValueOnce({author:'Probni autor',username:'primjer',photos:[]});
  display();
  const code=await screen.findByLabelText('Jednokratni kod');
  expect(code).toHaveValue('probni-kod');
  expect(window.location.hash).toBe('');
  const pass='samo za probu 123';
  fireEvent.change(screen.getByLabelText('Nova lozinka'),{target:{value:pass}});
  fireEvent.change(screen.getByLabelText('Ponovi lozinku'),{target:{value:pass+'X'}});
  fireEvent.click(screen.getByRole('button',{name:'Aktiviraj račun'}));
  expect(api.redeemInvite).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Ponovi lozinku'),{target:{value:pass}});
  fireEvent.click(screen.getByRole('button',{name:'Aktiviraj račun'}));
  expect(api.redeemInvite).toHaveBeenCalledWith('probni-kod',pass);
  expect(await screen.findByText('primjer')).toBeVisible();
  expect(screen.getByRole('button',{name:'Pošalji na pregled'})).toBeDisabled();
});

it('obrađuje pozivnicu otvorenu u već učitanoj kartici prijave',async()=>{
  api.getStudio.mockResolvedValueOnce(null);
  display();
  await screen.findByLabelText('Korisničko ime');
  window.history.replaceState(null,'','/autori#poziv=naknadna-pozivnica');
  fireEvent(window,new HashChangeEvent('hashchange'));
  expect(await screen.findByLabelText('Jednokratni kod')).toHaveValue('naknadna-pozivnica');
  expect(window.location.hash).toBe('');
});

it('traži potvrdu prije povlačenja već objavljene pozadine', async()=>{
  const entry={id:'example',title:'Kadar',status:'published'};
  const data={author:'Probni autor',username:'primjer',photos:[entry]};
  api.getStudio.mockResolvedValueOnce(data).mockResolvedValueOnce({...data,photos:[{...entry,status:'withdrawn'}]});
  display();
  fireEvent.click(await screen.findByRole('button',{name:'Povuci'}));
  expect(api.withdrawPhoto).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Da, povuci'}));
  await waitFor(()=>expect(screen.getByText('Povučeno')).toBeVisible());
  expect(api.withdrawPhoto).toHaveBeenCalledWith('example');
});

const image={naturalWidth:4800,naturalHeight:3600} as HTMLImageElement;
const logo={naturalWidth:520,naturalHeight:220} as HTMLImageElement;

it('ugrađuje logo i ime u oba formata, unutar rubova i bez rastezanja malih fotografija',()=>{
  const small=frameBox({naturalWidth:1000,naturalHeight:700} as HTMLImageElement,'desktop',1);
  expect(small.width).toBeLessThanOrEqual(1000);
  expect(small.height).toBeLessThanOrEqual(700);
  for(const format of ['mobile','desktop'] as const) {
    const drawImage=vi.fn();
    const fillText=vi.fn();
    const canvas={getContext:()=>({drawImage,fillText,fillRect:vi.fn()})} as unknown as HTMLCanvasElement;
    renderFrame(canvas,image,logo,'Probni autor',format,centered());
    expect([canvas.width,canvas.height]).toEqual(format==='mobile'?[1080,2340]:[1920,1080]);
    const [stamp,x,y,w,h]=drawImage.mock.calls[1];
    expect(stamp).toBe(logo);
    expect(x+w).toBeLessThan(canvas.width);
    expect(y+h).toBeLessThan(canvas.height);
    expect(fillText.mock.calls[0][0]).toBe('© Probni autor');
  }
});

it('odbija slanje ako se potpisana slika ne može komprimirati ispod ograničenja',async()=>{
  const context={drawImage:vi.fn(),fillText:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(cb=>cb({size:1_350_001,type:'image/jpeg'} as Blob));
  await expect(makeSignedPair(image,logo,'Autor',{mobile:centered(),desktop:centered()})).rejects.toThrow('prevelika');
});
