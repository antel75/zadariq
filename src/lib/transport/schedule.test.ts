import { describe, expect, it } from 'vitest';
import { cityTime, holidayName, publicHoliday, trafficDay } from '@/lib/cityCalendar';
import { getParkingStatus, parkingAt, parkingRegime } from '@/data/parkingData';
import { busKeys, departuresFor } from '@/data/transport/city';
import { eligible, minutesUntil, nightBus, preko, scheduleOn, todayAndTomorrow, type RecordRow } from './schedule';

describe('Hrvatski kalendar u Zadru', () => {
  it('prepoznaje pokretne blagdane i odbacuje pogrešno zasijano Tijelovo', () => {
    expect(publicHoliday('2026-04-05')).toBe('Uskrs');
    expect(publicHoliday('2026-04-06')).toBe('Uskrsni ponedjeljak');
    expect(publicHoliday('2026-06-04')).toBe('Tijelovo');
    expect(publicHoliday('2027-05-27')).toBe('Tijelovo');
    expect(holidayName('2027-05-06', 'Tijelovo')).toBeUndefined();
    expect(trafficDay('2027-05-06')).toBe(4);
    expect(trafficDay('2027-05-27')).toBe(7);
    expect(trafficDay('2026-12-24', 'Posebni neradni dan')).toBe(7);
  });

  it('ne prenosi UTC datum u Zagreb nakon lokalne ponoći', () => {
    expect(cityTime(new Date('2026-12-31T23:03Z'))).toEqual({ day: '2027-01-01', hm: '00:03' });
    expect(cityTime(new Date('2026-08-31T22:00Z'))).toEqual({ day: '2026-09-01', hm: '00:00' });
  });
});

describe('Redovi vožnje', () => {
  const now = new Date('2026-12-18T21:15:00Z');
  const row: RecordRow = {
    id: 'test', type: 'catamaran', line_name: 'test', departure_time: '10:00:00', destination: 'Test',
    route: null, carrier: null, port_or_station: null, platform: null, days_of_week: [6],
    valid_from: '2026-12-19', valid_until: '2026-12-19', source: 'official', enabled: true, updated_at: '2026-12-15T12:00Z',
  };

  it('ograničava valjanost na datum putovanja i nedavno ažurirane službene podatke', () => {
    expect(eligible(row, '2026-12-19', now)).toBe(true);
    for (const change of [
      { valid_from: '2026-12-20' }, { valid_until: '2026-12-18' }, { valid_until: '2099-12-31' },
      { days_of_week: [5] }, { updated_at: '2026-03-08T15:00Z' }, { updated_at: '2026-12-21T15:00Z' },
      { enabled: false }, { departure_time: '24:00' }, { source: 'phone' as const },
    ]) {
      expect(eligible({ ...row, ...change }, '2026-12-19', now)).toBe(false);
    }
    const result = todayAndTomorrow(now, [row, { ...row, id: 'duplicate' }]);
    expect(result.todayRows.some(r => r.source === 'db')).toBe(false);
    expect(result.tomorrowRows.filter(r => r.source === 'db')).toHaveLength(1);
  });

  it('računa polazak preko ponoći iz sutrašnjeg rasporeda i izostavlja prošle polaske', () => {
    const result = todayAndTomorrow(now, []);
    expect(result.upcoming.find(r => r.source === 'preko')).toBeUndefined();
    expect(result.tomorrowRows.find(r => r.source === 'preko')?.departure_time).toBe('00:30');
    expect(minutesUntil(result.tomorrow, '00:30', now)).toBe(135);
    const later = todayAndTomorrow(new Date('2026-12-18T23:30Z'), []);
    expect(later.upcoming.find(r => r.source === 'preko')?.departure_time).toBe('05:00');
    expect(nightBus('2026-12-18')).toBe(false);
    expect(nightBus('2026-12-19')).toBe(true);
    expect(nightBus('2027-01-02')).toBe(false);
  });

  it('razdvaja promjene sata i izbjegava neodređeni sat', () => {
    expect(minutesUntil('2027-03-28', '02:30', now)).toBeNull();
    expect(minutesUntil('2027-10-31', '02:30', now)).toBeNull();
    expect(minutesUntil('2027-03-28', '03:30', new Date('2027-03-28T00:30Z'))).toBe(60);
    expect(minutesUntil('2027-10-31', '03:30', new Date('2027-10-30T23:30Z'))).toBe(180);
  });

  it('razlikuje četvrtak, nedjelju, Božić i zatvaranje godišnjeg reda plovidbe', () => {
    expect(preko('2026-12-24')[0].departure_time).toBe('05:00');
    expect(preko('2026-12-25')[0].departure_time).toBe('07:30');
    expect(preko('2026-12-26').some(r => ['00:30', '06:20', '16:40', '23:00'].includes(r.departure_time))).toBe(false);
    expect(preko('2026-12-27').filter(r => r.viaOsljak).map(r => r.departure_time)).toEqual(['09:30', '13:30']);
    expect(preko('2026-12-28').filter(r => r.viaOsljak).map(r => r.departure_time)).toEqual(['07:30', '14:45']);
    expect(preko('2027-01-01')).toEqual([]);
    expect(scheduleOn('2027-01-18', now, [])).toEqual([]);
  });

  it('odvaja radne dane, subotu te nedjelju i blagdan za 16 gradskih linija', () => {
    expect(busKeys).toHaveLength(16);
    for (const key of busKeys) {
      for (const dow of [1, 6, 7]) {
        const times = departuresFor(key, dow);
        expect(times).toEqual([...new Set(times)].sort());
        expect(times.every(t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))).toBe(true);
      }
    }
    expect(departuresFor('9A', 5)[0]).toBe('05:40');
    expect(departuresFor('9A', 6)[0]).toBe('06:00');
    expect(departuresFor('11A', 6)[0]).toBe('07:45');
    expect(departuresFor('11A', 7)).toEqual([]);
    expect(departuresFor('5A', 6)).toEqual([]);
    expect(departuresFor('1B', 1)).not.toContain('13:15');
    const beforeChristmas = todayAndTomorrow(new Date('2026-12-24T11:00Z'), []);
    expect(beforeChristmas.todayRows.some(r => r.line_name === '5B')).toBe(true);
    expect(beforeChristmas.tomorrowRows.some(r => r.line_name === '5B')).toBe(false);
  });
});

