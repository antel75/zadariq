export type Trip = {
  slug: string;
  place: string;
  title: string;
  lead: string;
  duration: 'Dva do tri sata' | 'Pola dana' | 'Cijeli dan';
  mode: 'Autom' | 'Brodom' | 'Trajektom';
  stops: [name: string, address: string, note: string][];
  tip: string;
  sources: [label: string, url: string][];
  checkedOn: string;
  seasonal?: { from: string; through: string; text: string };
  eventIds?: string[];
};

// Dates record source reviews, never page loads. Keep slugs stable for shared plans.
export const trips: Trip[] = [
  {
    slug: 'sibenik-tvrdave', place: 'Šibenik', title: 'Jutro iznad šibenskih krovova',
    duration: 'Cijeli dan', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'S Barone potraži kupolu katedrale. Onda se spusti kroz grad i pogledaj je izbliza.',
    stops: [
      ['Tvrđava Barone', 'Šibenik', 'Ostavi jutro za vidikovac. Ako imaš vremena za još jedan uspon, dodaj tvrđavu sv. Ivana.'],
      ['Perivoj Roberta Visianija', 'Šibenik', 'Spusti se prema rivi i stani u perivoju. Odavde nastavi pješice uz more.'],
      ['Katedrala sv. Jakova', 'Šibenik', 'Na vanjskom zidu potraži kamene glave pa se provuci do Trga četiri bunara.'],
    ],
    seasonal: {
      from: '2026-11-01', through: '2027-02-28',
      text: 'Do 28. veljače 2027. ulaz na Barone i sv. Ivana je besplatan. Za sv. Mihovila treba ulaznica.',
    },
    eventIds: ['sibenik-pavel-u-podne-2026', 'sibenik-jurica-paden-i-aerodrom-2027'],
    tip: 'Ulaz na Barone je sa sjeverozapadne strane. Uz zidine je malo mjesta za parkiranje. Provjeri blagdansko radno vrijeme i uđi barem pola sata prije zatvaranja.',
    sources: [
      ['Ulaznice', 'https://tvrdjava-kulture.hr/hr/za-posjetitelje/cijene-dnevnih-ulaznica/'],
      ['Radno vrijeme', 'https://tvrdjava-kulture.hr/hr/za-posjetitelje/radno-vrijeme/'],
      ['Ulaz i parking', 'https://www.tvrdjava-kulture.hr/hr/tvrdava-barone/za-posjetitelje/'],
      ['Stara jezgra', 'https://www.visitsibenik.hr/blogovi/kameno-srce-grada-najveca-i-najocuvanija-srednjovjekovna-jezgra-u-dalmaciji'],
    ],
  },
  {
    slug: 'nin-sol', place: 'Nin', title: 'Mali otok, velika priča o soli',
    duration: 'Pola dana', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Prođi mostom do male bijele crkve, a u solani otkrij po čemu se cvijet soli razlikuje od obične soli.',
    stops: [
      ['Crkva sv. Križa', 'Nin', 'Ostavi auto izvan jezgre. Prijeđi most, prošetaj uličicama i obiđi malu crkvu sa svih strana.'],
      ['Kuća soli', 'Ilirska cesta 7, Nin', 'Ako ti solana potvrdi termin, pogledaj kako nastaju kristali soli. Za obilazak polja vrijede posebni uvjeti.'],
      ['Kraljičina plaža', 'Nin', 'Ponesi termosicu i ostavi pola sata za pijesak i pogled prema Velebitu.'],
    ],
    tip: 'Prije puta pitaj za termin Kuće soli. Ako je zatvorena, produži šetnju uz lagunu.',
    seasonal: {
      from: '2026-12-18', through: '2026-12-31',
      text: 'Prema cijeni od 18. prosinca 2026., za dvoje odraslih i dvoje djece od 7 do 12 godina obilazak Kuće soli stoji ukupno 18 €.',
    },
    sources: [
      ['Kuća soli', 'https://www.solananin.hr/hr/ture/kuca-soli/'],
      ['Grad Nin', 'https://grad-nin.hr/nin-turizam/'],
      ['Laguna', 'https://www.zadar.hr/hr/destinacije/ninska-rivijera/nin'],
    ],
  },
  {
    slug: 'vransko-jezero', place: 'Vransko jezero', title: 'Od trske do pogleda na Kornate',
    duration: 'Pola dana', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Jedna ulaznica, dva sasvim drukčija pogleda na isto jezero. Ponesi dalekozor i marendu.',
    stops: [
      ['Info centar Crkvine', 'Park prirode Vransko jezero, Pakoštane', 'Kreni drvenom stazom među ptice. Za 600 metara staze park predlaže 45 minuta. Prikladna je i za dječja kolica.'],
      ['Info centar Kamenjak', 'Park prirode Vransko jezero', 'Do vidikovca nastavi autom. Za vedra dana potraži uski pojas kopna između jezera i mora.'],
    ],
    seasonal: {
      from: '2026-12-18', through: '2026-12-31',
      text: 'Do kraja 2026. osnovna dnevna ulaznica stoji 6 € za odrasle i 3 € za djecu od 7 do 18 godina.',
    },
    tip: 'Provjeri prohodnost staze. Kad su info centri zatvoreni, ulaznice nabavi online. Sačuvaj ih za obje lokacije.',
    sources: [
      ['Staze', 'https://www.pp-vransko-jezero.hr/poucne-staze/'],
      ['Posjet parku', 'https://www.pp-vransko-jezero.hr/radno-vrijeme/'],
      ['Ulaznice', 'https://www.pp-vransko-jezero.hr/cjenik/'],
    ],
  },
  {
    slug: 'vir-jadro', place: 'Vir', title: 'Kilometar uz Jadro',
    duration: 'Dva do tri sata', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Donesi svoju kavu i povedi nekoga s kim već dugo pokušavaš uhvatiti sat vremena za razgovor.',
    stops: [
      ['Plaža Jadro zapad', 'Vir, Zadarska županija', 'Od središta Vira kreni šetnicom uz plažu. Do kraja i natrag skupi se oko dva kilometra.'],
      ['Plaža Radovanjica', 'Vir, Zadarska županija', 'Za dulju šetnju nastavi prema Radovanjici i ostavi vremena za povratak istim putem.'],
    ],
    eventIds: ['bozicna-biciklijada-zadar-vir-2026'],
    tip: 'Za šetnju uz more biraj dan bez jakog vjetra. Prije polaska provjeri stanje na Virskom mostu.',
    sources: [['Plaže Vira', 'https://www.visitvir.hr/hr/istra%C5%BEite/pla%C5%BEe']],
  },
  {
    slug: 'preko-bez-auta', place: 'Preko', title: 'Preko bez auta',
    duration: 'Pola dana', mode: 'Brodom', checkedOn: '2026-12-18',
    lead: 'Iz gradske luke na Poluotoku do Ugljana treba oko 25 minuta plovidbe. Na drugoj obali sve dalje ide pješice.',
    stops: [
      ['Gradska luka', 'Poluotok, Zadar', 'Odaberi brodsku liniju 409 iz gradske luke. Automobili putuju iz Gaženice.'],
      ['Plaža Jaz', 'Preko, Ugljan', 'Od pristaništa kreni rivom kroz mjesto prema pješčanoj plaži. Napravi pauzu uz more pa natrag do broda.'],
    ],
    tip: 'Karta označava gradsku luku. Provjeri točan vez i izaberi povratni brod prije puta.',
    sources: [
      ['Linija 409', 'https://www.jadrolinija.hr/hr/putovanje/zadar_-_preko'],
      ['Luka', 'https://www.port-authority-zadar.hr/lucka-podrucja/putnicka-luka-zadar-poluotok/'],
      ['Jaz', 'https://www.preko.hr/hr/lista/plaze/2'],
    ],
  },
  {
    slug: 'betina-gajete', place: 'Betina', title: 'Muzej iz kojeg brodovi isplovljavaju',
    duration: 'Pola dana', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'U Betini su neki od najzanimljivijih izložaka još u upotrebi. Pogledaj tko je danas ostao na vezu.',
    stops: [
      ['Turistički informativni centar Betina', 'Dolac 2a, Betina', 'Kreni od ureda do mjesne luke. S obale odaberi drvenu brodicu pa pokušaj pogoditi za što ju vlasnik koristi.'],
      ['Muzej betinske drvene brodogradnje', 'Vladimira Nazora 7, Betina', 'Prouči kako nastaje gajeta. Kad ponovno izađeš na rivu, pokušaj je prepoznati među ostalim barkama.'],
    ],
    tip: 'Zimi za muzej biraj radni dan ili subotu. Nedjeljom i blagdanima planiraj samo šetnju lukom.',
    sources: [
      ['Luka', 'https://www.mbdb.hr/hr/muzej-na-otvorenom/'],
      ['Turistički ured', 'https://www.tz-betina.hr/hr/'],
      ['Muzej i ulaznice', 'https://www.mbdb.hr/hr/muzej/'],
    ],
  },
  {
    slug: 'pag-kolan', place: 'Pag i Kolan', title: 'Od paškog kamena do kušaonice',
    duration: 'Cijeli dan', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Dok se društvo prepire koji je sir najbolji, pogledajte gdje koluti zriju pa presudite za stolom.',
    stops: [
      ['Kneževa palača', 'Pag', 'Obiđi središnji trg i pročelje zborne crkve pa prošetaj do rive.'],
      ['Sirana Gligora', 'Figurica 22, Kolan', 'Nakon dogovora sa siranom produži do Kolana. Obilazak spaja pogled u proizvodnju, zrionicu i kušanje.'],
    ],
    tip: 'Potvrdi termin, ulaz u siranu i cijenu prije polaska. Za više od osam osoba potrebna je najava. Provjeri promet preko Paškog mosta.',
    sources: [
      ['Obilazak sirane', 'https://webshop.gligora.com/pages/vodeni-obilasci/'],
      ['Grad Pag', 'https://www.zadar.hr/hr/dozivljaji/istrazi/skrivena-blaga-otoka-paga'],
    ],
  },
  {
    slug: 'novigrad', place: 'Novigrad', title: 'Uvala pod kraljičinom tvrđavom',
    duration: 'Dva do tri sata', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Obiđi luku i pokušaj uhvatiti u istom kadru kamene kuće, barke i tvrđavu iznad njih.',
    stops: [
      ['Novigrad', 'Zadarska županija', 'Uz obalu dođi do stare jezgre. Izaberi stranu uvale s koje se najbolje vidi gradina.'],
      ['Novigradska tvrđava', 'Novigrad, Zadarska županija', 'Pogledaj je s rive. Tu je bila zatočena Elizabeta Bosanska. Po predaji je u zatočeništvu zlatnom niti izvezla misnicu.'],
    ],
    tip: 'Za ovaj plan dovoljne su javne ulice i obala. Tvrđava je orijentir za fotografiju.',
    sources: [['Priča o tvrđavi', 'https://www.zadar.hr/hr/dozivljaji/povijest-i-kultura/utvrde-samostani-i-ostaci']],
  },
  {
    slug: 'krka-lozovac', place: 'Krka', title: 'Uz vodu do Skradinskog buka',
    duration: 'Cijeli dan', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Za slapove odvoji mirno jutro. Ako su staze prohodne, prvi dio iz Lozovca možeš i pješice.',
    stops: [
      ['Nacionalni park Krka, ulaz Lozovac', 'Lozovac', 'Na ulazu provjeri otvorene dionice i prijevoz do slapa. Silazna staza prema Skradinskom buku duga je 875 metara.'],
      ['Info centar Skradinski buk', 'Nacionalni park Krka', 'Prati oznake po stazi oko slapova. Ostavi vremena za stajanje na mostićima i povratni uspon.'],
    ],
    tip: 'Obuj čvrste cipele. Raspored prijevoza ovisi o sezoni. Prije kupnje ulaznice odaberi odgovarajući ulaz.',
    sources: [
      ['Ulaz Lozovac', 'https://npkrka.hr/hr/posjeti/ulazi-u-park/ulaz-lozovac/'],
      ['Ulaznice', 'https://shop.np-krka.hr/hr'],
    ],
  },
  {
    slug: 'vrsi-mulo', place: 'Vrsi', title: 'Na Mulo s loptom i marendom',
    duration: 'Dva do tri sata', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Za dan kad nitko ne želi dugo voziti. Malo kretanja uz more pa zajednička marenda iz ruksaka.',
    stops: [
      ['Plaža Mulo', 'Vrsi', 'Okupljanje uz odbojkaško igralište na pijesku. Ponesite loptu za kratku partiju ako je teren slobodan.'],
      ['Punta Velebit', 'Vrsi', 'Od plaže kreni prema borovima zapadno od Mula. Vrati se istim putem kad vam bude dosta hodanja.'],
    ],
    tip: 'Ponesi vodu i hranu. Lokali uz plažu izvan sezone mogu biti zatvoreni.',
    sources: [['Plaže i staze', 'https://www.tz-vrsi.hr/plaze/']],
  },
  {
    slug: 'trogir', place: 'Trogir', title: 'Lov na detalje u kamenu',
    duration: 'Cijeli dan', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Daj svakome deset minuta za jednu fotografiju s Radovanova portala. Usporedite što ste primijetili.',
    stops: [
      ['Katedrala sv. Lovre', 'Trogir', 'Kreni pješice s glavnog trga. Na portalu pronađi lava pa pokušaj prepoznati prizore iz svakodnevice.'],
      ['Kula Kamerlengo', 'Trogir', 'Iz uskih ulica izađi na rivu i produži do kule. Za povratak izaberi drugi put kroz jezgru.'],
    ],
    tip: 'Ovaj plan obuhvaća vanjski obilazak. Za posjet unutrašnjosti provjeri ulaznice i radno vrijeme.',
    sources: [
      ['Katedrala', 'https://www.visittrogir.hr/hr/tourist/blogs/katedrala-sv-lovre-kroz-povijest'],
      ['Kamerlengo', 'https://www.visittrogir.hr/hr/tourist/blogs/kula-kamerlengo'],
    ],
  },
  {
    slug: 'tkon', place: 'Tkon', title: 'Otočki đir iz Biograda',
    duration: 'Pola dana', mode: 'Trajektom', checkedOn: '2026-12-18',
    lead: 'Dvadesetak minuta na trajektu, šetnja među kamenim kućama i duga pauza u maloj luci.',
    stops: [
      ['Trajektna luka Biograd', 'Biograd na Moru', 'Iz Zadra dođi u Biograd i provjeri polaske linije 432. Za obilazak samog Tkona auto može ostati na kopnu.'],
      ['Tkon', 'Pašman', 'Od pristaništa kreni rivom do Mandrača. Zatim prođi kroz stare uličice i vrati se do mora.'],
    ],
    eventIds: ['sajam-otocnih-proizvoda-2027'],
    tip: 'Prije polaska uskladi povratni trajekt s planom. Ako ideš autom, provjeri rok dolaska na ukrcaj.',
    sources: [
      ['Linija 432', 'https://www.jadrolinija.hr/hr/putovanje/biograd_-_tkon_pasman'],
      ['Tkon', 'https://skraping.hr/vikend.html'],
    ],
  },
  {
    slug: 'biograd', place: 'Biograd na Moru', title: 'Od rive do Solina',
    duration: 'Dva do tri sata', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Prošetaj poluotokom, a poslije kave nastavi do dvije plaže koje se isplati obići i u tenisicama.',
    stops: [
      ['Turistička zajednica grada Biograda na Moru', 'Biograd na Moru', 'Prođi starom jezgrom do rive i izaberi mjesto za kavu s pogledom na otok Pašman.'],
      ['Plaža Dražica', 'Biograd na Moru', 'Kreni šetnicom prema plaži. Ovdje se možete okrenuti ako su najmlađi već umorni.'],
      ['Plaža Soline', 'Biograd na Moru', 'Produži još malo uz more i napravi pauzu za marendu prije povratka.'],
    ],
    eventIds: ['biograd-boat-show-2027'],
    tip: 'Ako vrijeme nije za dugu šetnju, ostani na poluotoku i istraži uličice iza rive.',
    sources: [
      ['Biogradska rivijera', 'https://www.zadar.hr/hr/destinacije/biogradska-rivijera'],
      ['Plaža Dražica', 'https://www.discover-biograd.com/dozivite/plaze/plaza-drazica'],
      ['Turistički ured', 'https://www.discover-biograd.com/pristup-informacijama'],
    ],
  },
  {
    slug: 'dugi-otok', place: 'Dugi otok', title: 'Na kraju otoka čeka svjetionik',
    duration: 'Cijeli dan', mode: 'Trajektom', checkedOn: '2026-12-18',
    lead: 'Za vedar dan s dovoljno razmaka između dva trajekta. Auto ide s vama do Brbinja pa dalje prema Velom Ratu.',
    stops: [
      ['Putnički terminal Gaženica', 'Zadar', 'Za liniju 434 do Brbinja računaj s otprilike sat i 40 minuta plovidbe u svakom smjeru.'],
      ['Veli Rat', 'Dugi otok', 'Iz Brbinja vozi do Velog Rata. Uzmi pauzu uz luku i raspitaj se o pristupu svjetioniku.'],
      ['Svjetionik Veli Rat', 'Dugi otok', 'Pogledaj svjetionik izvana s javnog dijela obale. Ostavi dovoljno vremena za povratak u Brbinj.'],
    ],
    tip: 'Prije kupnje provjeri oba polaska za isti dan i uvjete ukrcaja automobila. Ako nema dovoljno vremena, odaberi drugi izlet.',
    sources: [
      ['Linija 434', 'https://www.jadrolinija.hr/hr/putovanje/zadar_gazenica_-_brbinj_dugi_otok'],
      ['Veli Rat', 'https://www.dugiotok.hr/hr/veli-rat'],
      ['Svjetionik', 'https://www.dugiotok.hr/hr/atrakcije-svjetionik-veli-rat'],
    ],
  },
  {
    slug: 'benkovac-vrana', place: 'Ravni kotari', title: 'Kaštel ujutro, han za kraj',
    duration: 'Pola dana', mode: 'Autom', checkedOn: '2026-12-18',
    lead: 'Kako su izgledali utvrda i svratište u zaleđu Zadra? Spoji dvije priče o Ravnim kotarima u jedno prijepodne.',
    stops: [
      ['Zavičajni muzej Benkovac', 'Obitelji Benković 6, Benkovac', 'Obiđi kaštel Benković. Za posjet muzeju zimi biraj radni dan.'],
      ['Maškovića han', 'Vrana, Pakoštane', 'Nastavi autom do Vrane. Pogledaj pročelje hana i pitaj može li se obići zbirka nalaza iz jezera.'],
    ],
    tip: 'Za ulazak nazovi unaprijed. Vikendom izvan sezone računaj na obilazak građevina izvana.',
    sources: [
      ['Muzej', 'https://muzej-benkovac.hr/kontakt'],
      ['Ravni kotari', 'https://www.zadar.hr/hr/destinacije/zalede/ravni-kotari'],
      ['Maškovića han', 'https://www.zadar.hr/hr/dozivljaji/istrazi/maskovica-han'],
    ],
  },
];

// The historical rotation must stay stable even if the catalogue grows.
// New routes can be scheduled in featuredWeeks without rewriting the archive.
export const rotation = [
  ['sibenik-tvrdave', 'nin-sol', 'vransko-jezero'],
  ['vir-jadro', 'preko-bez-auta', 'betina-gajete'],
  ['pag-kolan', 'novigrad', 'krka-lozovac'],
  ['vrsi-mulo', 'trogir', 'tkon'],
  ['biograd', 'dugi-otok', 'benkovac-vrana'],
];

// A published week's three routes stay addressable. Dated extras expire independently.
export const featuredWeeks: Record<string, [string, string, string]> = {
  '2026-12-14': ['sibenik-tvrdave', 'nin-sol', 'vransko-jezero'],
  '2026-12-21': ['vir-jadro', 'preko-bez-auta', 'betina-gajete'],
  '2026-12-28': ['sibenik-tvrdave', 'novigrad', 'pag-kolan'],
  '2027-01-04': ['vrsi-mulo', 'trogir', 'tkon'],
  '2027-03-01': ['tkon', 'nin-sol', 'vir-jadro'],
  '2027-10-18': ['biograd', 'pag-kolan', 'krka-lozovac'],
};
