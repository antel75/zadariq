export const sections = ['Sve', 'Hrana i piće', 'Kupnja', 'Izleti', 'Dom i gradnja', 'Auto i put'] as const;
export type Section = (typeof sections)[number];
export type Stop = { name: string; address: string; description: string };
export type Story = {
  slug: string;
  section: Exclude<Section, 'Sve'>;
  location: string;
  image: string;
  title: string;
  summary: string;
  feature?: { headline: string; label: string };
  tag?: string;
  detail: [string, string][];
  note: string;
  sources: [string, string][];
  stop?: Stop;
  product?: string;
  related?: string;
};

const chocolate: Stop = {
  name: 'Witor’s',
  address: 'Via del San Michele 326, Gorizia, Italia',
  description:
    'U tvorničkoj prodavaonici pitaj imaju li danas „seconda scelta” i usporedi cijenu po kilogramu.',
};
const drinks: Stop = {
  name: 'Fratelli Russian',
  address: 'Via Sabis 1, Mossa, Italia',
  description:
    'Prije skretanja provjeri prodaju li piće građanima i kolika je najmanja narudžba.',
};
const cellar: Stop = {
  name: 'Tenuta Stella',
  address: 'Via Sdencina 1, Dolegna del Collio, Italia',
  description:
    'Za obilazak podruma i kušanje vina u brdima Collia rezerviraj termin. Unaprijed dogovorite vozača koji ne pije.',
};
const store: Stop = {
  name: 'IperTosano',
  address: 'Via Nazionale 108, Pradamano, Italia',
  description: 'Veliku kupnju ostavi za kraj. Kreni s popisom i hladnjakom za kvarljive namirnice.',
};
export const routeStops = [chocolate, drinks, cellar, store];

