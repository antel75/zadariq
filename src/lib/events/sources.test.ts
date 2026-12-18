import { describe, expect, it } from 'vitest';
import { inspect, sources, compare } from '../../../scripts/otkrica/dogadanja.mjs';

describe('Usporedba javnih programa bez mreže i upisa', () => {
  it('prepoznaje promjenu termina i novu najavu, bez izvršavanja sadržaja stranice', () => {
    const source = sources.find(item => item.id === 'tz');
    const card = (name: string, url: string, date: string) =>
      '<article class="group"><a href="' + url + '"><h3>' + name + '</h3></a>' +
      '<span><i class="icon-calendar"></i>' + date + '</span>' +
      '<span><i class="icon-clock"></i>20:00 – 21:00</span></article>';
    const html = '<script>document.body.innerHTML=""</script>' +
      card('Zbor', '/hr/dogadaji/zbor', '19. XII. 2026.') +
      card('Premijera', 'javascript:void(0)', '19. 12. 26. – 20. 12. 26.') +
      card('Nepoznato', '', '31. II. 2027.');
    const { entries, invalid } = inspect(source, html);
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({ title: 'Premijera', url: null, start: '2026-12-19', end: '2026-12-20' });
    expect(invalid).toBe(1);
    const previous = [{ id: 'primjer', region: 'zadar', url: entries[0].url, start: '2026-12-17', title: 'Zbor' }];
    const changes = compare(source, entries, previous, '2026-12-18');
    expect(changes.map(r => r.issue)).toEqual(['USPOREDI TERMIN', 'PREGLEDAJ']);
    expect(previous[0].start).toBe('2026-12-17');
    expect(() => inspect(source, '<p>Privremeno nedostupno</p>')).toThrow();
  });

  it('razlikuje dvije predstave u istome danu i prijavljuje samo nestalu', () => {
    const source = sources.find(item => item.id === 'kuzd');
    const html = '<div class="programItem" id="item_100">' +
      '<a class="programThumblink" href="/hr/events/1/100/" title="Koncert"></a>' +
      '<time class="programDatum">3. I. 2027.</time><span class="programVrijeme">12:00</span></div>';
    const { entries } = inspect(source, html);
    const previous = ['10:00', '12:00'].map(time => ({
      id: time, time, region: 'zadar', url: entries[0].url, start: '2027-01-03', title: 'Koncert',
    }));
    expect(compare(source, entries, previous, '2026-12-18')).toMatchObject([
      { issue: 'NEMA NA POPISU', entry: { time: '10:00' } },
    ]);
  });
});
