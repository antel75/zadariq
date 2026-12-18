import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Autori from '@/pages/Autori';
import * as compose from './compose';
import { availableFormats, frameBox, centered, makeWallpapers, renderFrame } from './compose';

const api = vi.hoisted(() => ({
  getStudio:vi.fn(), savePrintProfile:vi.fn(), redeemInvite:vi.fn(), logoutStudio:vi.fn(), submitPhoto:vi.fn(), withdrawPhoto:vi.fn(),
}));
vi.mock('@/lib/photos/client',()=>api);

function display() {
  render(<HelmetProvider>
    <MemoryRouter initialEntries={['/autori']} future={{v7_startTransition:true,v7_relativeSplatPath:true}}>
      <Autori/>
    </MemoryRouter>
  </HelmetProvider>);
}
async function beginGift() {
  const consent=await screen.findByRole('checkbox');
  expect(consent).not.toBeChecked();
  expect(screen.queryByLabelText('Odaberi sliku')).toBeNull();
  fireEvent.click(consent);
  fireEvent.click(screen.getByRole('button',{name:'Nastavi do fotografije'}));
  return screen.findByLabelText('Odaberi sliku');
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
  expect(screen.getByText(/najmanje 10 znakova/)).toBeVisible();
  expect(screen.getByLabelText('Nova lozinka')).toHaveAttribute('minlength','10');
  expect(screen.getByLabelText('Ponovi lozinku')).toHaveAttribute('minlength','10');
  const pass='proba12345';
  fireEvent.change(screen.getByLabelText('Nova lozinka'),{target:{value:pass.slice(1)}});
  fireEvent.change(screen.getByLabelText('Ponovi lozinku'),{target:{value:pass.slice(1)}});
  fireEvent.click(screen.getByRole('button',{name:'Aktiviraj račun'}));
  expect(api.redeemInvite).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Nova lozinka'),{target:{value:pass}});
  fireEvent.change(screen.getByLabelText('Ponovi lozinku'),{target:{value:pass+'X'}});
  fireEvent.click(screen.getByRole('button',{name:'Aktiviraj račun'}));
  expect(api.redeemInvite).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Ponovi lozinku'),{target:{value:pass}});
  fireEvent.click(screen.getByRole('button',{name:'Aktiviraj račun'}));
  expect(api.redeemInvite).toHaveBeenCalledWith('probni-kod',pass);
  expect(await screen.findByText('primjer')).toBeVisible();
  expect(screen.queryByRole('button',{name:'Pošalji na pregled'})).toBeNull();
  expect(screen.getByText(/Hvala ti na pogledu/)).toBeVisible();
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  fireEvent.click(screen.getByRole('button',{name:'Nastavi do fotografije'}));
  expect(screen.queryByLabelText('Odaberi sliku')).toBeNull();
});

