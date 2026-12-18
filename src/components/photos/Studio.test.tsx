import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Autori from '@/pages/Autori';
import * as compose from './compose';
import { availableFormats, frameBox, centered, makeWallpapers, renderFrame } from './compose';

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

it.each([
  [1439,3200,null],[1440,3200,'mobile'],[3840,2159,null],[3840,2160,'desktop'],
  [3840,3199,'desktop'],[3839,3200,'mobile'],[3840,3200,'both'],
])('za izvornik %d × %d nudi samo formate bez rastezanja', (naturalWidth,naturalHeight,expected)=>{
  expect(availableFormats({naturalWidth,naturalHeight} as HTMLImageElement)).toBe(expected);
});

it('ograničava povećanje pri izvornoj razlučivosti čak i kad je zatražen jači zum',()=>{
  expect(()=>frameBox({naturalWidth:3839,naturalHeight:3200} as HTMLImageElement,'desktop',1)).toThrow('3840 × 2160');
  expect(frameBox(image,'desktop',1)).toMatchObject({maxZoom:1.25,width:3840,height:2160});
  expect(frameBox(image,'desktop',2.5)).toEqual(frameBox(image,'desktop',1.25));
  expect(frameBox(image,'mobile',2.5).imageHeight).toBeLessThanOrEqual(image.naturalHeight);
});

it('ugrađuje vidljivi logo i ime unutar rubova u oba formata, s istim izrezom kao u pregledu',()=>{
  for(const format of ['mobile','desktop'] as const) {
    const drawImage=vi.fn();
    const fillText=vi.fn();
    const canvas={getContext:()=>({drawImage,fillText,fillRect:vi.fn()})} as unknown as HTMLCanvasElement;
    const crop = {...centered(),x:1,y:0,zoom:1.1};
    renderFrame(canvas,image,logo,'Probni autor',format,crop);
    expect([canvas.width,canvas.height]).toEqual(format==='mobile'?[1440,3200]:[3840,2160]);
    const [,left,top,sw,sh] = drawImage.mock.calls[0];
    expect(left+sw).toBeCloseTo(image.naturalWidth);
    expect(top).toBe(0);
    expect(sw).toBeGreaterThanOrEqual(canvas.width);
    expect(sh).toBeGreaterThanOrEqual(canvas.height);
    const [stamp,x,y,w,h]=drawImage.mock.calls[1];
    expect(stamp).toBe(logo);
    expect(x+w).toBeLessThan(canvas.width);
    expect(y+h).toBeLessThan(canvas.height);
    expect(fillText.mock.calls[0][0]).toBe('© Probni autor');
    renderFrame(canvas,image,logo,'Probni autor',format,crop,true);
    expect(drawImage.mock.calls[2].slice(0,5)).toEqual(drawImage.mock.calls[0].slice(0,5));
  }
});