describe('Naplata parkinga u Zadru', () => {
  it('poštuje granice zimskog radnog dana, subote, blagdana i nedjelje', () => {
    expect(getParkingStatus(new Date('2026-12-18T06:59Z'))).toBe('free');
    expect(getParkingStatus(new Date('2026-12-18T07:00Z'))).toBe('paid');
    expect(getParkingStatus(new Date('2026-12-18T15:00Z'))).toBe('free');
    expect(parkingAt('zona-3', '2026-12-19', '13:59').paid).toBe(true);
    expect(parkingAt('zona-3', '2026-12-19', '14:00').paid).toBe(false);
    expect(parkingAt('zona-1', '2026-12-20', '09:00').hours).toBeNull();
    expect(parkingAt('zona-2', '2026-12-25', '09:00').paid).toBe(false);
  });

  it('u vrhu sezone nedjeljom i blagdanom plaća se samo od 8 do 22 sata', () => {
    expect(parkingRegime('2026-06-14')).toBe('summer');
    expect(parkingRegime('2026-06-15')).toBe('peakSummer');
    expect(parkingRegime('2026-08-31')).toBe('peakSummer');
    expect(parkingRegime('2026-09-01')).toBe('summer');
    expect(parkingRegime('2026-10-01')).toBe('winter');
    expect(parkingAt('zona-4', '2026-06-21', '07:59').paid).toBe(false);
    expect(parkingAt('zona-4', '2026-06-21', '08:00').paid).toBe(true);
    expect(parkingAt('zona-4', '2026-06-21', '22:00').paid).toBe(false);
    expect(parkingAt('zona-1', '2026-08-15', '12:00').paid).toBe(true);
    expect(parkingAt('zona-1', '2026-05-01', '12:00').paid).toBe(false);
  });

  it('uzima u obzir iznimke za Kolodvor, Zonu 0 i Petrčane', () => {
    expect(parkingAt('zona-0', '2026-12-25', '23:59').paid).toBe(true);
    expect(parkingAt('kolodvor', '2026-12-25', '21:59').paid).toBe(true);
    expect(parkingAt('kolodvor', '2026-12-25', '22:00').paid).toBe(false);
    expect(parkingAt('petrcane', '2026-06-12', '12:00').paid).toBe(false);
    expect(parkingAt('petrcane', '2026-06-15', '12:00').paid).toBe(true);
  });
});