it('obrađuje pozivnicu otvorenu u već učitanoj kartici prijave',async()=>{
  api.getStudio.mockResolvedValueOnce(null);
  display();
  await screen.findByLabelText('Korisničko ime');
  expect(screen.getByLabelText('Lozinka')).toHaveAttribute('minlength','10');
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
  const context={drawImage:vi.fn(),fillRect:vi.fn(),fillText:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  const selection={target:{files:[new File(['test'],'test.jpg')]}};
  display();
  fireEvent.change(await beginGift(),selection);
  const mobile=await screen.findByRole('button',{name:'Mobitel 2K'});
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
  fireEvent.change(await beginGift(), {target:{files:[new File(['test'],'test.jpg')]}});
  const button=(name:string)=>screen.getByRole('button',{name});
  await waitFor(()=>expect(button('Oba formata')).toHaveAttribute('aria-pressed','true'));
  if(choice!=='both') fireEvent.click(button(choice==='desktop'?'Računalo 4K':'Mobitel 2K'));
  const first = choice==='desktop'?'Potvrdi kadar za računalo':'Potvrdi kadar za mobitel';
  expect(button(first)).toBeEnabled();
  fireEvent.click(button('Vlastiti logo'));
  expect(button(first)).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Dodaj logo'),{target:{files:[new File(['logo'],'logo.png')]}});
  await waitFor(()=>expect(button(first)).toBeEnabled());
  fireEvent.click(button(first));
  if(choice==='both') {
    expect(screen.queryByRole('button',{name:'Pošalji na pregled'})).toBeNull();
    fireEvent.click(button('Potvrdi kadar za računalo'));
  }
  fireEvent.change(screen.getByLabelText(/^Naslov/),{target:{value:'More'}});
  const portfolio=screen.getByLabelText('Tvoja javna poveznica',{exact:false});
  fireEvent.change(portfolio,{target:{value:'https://test:password@example.org'}});
  expect(button('Pošalji na pregled')).toBeDisabled();
  fireEvent.change(portfolio,{target:{value:'@foto_primjer'}});
  fireEvent.change(screen.getByLabelText(/^Priča iza fotografije/),{target:{value:'Jugo je na trenutak stalo.'}});
  fireEvent.click(screen.getByLabelText('Nudim profesionalni ispis ove fotografije'));
  fireEvent.click(button('Webshop'));
  const print=screen.getByLabelText(/^Poveznica za ispis/);
  expect(print).toHaveValue('');
  for (const value of ['javascript:123','@foto_primjer','https://127.0.0.1/','https://print.example.org/riva%XX']) {
    fireEvent.change(print,{target:{value}});
    expect(button('Pošalji na pregled')).toBeDisabled();
  }
  fireEvent.change(print,{target:{value:'https://print.example.org/riva'}});
  fireEvent.click(button('Pošalji na pregled'));
  await waitFor(()=>expect(api.submitPhoto).toHaveBeenCalledTimes(1));
  const submitted=api.submitPhoto.mock.calls[0][0];
  expect(submitted).toMatchObject({consent:true,portfolio:'https://www.instagram.com/foto_primjer/',printOffer:{channel:'webshop',contact:'https://print.example.org/riva'},story:'Jugo je na trenutak stalo.',
    desktop:choice==='mobile'?null:expect.any(Blob),mobile:choice==='desktop'?null:expect.any(Blob)});
  expect(sizes).toEqual(choice==='both'?[[1440,3200],[3840,2160]]:choice==='mobile'?[[1440,3200]]:[[3840,2160]]);
  await waitFor(()=>expect(screen.getByRole('checkbox')).not.toBeChecked());
});

it('nudi Filipov web i dopušta naslov uredništva, različit potpis i pomak okomitog izreza',async()=>{
  const data={author:'Filip Brala',username:'primjer',photos:[]};
  api.getStudio.mockResolvedValue(data);
  api.submitPhoto.mockResolvedValueOnce(true);
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
  vi.spyOn(compose,'decodeImage').mockResolvedValueOnce(image);
  const make=vi.spyOn(compose,'makeWallpapers').mockResolvedValue({mobile:new Blob(),desktop:new Blob()});
  const context={drawImage:vi.fn(),fillText:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  display();
  fireEvent.change(await beginGift(),{target:{files:[new File(['test'],'probe.jpg')]}});
  const frame=await screen.findByRole('group',{name:'Položaj kadra za mobitel'});
  fireEvent.keyDown(frame,{key:'ArrowRight'});
  const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}));
  click('Rukopisni');
  click('Potvrdi kadar za mobitel');
  click('Već je potpisana');
  click('Potvrdi kadar za računalo');
  expect(screen.getByLabelText(/^Naslov/)).not.toBeRequired();
  expect(screen.getByLabelText(/^Tvoja javna/)).toHaveValue('https://www.filipbrala.com/');
  click('Pošalji na pregled');
  await waitFor(()=>expect(api.submitPhoto).toHaveBeenCalledTimes(1));
  expect(api.submitPhoto.mock.calls[0][0]).toMatchObject({title:'',consent:true,portfolio:'https://www.filipbrala.com/',printOffer:null});
  expect(make.mock.calls[0][3].mobile.x).toBeGreaterThan(.5);
  expect(make.mock.calls[0][5]).toEqual({mobile:'script',desktop:'existing'});
});