it('odbija slanje ako se potpisana slika ne može komprimirati ispod ograničenja',async()=>{
  const context={drawImage:vi.fn(),fillText:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(cb=>cb({size:1_350_001,type:'image/jpeg'} as Blob));
  await expect(makeWallpapers(image,logo,'Autor',{mobile:centered(),desktop:centered()},'both')).rejects.toThrow('prevelika');
});

it('prikazuje budući datum objave po Zagrebu tek nakon uredničke odluke',async()=>{
  vi.spyOn(Date,'now').mockReturnValue(Date.parse('2026-12-20T22:59:59Z'));
  const entry={id:'example',title:'Kadar',status:'published',publishedAt:'2026-12-20T23:00:00Z'};
  api.getStudio.mockResolvedValueOnce({author:'Autor',username:'primjer',photos:[entry]});
  display();
  expect(await screen.findByText(/Objava zakazana za 21.*prosinca 2026/)).toBeVisible();
});

it('automatski nudi samo podržani uređaj i osvježava odabir kad autor promijeni izvornik',async()=>{
  api.getStudio.mockResolvedValueOnce({author:'Autor',username:'primjer',photos:[]});
  vi.spyOn(compose,'decodeImage')
    .mockResolvedValueOnce({naturalWidth:3840,naturalHeight:2160} as HTMLImageElement)
    .mockResolvedValueOnce({naturalWidth:1440,naturalHeight:3200} as HTMLImageElement);
  const context={drawImage:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  const selection={target:{files:[new File(['test'],'test.jpg')]}};
  display();
  fireEvent.change(await screen.findByLabelText('Odaberi sliku'),selection);
  const mobile=screen.getByRole('button',{name:'Mobitel 2K'});
  const desktop=screen.getByRole('button',{name:'Računalo 4K'});
  await waitFor(()=>expect(desktop).toHaveAttribute('aria-pressed','true'));
  expect(mobile).toBeDisabled();
  expect(screen.getByRole('button',{name:'Oba formata'})).toBeDisabled();
  expect(screen.queryByRole('slider')).toBeNull();
  fireEvent.change(screen.getByLabelText('Promijeni sliku'),selection);
  await waitFor(()=>expect(mobile).toHaveAttribute('aria-pressed','true'));
  expect(desktop).toBeDisabled();
  expect(screen.getByRole('button',{name:'Oba formata'})).toBeDisabled();
  expect(screen.queryByRole('slider')).toBeNull();
});

it.each(['mobile','desktop','both'] as const)('šalje odabrane pozadine uz potvrdu kadra, privolu i Instagram autora · %s',async(choice)=>{
  const data = {author:'Autor',username:'primjer',photos:[]};
  api.getStudio.mockResolvedValue(data);
  api.submitPhoto.mockResolvedValueOnce(true);
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
  vi.spyOn(compose,'decodeImage').mockResolvedValueOnce(image).mockResolvedValueOnce(logo);
  const context={drawImage:vi.fn(),fillText:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  const sizes:number[][]=[];
  vi.spyOn(HTMLCanvasElement.prototype,'toBlob').mockImplementation(function(this:HTMLCanvasElement,cb){
    sizes.push([this.width,this.height]);
    cb(new Blob(['test'],{type:'image/jpeg'}));
  });
  display();
  fireEvent.change(await screen.findByLabelText('Odaberi sliku'), {target:{files:[new File(['test'],'test.jpg')]}});
  const button=(name:string)=>screen.getByRole('button',{name});
  await waitFor(()=>expect(button('Oba formata')).toHaveAttribute('aria-pressed','true'));
  if(choice!=='both') fireEvent.click(button(choice==='desktop'?'Računalo 4K':'Mobitel 2K'));
  const first = choice==='desktop'?'Potvrdi kadar za računalo':'Potvrdi kadar za mobitel';
  expect(button(first)).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Dodaj logo'),{target:{files:[new File(['logo'],'logo.png')]}});
  await waitFor(()=>expect(button(first)).toBeEnabled());
  fireEvent.click(button(first));
  const consent=screen.getByRole('checkbox');
  if(choice==='both') {
    expect(consent).toBeDisabled();
    fireEvent.click(button('Potvrdi kadar za računalo'));
  }
  fireEvent.change(screen.getByLabelText('Naslov'),{target:{value:'More'}});
  const portfolio=screen.getByLabelText('Tvoja javna poveznica',{exact:false});
  fireEvent.change(portfolio,{target:{value:'https://test:password@example.org'}});
  fireEvent.click(consent);
  expect(button('Pošalji na pregled')).toBeDisabled();
  fireEvent.change(portfolio,{target:{value:'@foto_primjer'}});
  expect(consent).not.toBeChecked();
  fireEvent.click(consent);
  fireEvent.click(button('Pošalji na pregled'));
  await waitFor(()=>expect(api.submitPhoto).toHaveBeenCalledTimes(1));
  const submitted=api.submitPhoto.mock.calls[0][0];
  expect(submitted).toMatchObject({consent:true,portfolio:'https://www.instagram.com/foto_primjer/',
    desktop:choice==='mobile'?null:expect.any(Blob),mobile:choice==='desktop'?null:expect.any(Blob)});
  expect(sizes).toEqual(choice==='both'?[[1440,3200],[3840,2160]]:choice==='mobile'?[[1440,3200]]:[[3840,2160]]);
});
