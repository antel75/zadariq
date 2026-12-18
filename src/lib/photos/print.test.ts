import { describe, expect, it } from 'vitest';
import { normalizePrintContact, printInquiry, printMessage } from './print';

const shot = { id:'primjer-7', title:'Jutro & večer? Čaša + oblak #3 — 100%' };
const url = 'https://www.zadariq.city/pozadine?id=primjer-7';
const shop = 'https://shop.example.org/ispis/3?okvir=30%20cm&vrsta=mat#opcije';

describe('Kontakt za ispis', () => {
  it('normalizira međunarodni broj i odbija neispravan kontakt ili suvišne primatelje', () => {
    expect(normalizePrintContact('whatsapp',' +1 (202) 555-0182 ')).toBe('+12025550182');
    expect(normalizePrintContact('whatsapp','12345678')).toBe('+12345678');
    expect(normalizePrintContact('whatsapp','+123456789012345')).toBe('+123456789012345');
    for (const bad of ['', '+0012345678', '098765432', '+1234567', '+1234567890123456', '+12025550182\n', '1234+5678',
      '+12025550182?text=A', '+12025550182,+12025550183', 'wa.me/12025550182']) {
      expect(normalizePrintContact('whatsapp',bad)).toBeNull();
    }
  });

  it('prihvaća ASCII adresu s oznakom plus i sprječava dodavanje zaglavlja', () => {
    expect(normalizePrintContact('email',' Foto.Lab+ispis-2_a@EXAMPLE.ORG ')).toBe('Foto.Lab+ispis-2_a@example.org');
    for (const bad of ['a@example.org\n', 'a@example.org\r\nbcc:b@example.org', 'a@example.org?cc=b@example.org',
      'f%0A@primjer.hr','a+b@e@example.org','željko@example.org','test@localhost','a@b..org', 'a@-b.org',
      '.a@example.org','b.@example.org','a..b@example.org','_@a.13','x'.repeat(65)+'@example.org',
      'a@' + ('example.'.repeat(32)) + 'org']) {
      expect(normalizePrintContact('email',bad)).toBeNull();
    }
  });

  it('zadržava parametre autorove web trgovine bez dodavanja podataka o posjetitelju', () => {
    expect(normalizePrintContact('webshop','https://SHOP.example.org')).toBe('https://shop.example.org/');
    expect(printInquiry({...shot,printOffer:{channel:'webshop',contact:shop}})?.href).toBe(shop);
    for (const bad of ['javascript:1', 'mailto:test@example.org', 'http://example.org','https:///example.org', 'https://example.org:8080',
      'https://@example.org', 'https://a:b@example.org', 'https://localhost','https://127.0.0.1/','https://ex.org/%X1',
      'https://ex.org/%0a', 'https://ex.org/\\ab', 'https://ex.org/a b','https://ex.org/'+'x'.repeat(300)]) {
      expect(normalizePrintContact('webshop',bad)).toBeNull();
    }
  });

  it('priprema WhatsApp upit za konkretnu fotografiju s trajnom javnom poveznicom', () => {
    const inquiry = printInquiry({...shot,printOffer:{channel:'whatsapp',contact:'+12025550182'}});
    const target = new URL(inquiry.href);
    expect(target.origin + target.pathname).toBe('https://wa.me/12025550182');
    expect([...target.searchParams.keys()]).toEqual(['text']);
    expect(target.searchParams.get('text')).toBe(printMessage(shot.title,url));
    expect(inquiry.message).toContain(shot.title);
    expect(inquiry.message).toContain(url);
    expect(inquiry.message).toMatch(/dimenzije.*košta ispis/);
    expect(printMessage('')).not.toContain('http');
  });

  it('kodira naslov i tijelo e-pošte i ne propušta novu adresu iz naslova', () => {
    const contact = 'Foto+kopija@example.org';
    const inquiry = printInquiry({...shot,id:'protiv-vjetra',title:shot.title+'\r\n&bcc=x@example.org',
      printOffer:{channel:'email',contact}});
    const mail = new URL(inquiry.href);
    expect(mail.protocol).toBe('mailto:');
    expect(decodeURIComponent(mail.pathname)).toBe(contact);
    expect([...mail.searchParams.keys()]).toEqual(['subject','body']);
    expect(mail.searchParams.get('subject')).toContain(shot.title);
    expect(mail.searchParams.get('subject')).not.toMatch(/[\r\n]/);
    expect(mail.searchParams.get('body')).toContain('https://www.zadariq.city/pozadine/protiv-vjetra');
    expect(mail.searchParams.get('body').replace(/\r\n/g,'\n')).toBe(inquiry.message);
  });

  it('bez valjane izričite ponude nema poveznice', () => {
    expect(printInquiry(shot)).toBeNull();
    expect(printInquiry({...shot,printOffer:null})).toBeNull();
    expect(printInquiry({...shot,printOffer:{channel:'webshop',contact:'javascript:123'}})).toBeNull();
    expect(printInquiry({...shot,printOffer:{channel:'email',contact:''}})).toBeNull();
  });
});
