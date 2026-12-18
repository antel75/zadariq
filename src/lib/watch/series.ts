import type { WatchPick } from './types';

// Year of the original premiere and the running time of S1E1. See docs/SERIJE_IZVORI.md.
const review = { checkedOn: '2026-12-18', until: '2026-12-25' };

export const series: WatchPick[] = [
  {
    ...review, id: 'ponos-i-predrasude', title: 'Ponos i predrasude', format: 'series',
    feature: { day: '2026-12-20', title: 'Šest epizoda za dvoje uz Ponos i predrasude' },
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/81737965',
    year: 2026, minutes: 54, genre: 'Romantična miniserija', mood: 'zajedno',
    hook: 'Šest epizoda za raspravu o tome tko je koga prvi krivo procijenio.',
    why: 'Darcy na prvom plesu uvrijedi Elizabeth. Gledajte udvoje pa usporedite u kojem ste mu trenutku bili spremni oprostiti.',
    skip: 'Ako već znaš da ti je Colin Firth jedini pravi Darcy.',
    note: 'Treće mjesto među serijama na Netflixu u Hrvatskoj od 7. do 13. prosinca 2026.',
  },
  {
    ...review, id: 'bozicni-lov', title: 'Božićni lov', format: 'series',
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/81083590',
    year: 2019, minutes: 29, genre: 'Romantična komedija', mood: 'lagano',
    hook: 'Dečka je već najavila za Božić. Sad ga samo treba pronaći.',
    why: 'Johanne ima 24 dana da se izvuče iz jedne laži. Prva epizoda stane u pola sata, taman dok se peče druga tura keksa.',
    skip: 'Ako su ti i vlastiti spojevi naslijepo bili dovoljni.',
  },
  {
    ...review, id: 'the-bear', title: 'The Bear', format: 'series',
    platform: 'Disney+', url: 'https://www.disneyplus.com/hr-hr/browse/entity-05eb6a8e-90ed-4947-8c0b-e6536cbddd5f',
    year: 2022, minutes: 26, genre: 'Komična drama', mood: 'napeto',
    hook: 'Koliko napet može biti ručak u zalogajnici sa sendvičima?',
    why: 'Carmy u obiteljsku kuhinju u Chicagu uvede pravila vrhunskih restorana. Ekipa koja ondje radi ima svoje mišljenje o tome, a narudžbe samo stižu.',
    skip: 'Ako si upravo završio smjenu u restoranu i treba ti tišina.',
  },
  {
    ...review, id: 'pokerasko-lice', title: 'Pokeraško lice', format: 'series',
    platform: 'SkyShowtime',
    url: 'https://www.skyshowtime.com/hr/stream/tv/poker-face/7fda7214-648d-3805-9e12-b5f12974ff84/seasons/1',
    year: 2023, minutes: 67, genre: 'Kriminalistička komedija', mood: 'drugacije',
    hook: 'Charlie odmah zna da lažeš. Još mora otkriti zašto.',
    why: 'Natasha Lyonne na putu rješava slučaj po slučaj. Probajte uhvatiti prvu laž prije nje i dogovorite se kome biste povjerovali.',
    skip: 'Ako želiš da se jedna velika zagonetka raspliće cijelu sezonu.',
  },
  {
    ...review, id: 'cure-iz-derryja', title: 'Cure iz Derryja', format: 'series',
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/80238565',
    year: 2018, minutes: 23, genre: 'Sitcom', mood: 'lagano',
    hook: 'Prvi dan škole u devedesetima. Za 23 minute opet si u zadnjoj klupi.',
    why: 'U Sjevernoj Irskoj na mostu je bomba, a Erin je zaokupljena školskim dramama. Najbolje gledati s nekim tko još pamti tvoje.',
    skip: 'Ako ti je naporno pratiti pet ljudi koji upadaju jedni drugima u riječ.',
  },
];
