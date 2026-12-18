import { describe, expect, it } from 'vitest';
import { sportHeadlines, type loadSports } from './sport';

type Match = Awaited<ReturnType<typeof loadSports>>[number];
const now = new Date('2026-12-18T07:00:00Z');
const fixture: Match = {
  sport: 'football', home_team: 'Dinamo Zagreb', away_team: 'Hajduk Split', round: '18',
  league: 'Croatian First Football League', source: 'api', match_status: 'upcoming',
  start_time: '2026-12-20T14:00:00+00:00', fetched_at: '2026-12-18T06:30:07.006+00:00',
  confidence: 80, is_stale: false, manual_expires_at: null,
};
const zadar = { ...fixture, sport: 'basketball', home_team: 'KK Zadar', away_team: 'KK Škrljevo', league: 'ABA liga' };

describe('Lokalni sportski naslovi', () => {
  it('čuva domaćina i lokalnu satnicu te datiranu objavu veže samo uz potvrđeni derbi', () => {
    const [item] = sportHeadlines([fixture, zadar], now);
    expect(item.title).toBe('U nedjelju Dinamo – Hajduk na Maksimiru');
    expect(item.detail).toContain('20. prosinca u 15:00');
    expect(item.url).toMatch(/^https:\/\/www\.gnkdinamo\.hr\//);
    expect(item.priority).toBe(77);
    const reverse = { ...fixture, home_team: 'HNK Hajduk Split', away_team: 'GNK Dinamo Zagreb' };
    const [other] = sportHeadlines([reverse], now);
    expect(other.title).toBe('U nedjelju Hajduk – Dinamo');
    expect(other.url).toContain('hajduk.hr');
    expect(sportHeadlines([fixture, { ...fixture, home_team: 'Dinamo (Z)' }], now)).toHaveLength(1);
  });

  it.each(['Cibona Zagreb', 'KK Split', 'Partizan Mozzart Bet', 'KK Crvena Zvezda Meridianbet Beograd'])(
    'prepoznaje %s uz sponzore i gostovanje', home_team => {
      const [item] = sportHeadlines([{ ...zadar, home_team, away_team: 'Zadar' }], now);
      expect(item.title).toMatch(/ – Zadar$/);
      expect(item.source).toContain('Zadra');
    });

  it('traži pravo finale s relevantnim klubom', () => {
    const cup = { ...fixture, home_team: 'Rijeka', league: 'Kup', round: 'Final' };
    expect(sportHeadlines([cup, { ...zadar, round: 'Finale doigravanja' }], now)).toHaveLength(2);
    for (const round of ['15', 'Semi-Final', '1/4 final', 'Final Four', 'Polufinale', 'Četvrtfinale', 'Quarter Finals']) {
      expect(sportHeadlines([{ ...cup, round }], now)).toEqual([]);
    }
    expect(sportHeadlines([zadar, { ...cup, away_team: 'Osijek' },
      { ...fixture, sport: 'basketball' }, { ...zadar, away_team: 'KK Split U19' },
      { ...fixture, league: 'Club Friendlies' }, { ...fixture, home_team: 'Dinamo Moskva' }], now)).toEqual([]);
  });

  it('nakon početka traži svježu potvrdu uživo, a planirani početak sam po sebi nije potvrda', () => {
    const liveAt = new Date('2026-12-20T14:06Z');
    const fresh = { ...fixture, fetched_at: '2026-12-20T14:03Z' };
    expect(sportHeadlines([fresh], liveAt)).toEqual([]);
    const live = { ...fresh, match_status: 'live' };
    const [item] = sportHeadlines([live], liveAt);
    expect(item.title).toContain('U tijeku');
    expect(item.expiresAt).toBe(Date.parse('2026-12-20T14:08Z'));
    expect(sportHeadlines([live], new Date(item.expiresAt))).toEqual([]);
    expect(sportHeadlines([{ ...live, fetched_at: '2026-12-20T17:00Z' }], new Date('2026-12-20T17:01Z'))).toEqual([]);
  });

  it('poštuje valjanost i granicu dana po Zagrebu', () => {
    const day = new Date('2026-12-19T23:00Z');
    expect(sportHeadlines([{ ...fixture, fetched_at: day.toISOString() }], day)[0].title).toContain('Danas');
    expect(sportHeadlines([fixture], day)).toEqual([]);
    expect(sportHeadlines([fixture], new Date('2026-12-18T05:30Z'))).toEqual([]);
    expect(sportHeadlines([{ ...fixture, is_stale: true }, { ...fixture, confidence: 50 },
      { ...fixture, match_status: 'postponed' }, { ...fixture, manual_expires_at: now.toISOString() },
      { ...fixture, start_time: '2026-12-21T23:00Z' }, { ...fixture, start_time: '2026-12-20T23:00Z' },
      { ...fixture, start_time: 'not-a-date' }, { ...fixture, fetched_at: null }], now)).toEqual([]);
  });
});