it('u ateljeu zbraja potvrđena preuzimanja odvojeno po uređajima, bez radova na čekanju',async()=>{
  const photo={status:'published',title:'Jugo',publishedAt:'2025-12-01T10:00:00Z',downloads:{desktop:12,mobile:17}};
  api.getStudio.mockResolvedValueOnce({author:'Autor',username:'primjer',photos:[
    {...photo,id:'first'},{...photo,id:'second',status:'withdrawn'},{...photo,id:'later',status:'pending'},
  ]});
  display();
  const panel=await screen.findByRole('region',{name:'Moja preuzimanja'});
  expect(panel.querySelectorAll('dd')).toHaveLength(3);
  expect(Array.from(panel.querySelectorAll('dd'),e=>e.textContent)).toEqual(['58','34','24']);
  expect(screen.getAllByText(/Mobitel 17 · Računalo 12/)).toHaveLength(2);
});

it('čuva privatne kontakte na profilu i omogućuje uklanjanje',async()=>{
  const profile={whatsapp:'+12025550182',email:'studio+ispis@example.org',webshop:''};
  api.getStudio.mockResolvedValue({author:'Autor',username:'primjer',photos:[]});
  api.savePrintProfile.mockImplementation(async value=>value);
  display();
  fireEvent.click(await screen.findByText('Kontakti za ispis'));
  const phone=screen.getByLabelText('Profil · Broj za WhatsApp');
  const save=screen.getByRole('button',{name:'Spremi kontakte'});
  fireEvent.change(phone,{target:{value:'091'}});
  expect(save).toBeDisabled();
  fireEvent.change(phone,{target:{value:'+1 (202) 555-0182'}});
  fireEvent.change(screen.getByLabelText('Profil · E-mail za upite'),{target:{value:'studio+ispis@EXAMPLE.ORG'}});
  fireEvent.click(save);
  await waitFor(()=>expect(phone).toHaveValue(profile.whatsapp));
  expect(api.savePrintProfile).toHaveBeenCalledWith(profile);
  fireEvent.change(phone,{target:{value:''}});
  fireEvent.click(save);
  await waitFor(()=>expect(api.savePrintProfile).toHaveBeenLastCalledWith({...profile,whatsapp:''}));
  expect(api.submitPhoto).not.toHaveBeenCalled();
});

it('nudi spremljeni broj samo nakon odabira ispisa i šalje samo jedan kontakt',async()=>{
  const profile={whatsapp:'+12025550182',email:'',webshop:'https://print.example.org/riva'};
  api.getStudio.mockResolvedValue({author:'Autor',username:'primjer',photos:[],printProfile:profile});
  api.savePrintProfile.mockImplementation(async value=>value);
  api.submitPhoto.mockResolvedValueOnce(true);
  vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
  vi.spyOn(compose,'decodeImage').mockResolvedValueOnce(image);
  vi.spyOn(compose,'makeWallpapers').mockResolvedValue({mobile:new Blob(),desktop:new Blob()});
  const context={drawImage:vi.fn(),fillText:vi.fn(),fillRect:vi.fn()};
  vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  display();
  fireEvent.change(await beginGift(),{target:{files:[new File(['test'],'probe.jpg')]}});
  const click=async(name:string)=>{
    const button=await screen.findByRole('button',{name});
    await act(async()=>{fireEvent.click(button);});
  };
  await click('Potvrdi kadar za mobitel');
  await click('Potvrdi kadar za računalo');
  const option=screen.getByLabelText('Nudim profesionalni ispis ove fotografije');
  expect(option).not.toBeChecked();
  expect(screen.queryByLabelText('Broj za WhatsApp')).toBeNull();
  fireEvent.click(option);
  expect(screen.getByLabelText('Broj za WhatsApp')).toHaveValue(profile.whatsapp);
  await click('E-mail');
  expect(screen.getByRole('button',{name:'Pošalji na pregled'})).toBeDisabled();
  fireEvent.change(screen.getByLabelText('E-mail za upite'),{target:{value:'ispis@example.org'}});
  await click('Spremi u profil za sljedeći put');
  await screen.findByText(/Kontakt je spremljen/);
  expect(api.savePrintProfile).toHaveBeenCalledWith({...profile,email:'ispis@example.org'});
  await click('Pošalji na pregled');
  await waitFor(()=>expect(api.submitPhoto).toHaveBeenCalledOnce());
  const item=api.submitPhoto.mock.calls[0][0];
  expect(item.printOffer).toEqual({channel:'email',contact:'ispis@example.org'});
  expect(item).not.toHaveProperty('printProfile');
  expect(JSON.stringify(item)).not.toContain(profile.whatsapp);
});
