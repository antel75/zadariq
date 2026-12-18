export type Lunch = {
  slug: string; name: string; area: string; address: string; phone: string;
  source: string; about: string; note: string; keywords: string; menu?: string;
  prices?: { reviewed: string; dishes: [string,number][] };
};

export const lunches: Lunch[] = [
  {
    slug:'dodo', name:'Taxi Pizza Dodo', area:'Ulica 4. gardijske brigade', address:'Ulica 4. gardijske brigade 35, Zadar',
    phone:'099 656 6750', source:'https://www.taxipizzadodo.com.hr/', keywords:'dostava gulaš tjestenina sarma',
    about:'Na žlicu na poslu', note:'Na stranici otvori Marende. U cijenu su uključeni kruh, pribor i dostava. Provjeri pokrivaju li tvoju adresu.',
    prices:{reviewed:'2026-12-18',dishes:[['Juneći gulaš s njokima ili tjesteninom',9.5],['Sarma uz pire',9.5],['Tjestenina s puretinom i povrćem',9.5]]},
  },
  {
    slug:'stil', name:'Bistro Stil', area:'Voštarnica', address:'Ivana Mažuranića 7, Zadar',
    phone:'023 773 965', source:'https://bistrostil.com/', keywords:'domaća kuhinja dnevno',
    about:'Što se danas kuha?', note:'Stil nudi dnevne domaće marende. Ako ideš s ekipom, u istom pozivu pitaj što je ostalo od dnevnih jela i ima li slobodan stol.',
  },
  {
    slug:'pjat', name:'Bistro Pjat', area:'Poluotok', address:'Stomorica 10, Zadar',
    phone:'023 213 919', source:'https://pjat.eatbu.hr/?lang=hr', keywords:'pijat varoš tjestenina plodovi mora vegetarijansko za van',
    about:'Na Poluotoku, za stolom ili za van', note:'Pjat prima i narudžbe za van. Nazovi i pitaj što danas nude za marendu i kad možeš doći po jelo.',
  },
  {
    slug:'sabunjar', name:'Restoran Sabunjar', area:'Jadranska cesta', address:'Jadranska cesta 99, Zadar',
    phone:'023 340 355', source:'https://restoran-sabunjar.hr/', keywords:'riba meso parking parkiralište',
    about:'Kad u grad stižeš autom', note:'Restoran ima besplatno parkiralište. Prije polaska telefonom provjeri današnju ponudu i cijenu marende.',
  },
  {
    slug:'dalmacija', name:'Konoba Dalmacija', area:'Poluotok', address:'Ulica Ivana T. Zanottija 4, Zadar',
    phone:'023 633 459', source:'https://konobadalmacija-zadar.eatbu.com/?lang=hr', keywords:'sezonska dalmatinska kuhinja vrt doručak',
    about:'Marenda u starom gradu', note:'Tjedna ponuda ovisi o sezonskim namirnicama. Kad je lijep dan, pitaj poslužuju li i u unutarnjem vrtu.',
  },
  {
    slug:'lesnina', name:'Restoran Lesnina', area:'Murvica', address:'Murvica jug 16, Murvica, Zadar',
    phone:'023 770 968', source:'https://www.xxxlesnina.hr/restaurant/lesnina-zadar/ZJ',
    menu:'https://xxxlutz.a.bigcontent.io/v1/static/NCI0NolpO3rMCfgM90bNz_sQ/jelovnik_420x594mm_09-2026_hr-web.pdf',
    keywords:'riba pohano piletina subota', about:'Pauza između dućana', note:'Jela iz redovnog jelovnika. Na stranici restorana pogledaj i sezonsku ponudu. Nedjeljom je zatvoreno prema objavljenom rasporedu.',
    prices:{reviewed:'2026-12-18',dishes:[['Pohana aljaška kolja s krumpirom',8.99],['Pohana piletina i pomfrit',9.99]]},
  },
  {
    slug:'capo', name:'Capo Grill', area:'Put Matije Gupca', address:'Put Matije Gupca 9, Zadar',
    phone:'023 699 077', source:'https://capo-grill-zadar.com/', keywords:'roštilj grill dnevno',
    about:'Kad bi svatko nešto drugo', note:'Marende poslužuju od ponedjeljka do petka od 10 do 14 sati. Prije polaska provjeri što se danas kuha.',
  },
  {
    slug:'batak', name:'Batak City Park', area:'City Park', address:'Ulica 4. gardijske brigade 1, Zadar',
    phone:'023 551 051', source:'https://batak.hr/batak-zadar/', keywords:'brunch vikend roštilj',
    about:'Radnim danom marenda, vikendom brunch', note:'Ako dogovaraš kasni doručak za vikend, na stranici zadarske poslovnice otvori zaseban brunch jelovnik.',
  },
  {
    slug:'heritage', name:'Bistro Heritage', area:'Poluotok', address:'Varoška 6, Zadar',
    phone:'099 167 5295', source:'https://restaurant-heritage.eatbu.com/?lang=hr', keywords:'stari grad varoš bistro',
    about:'Pauza u Varoši', note:'Prije dolaska na Poluotok nazovi bistro i provjeri do kada traje marenda.',
  },
  {
    slug:'capos', name:'Capo’s', area:'Zagrebačka', address:'Zagrebačka 33, Zadar',
    phone:'023 211 163', source:'https://www.facebook.com/61590322715450/', keywords:'capos roštilj s karakterom dvi pumpe za van',
    about:'Kod dvi pumpe', note:'Ovaj je lokal u Zagrebačkoj. Pogledaj tjedni jelovnik na Facebooku ili nazovi za narudžbu za van.',
  },
  {
    slug:'story-vir', name:'Story', area:'Vir', address:'Bobovik XVII/1, Vir',
    phone:'092 430 1424', source:'https://storyvir.com/hr/usluge/marende/', keywords:'otok bobovik dostava privlaka',
    about:'Marenda na Viru', note:'Za dostavu provjeri s restoranom pokrivaju li tvoju adresu i koliko se čeka.',
  },
];

export function menuFor(place: Lunch, today: string) {
  const menu = place.prices;
  if (!menu || menu.reviewed>today || Date.parse(today)-Date.parse(menu.reviewed)>13*86400000) return [];
  return menu.dishes;
}