const wineLinks: Story['sources'] = [
  ['Tenuta Stella · program i rezervacija', 'https://www.tenutastellacollio.it/en/experiences/'],
  [
    'Wineshot · što uključuje degustacija',
    'https://www.wineshot.it/aziende/tenuta-stella/seleziona-pacchetto',
  ],
];
const chocolateLinks: Story['sources'] = [
  [
    'Il Nord Est · reportaža iz pogona, 9. 11. 2026.',
    'https://www.ilnordest.it/economia/imprese/witor-s-gorizia-storia-roberto-bonetti-boeri-cioccolato-qc3uczzx',
  ],
  [
    'Goriziamo · tvornička prodavaonica',
    'https://www.goriziamo.it/2023/01/27/witors-la-fabbrica-di-cioccolato/',
  ],
];
const drinksLinks: Story['sources'] = [
  [
    'Beverfood · lokacija i kontakt',
    'https://www.beverfood.com/consegna-domicilio/f-lli-russian-s-n-c-di-russian-f',
  ],
];
const groceries: Story['sources'] = [
  ['IperTosano · blagdansko radno vrijeme u Pradamanu', 'https://www.supertosano.com/it/orari-festivi'],
  ['IperTosano · poslovnice', 'https://www.gruppovege.it/it/marchi/tosano-ipertosano'],
];
export const stories: Story[] = [
  {
    slug: 'put-do-udina',
    image: 'collio',
    section: 'Izleti',
    location: 'Furlanija, Italija',
    title: 'Po čokoladu i vino na putu do Udina',
    feature: { headline: 'Po čokoladu i vino\nna putu do Udina', label: 'Otkriće tjedna' },
    summary: 'Složi izlet do IperTosana uz tri moguće stanice u Furlaniji.',
    detail: [
      [
        'Jedan izlet, četiri adrese',
        'Zaviri u tvorničku prodavaonicu čokolade u Gorici. Ako kupuješ piće za feštu, prije skretanja u Mossu provjeri prodaje li Fratelli Russian građanima. U Dolegni možeš prošetati vinogradom i kušati lokalne sireve i vina. Veliku kupnju u Pradamanu ostavi za kraj.',
      ],
      [
        'Što dogovoriti unaprijed',
        'Prvo dogovori termin u vinariji pa prema njemu složi ostale stanice. Za troje na dvosatnom programu računaj 90 € za degustacije. Vrijeme za povratak, prijevoz i eventualno noćenje računajte zasebno.',
      ],
    ],
    note: 'Prijedlog rute iz Zadra. Prije puta provjeri radno vrijeme, osobito subotom i za blagdane. Vinarija prima posjete uz rezervaciju.',
    sources: [chocolateLinks[1], drinksLinks[0], ...wineLinks, groceries[0]],
  },
  {
    slug: 'kava-u-pevexu',
    section: 'Kupnja',
    location: 'Zadar',
    image: 'coffee',
    tag: '−43 %',
    title: 'Po Lavazzu u Pevex? Razlika je 16,88 € po kilogramu',
    feature: { headline: 'Po kavu tamo gdje\nkupuješ i alat', label: 'Cijene od 17. 12. 2026.' },
    summary: 'Ista Lavazza Crema e Aroma u zrnu, isti barkod. Usporedili smo Pevex i zadarski Konzum.',
    detail: [
      [
        'Kako prepoznati isto pakiranje',
        'Potraži smeđe pakiranje Lavazze Crema e Aroma u zrnu od jednog kilograma. U oba cjenika proizvod ima isti barkod 8000070024441.',
      ],
      [
        'Isti kilogram, dvije cijene',
        'Pevex web je 17. prosinca 2026. imao cijenu od 22,11 €, a Konzum u Ulici Bleiburških žrtava 17 u Zadru 38,99 €. Za tri pakiranja razlika je bila 50,64 € prije troška puta.',
      ],
    ],
    note: 'Razlika prema Konzumovu cjeniku od 17. 12. 2026. Provjeri Pevexovu cijenu, uvjete kartice i stanje u poslovnici prije kupnje.',
    product: '8000070024441',
    sources: [
      ['Pevex · Lavazza u zrnu', 'https://www.pevex.hr/kava-pica-lavazza-u-zrnu-crema-e-aroma-1kg'],
      ['Konzum · Lavazza u zrnu', 'https://www.konzum.hr/web/products/lavazza-kava-crema-aroma-zrno-1kg'],
    ],
  },
  {
    slug: 'skampi-i-malvazija',
    section: 'Hrana i piće',
    location: 'Murvica',
    image: 'scampi',
    tag: '20,99 €',
    title: 'Kilo škampa i boca malvazije za 20,99 €',
    summary: 'Za večeru doma spojili smo dvije stavke iz istog zadarskog cjenika.',
    detail: [
      [
        'Što ide u košaricu',
        'Kilogram škampa kalibra 21/30 za 12,59 € i boca Bastian Malvazije od 0,75 l za 8,40 €. Prijedlog za večeru s ekipom složili smo prema dvjema zasebnim cijenama iz METRO-a u Murvici.',
      ],
      [
        'Zašto baš škampi',
        'Na šifri 263084 cijena škampa 16. prosinca bila je 15,74 € po kilogramu. Dan poslije spustila se za 3,15 €. Za vino potraži šifru 263100. Maslinovo ulje, češnjak, kruh i ostale dodatke računaj posebno.',
      ],
    ],
    stop: {
      name: 'METRO Zadar',
      address: 'Murvica IK 2, Zadar, Hrvatska',
      description: 'Ribarnica i odjel vina.',
    },
    note: 'Naš prijedlog prema cjeniku od 17. 12. 2026. Provjeri današnje cijene, karticu kupca i svježinu na ribarnici. Dostupnost nije potvrđena.',
    sources: [
      [
        'METRO Murvica · 17. 12. 2026. (CSV)',
        'https://metrocjenik.com.hr/prodajno_skladiste_cash_and_carry_METRO_20261217T0631_S15_MURVICA_IK_2%2C_ZADAR.csv',
      ],
      [
        'METRO Murvica · 16. 12. 2026. (CSV)',
        'https://metrocjenik.com.hr/prodajno_skladiste_cash_and_carry_METRO_20261216T0631_S15_MURVICA_IK_2%2C_ZADAR.csv',
      ],
      ['Kontakt centra u Murvici', 'https://www.metro-cc.hr/veleprodajni-centri/zadar'],
    ],
  },
  {
    slug: 'tenuta-stella',
    section: 'Izleti',
    location: 'Collio, Italija',
    image: 'wine',
    tag: '30 € po osobi',
    title: 'Šest vina, domaći sirevi i pogled na Collio',
    feature: { headline: 'Dva sata u vinogradu\nza 30 € po osobi', label: 'Za ekipu' },
    summary: 'U Tenuti Stella biraj između kratkog kušanja pjenušaca i dva sata u vinariji.',
    detail: [
      [
        'Ako imaš 40 minuta',
        'Sparkling Experience uključuje dva pjenušca za 10 € po osobi. Za 15 € i sat vremena možeš obići podrum i kušati tri bijela vina, rebulu, friulano i malvaziju.',
      ],
      [
        'Ako imaš cijelo popodne',
        'Na dvosatnom obilasku Full Experience za 30 € po osobi prolaziš vinograd i podrum, kušaš šest vina te lokalne sireve i suhomesnate proizvode. Za četvero je to 120 € bez puta.',
      ],
    ],
    stop: cellar,
    related: 'put-do-udina',
    note: 'Programi prema ponudi vinarije u prosincu 2026. Potvrdi cijenu i termin prije polaska. Dogovorite vozača koji ne pije.',
    sources: wineLinks,
  },
  {
    slug: 'witors',
    section: 'Hrana i piće',
    location: 'Gorica, Italija',
    image: 'chocolate',
    title: 'Čokolada izravno iz tvornice u Gorici',
    summary: 'U Witor’sovoj tvorničkoj prodavaonici pitaj što danas nude pod oznakom „seconda scelta”.',
    detail: [
      [
        'Što pitati na pultu',
        '„Avete prodotti di seconda scelta?” Tako ćeš doznati imaju li proizvode druge klase. Prije kupnje provjeri zašto nose tu oznaku, gramažu i rok trajanja.',
      ],
      [
        'Zašto smo zapisali adresu',
        'Prema reportaži lista Il Nord Est iz studenoga 2026., tvornička prodavaonica privuče više od 70.000 kupaca godišnje. Za usporedbu na polici pogledaj cijenu po kilogramu, pogotovo kod poklon-pakiranja.',
      ],
    ],
    stop: chocolate,
    related: 'put-do-udina',
    note: 'Aktualni cjenik i radno vrijeme vikendom nismo potvrdili. Provjeri ih prije obilaska.',
    sources: chocolateLinks,
  },
  {
    slug: 'ljepilo-cm16',
    section: 'Dom i gradnja',
    location: 'Zadar',
    image: 'gradnja',
    tag: '−100 € na tonu',
    title: 'Isto ljepilo, 100 € razlike na 40 vreća',
    summary:
      'Za Ceresit CM 16 usporedili smo identična pakiranja od 25 kg. Dostava može promijeniti računicu.',
    detail: [
      [
        'Jedna šifra čini razliku',
        'Pevex vodi dva proizvoda vrlo sličnog naziva. Usporedili smo samo šifru 361097 koja dijeli barkod 9000101111934 s Fero-Termom.',
      ],
      [
        'Koliko stane na račun',
        'Po cijeni od 15,09 € za vreću ukupno je 603,60 €. Po 17,59 € ukupno je 703,60 €. Ako je dostava povoljnijeg trgovca skuplja za više od 100 €, računica se okreće.',
      ],
    ],
    product: '9000101111934',
    note: 'Presjek ponuda od 17. 12. 2026. Za veću količinu provjeri dostupnost, rabat i prijevoz do gradilišta.',
    sources: [
      [
        'Pevex · šifra 361097',
        'https://www.pevex.hr/ljepilo-za-plocice-ceresit-cm-16-fleksibilno-c2te-25kg-1',
      ],
      [
        'Fero-Term · CM 16',
        'https://www.fero-term.hr/product/ljepilo-fleksibilno-ceresit-cm-16-c2te-25-kg.html',
      ],
    ],
  },
  {
    slug: 'punjenje',
    section: 'Auto i put',
    location: 'Hrvatska',
    image: 'struja',
    title: 'Isplati li se sići s autoceste zbog punjenja?',
    summary: 'Za 40 kWh razlika je 4,80 €. Koja ti se punionica više isplati ovisi i o obilasku.',
    detail: [
      [
        'Usporedi istu snagu',
        'Za direktno plaćanje na ELEN priključcima od 22,2 do 50 kW cjenik navodi 0,60 €/kWh na autocesti i 0,48 €/kWh izvan nje. Za 40 kWh unutar 60 minuta to je 24 € prema 19,20 €.',
      ],
      [
        'Pazi na vrijeme',
        'Nakon 60 minuta na tom tipu priključka plaća se i naknada za zauzimanje. Prije skretanja uračunaj parkiranje, kilometre do punionice i vrijeme koje ćeš izgubiti.',
      ],
    ],
    note: 'Cjenik za direktno plaćanje od 30. 11. 2026. Provjeri cijenu na odabranom priključku i dostupnost u aplikaciji operatora.',
    sources: [
      [
        'ELEN · direktno plaćanje (PDF)',
        'https://elen.hep.hr/UserDocsImages/docs/elen_Cjenik_usluge_punjenja_Direktno_placanje.pdf',
      ],
      ['ELEN · aktualni cjenici', 'https://elen.hep.hr/'],
    ],
  },
  {
    slug: 'mossa',
    section: 'Kupnja',
    location: 'Mossa, Italija',
    image: 'pivo',
    title: 'Isplati li se po piće za feštu skrenuti u Mossu?',
    summary: 'Prije odlaska do Fratelli Russiana provjeri možeš li kupiti kao privatna osoba i koliko košta cijeli paket.',
    detail: [
      [
        'Kad kupuješ za više ljudi',
        'Poslovni imenik Beverfood navodi Fratelli Russian na adresi Via Sabis 1 u Mossi. Kad nazoveš, pitaj „Vendete anche ai privati?” Tako ćeš doznati prodaju li i građanima.',
      ],
      [
        'Što provjeriti',
        'Prije obilaska pitaj za cijenu cijelog paketa, broj boca i eventualni povrat ambalaže. Usporedi cijenu po litri s onom koju inače plaćaš.',
      ],
    ],
    stop: drinks,
    related: 'put-do-udina',
    note: 'Maloprodaja, cijene i radno vrijeme nisu potvrđeni. Ovu stanicu dodaj ruti tek kad ih provjeriš.',
    sources: drinksLinks,
  },
  {
    slug: 'ipertosano',
    section: 'Kupnja',
    location: 'Pradamano, Italija',
    image: 'trznica',
    title: 'Koliko treba uštedjeti da se isplati do Udina?',
    summary:
      'Kad putuješ samo radi kupnje, zbroji gorivo, putarine i vinjetu. Kad si već tamo, računaj samo skretanje.',
    detail: [
      [
        'Prvo složi svoju košaricu',
        'Kreni od zadnjeg računa iz svoje trgovine. Za kavu i tjesteninu usporedi cijenu po kilogramu, a za prašak i tablete za perilicu cijenu po pranju. Uspoređuj isti proizvod u obje trgovine.',
      ],
      [
        'Primjer za dvije obitelji',
        'Zamisli da ista košarica u Zadru košta 300 €, a u Italiji 230 €. Ako dvije obitelji kupe po jednu takvu košaricu i podijele 100 € troška puta, svaka uštedi 20 €. Za jednu obitelj koja putuje sama kupnja bi bila 30 € skuplja.',
      ],
    ],
    stop: store,
    related: 'put-do-udina',
    note: 'Iznosi su primjer računice. Stvarni trošak ovisi o ruti, automobilu i tvom popisu za kupnju.',
    sources: groceries,
  },
];

export const featured = stories.filter((s) => s.feature);
export function findStories(list: Story[], category: Section, query: string) {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]/g, '');
  const words = query.trim().split(/\s+/).map(clean);
  return list.filter((item) => {
    if (category !== 'Sve' && item.section !== category) return false;
    const text = clean(
      [
        item.title,
        item.summary,
        item.section,
        item.location,
        item.stop?.name,
        item.product,
        ...item.detail.flat(),
      ].join(' '),
    );
    return words.every((w) => text.includes(w));
  });
}
