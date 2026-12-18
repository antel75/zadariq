import type { WatchPick } from './types';

// The end date is our editorial review deadline, not a licence expiry.
const review = { checkedOn: '2026-12-18', until: '2026-12-25' };

export const films: WatchPick[] = [
  {
    ...review, id: 'niska-trava', title: 'Niska trava', format: 'film',
    feature: { day: '2026-12-18', title: 'Besplatna domaća komedija za 26 minuta' },
    platform: 'croatian.film', url: 'https://croatian.film/film/niska-trava/',
    minutes: 26, year: 2023, genre: 'Kratka komedija', mood: 'lagano',
    hook: 'Imaš pola sata? Svrati u susjedstvo gdje se žmiri do tri tisuće.',
    why: 'Klinci se igraju policajaca i lopova. Dok se oni skrivaju po dvorištima, zaviri malo u to što rade odrasli.',
    skip: 'Ako želiš jednu priču s velikim raspletom, ovdje se stalno seliš iz dvorišta u dvorište.',
    note: 'Besplatno na hrvatskoj platformi za filmove.',
  },
  {
    ...review, id: 'klaus', title: 'Klaus', format: 'film',
    feature: { day: '2026-12-23', title: 'Klaus na hrvatskom za večer uoči Badnjaka' },
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/80183187',
    minutes: 98, year: 2019, genre: 'Animirana komedija', mood: 'zajedno',
    hook: 'Kako dostavljati pisma u gradu u kojem nitko ni s kim ne razgovara?',
    why: 'Poštar mora pokrenuti poštu, a susjedi su krvno posvađani. Djeca u drvenim igračkama vide razlog da ipak nekome pišu.',
    skip: 'Ako djecu uznemiruju svađe i tučnjave, u ovom ih gradiću ima poprilično.',
    note: 'Dostupna je hrvatska sinkronizacija. Netflix preporučuje dob 7+.',
  },
  {
    ...review, id: 'rip', title: 'RIP: Dužnost ili pohlepa', format: 'film',
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/81915745',
    minutes: 115, year: 2026, genre: 'Kriminalistički triler', mood: 'napeto',
    hook: 'Biste li više vjerovali Damonu ili Afflecku?',
    why: 'Ekipa policajaca pronađe milijune u jednoj kući u Miamiju. Dogovorite se kome vjerujete dok još svi djeluju pošteno pa usporedite odgovore na kraju.',
    skip: 'Za mirnu večer preskoči pucnjavu i grube obračune.',
    note: 'Hrvatski titlovi. Netflixova oznaka 16+.',
  },
  {
    ...review, id: 'snovi-na-tracnicama', title: 'Snovi na tračnicama', format: 'film',
    platform: 'Netflix', url: 'https://www.netflix.com/hr/title/82020378',
    minutes: 101, year: 2025, genre: 'Drama', mood: 'drugacije',
    hook: 'Dok gradi prugu, život mu prolazi kod kuće.',
    why: 'Drvosječa zarađuje za život daleko od obitelji. U ovoj priči o cijeni odlazaka vrijedi gledati lice Joela Edgertona i kad dugo ništa ne govori.',
    skip: 'Spor ritam i obiteljski gubitak traže večer kad ti je do ozbiljnog filma.',
    note: 'Hrvatski titlovi. Izvorni naslov je Train Dreams.',
  },
  {
    ...review, id: 'losi-momci-2', title: 'Loši momci 2', format: 'film',
    platform: 'SkyShowtime', url: 'https://www.skyshowtime.com/hr/stream/movies/losi-momci-2/28764a1d-04fe-3b7c-8137-683f68801984',
    minutes: 103, year: 2025, genre: 'Animirana akcijska komedija', mood: 'zajedno',
    hook: 'Klinci bi crtić, ti bi film o pljački?',
    why: 'Baš kad se stara ekipa odluči popraviti, nova družina lopovki ima posao za njih. Dobra prilika da zajedno pogađate tko koga vuče za nos.',
    skip: 'Ako te umaraju brze potjere i stalna galama, radije odaberi Klausa.',
  },
  {
    ...review, id: 'the-gorge', title: 'The Gorge', format: 'film',
    platform: 'Apple TV', url: 'https://tv.apple.com/hr/movie/the-gorge/umc.cmc.26o403koqo2klixc0jtqy6tmc?l=hr',
    minutes: 127, year: 2025, genre: 'SF triler', mood: 'napeto',
    hook: 'Najčudniji spoj na daljinu počinje na dvije stražarnice.',
    why: 'Anya Taylor-Joy i Miles Teller čuvaju suprotne strane ponora. Dok smišljaju kako se upoznati, ti pokušavaš shvatiti što točno čuvaju.',
    skip: 'Ako ti je do čiste romantike, računaj i na čudovišta.',
    note: 'Apple TV u hrvatskom katalogu ne navodi hrvatske titlove.',
  },
];
