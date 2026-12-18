import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Amphora, Castle, Church, Clock, Compass, Landmark, MapPin, Sun, Waves } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PageSEO } from '@/components/PageSEO';
import { GuideLink, OutingHeading, SourceLink } from '@/components/outings/OutingGuide';

const ATTRACTIONS = [
  { id: 'sv-donat', name: { hr: 'Crkva sv. Donata', en: 'Church of St. Donat', de: 'Kirche St. Donat', it: 'Chiesa di San Donato' }, description: { hr: 'Najprepoznatljiviji simbol Zadra, predromanička rotonda iz 9. st. izgrađena na rimskom forumu. Poznata po izvrsnoj akustici.', en: 'The most recognizable symbol of Zadar, a pre-Romanesque rotunda from the 9th century built on a Roman forum. Known for excellent acoustics.', de: 'Das bekannteste Symbol Zadars, eine vorromanische Rotunde aus dem 9. Jh. Bekannt für hervorragende Akustik.', it: 'Il simbolo più riconoscibile di Zara, una rotonda preromanica del IX sec. Nota per la sua acustica eccellente.' }, address: 'Trg rimskog foruma, Zadar', hours: { hr: 'Lipanj–rujan: 9:00–21:00', en: 'June–Sept: 9:00–21:00', de: 'Juni–Sept: 9:00–21:00', it: 'Giugno–sett: 9:00–21:00' }, free: false, mapUrl: 'https://maps.google.com/?q=crkva+sv+donat+zadar', category: 'crkva' },
  { id: 'morske-orgulje', name: { hr: 'Morske orgulje', en: 'Sea Organ', de: 'Meeresorgel', it: 'Organo del mare' }, description: { hr: 'Jedinstvena instalacija Nikole Bašića iz 2005. Valovi sviraju glazbu kroz 35 cijevi ispod mramornih stepenica na rivi.', en: 'Unique installation by Nikola Bašić from 2005. Waves play music through 35 pipes beneath marble steps on the waterfront.', de: 'Einzigartige Installation von Nikola Bašić aus 2005. Wellen spielen Musik durch 35 Rohre unter Marmorstufen.', it: 'Installazione unica di Nikola Bašić del 2005. Le onde suonano musica attraverso 35 tubi sotto i gradini di marmo.' }, address: 'Obala kralja Petra Krešimira IV, Zadar', free: true, mapUrl: 'https://maps.google.com/?q=sea+organ+zadar', category: 'kultura' },
  { id: 'pozdrav-suncu', name: { hr: 'Pozdrav Suncu', en: 'Greeting to the Sun', de: 'Gruß an die Sonne', it: 'Saluto al sole' }, description: { hr: 'Instalacija od 300 solarnih panela u tlu koja noću stvara spektakularan svjetlosni show. Pogled na zalazak sunca otvara se prema otocima.', en: '300 solar panels in the ground creating a spectacular light show at night. Hitchcock declared the Zadar sunset the most beautiful in the world.', de: '300 Solarpaneele im Boden mit spektakulärer Lichtshow nachts. Hitchcock nannte den Zadarer Sonnenuntergang den schönsten der Welt.', it: '300 pannelli solari nel terreno con spettacolare show di luci di notte. Hitchcock dichiarò il tramonto di Zara il più bello del mondo.' }, address: 'Obala kralja Petra Krešimira IV, Zadar', free: true, mapUrl: 'https://maps.google.com/?q=greeting+to+the+sun+zadar', category: 'kultura' },
  { id: 'sv-stosija', name: { hr: 'Katedrala sv. Stošije', en: 'Cathedral of St. Anastasia', de: 'Kathedrale St. Anastasia', it: 'Cattedrale di Sant Anastasia' }, description: { hr: 'Najdulja romanička crkva u Dalmaciji iz 12–13. st. Impresivna fasada i zvonik s panoramskim pogledom na stari grad i otoke.', en: 'The longest Romanesque church in Dalmatia, built in the 12th–13th century. Impressive facade and bell tower with panoramic views.', de: 'Die längste romanische Kirche Dalmatiens aus dem 12.–13. Jh. Beeindruckende Fassade und Glockenturm mit Panoramablick.', it: 'La chiesa romanica più lunga della Dalmazia del XII–XIII sec. Imponente facciata e campanile con vista panoramica.' }, address: 'Trg sv. Stošije 1, Zadar', hours: { hr: 'Pon–Sub: 8:00–20:00', en: 'Mon–Sat: 8:00–20:00', de: 'Mo–Sa: 8:00–20:00', it: 'Lun–Sab: 8:00–20:00' }, free: false, mapUrl: 'https://maps.google.com/?q=katedrala+sv+stosije+zadar', category: 'crkva' },
  { id: 'zlato-srebro', name: { hr: 'Zlato i srebro Zadra', en: 'Gold and Silver of Zadar', de: 'Gold und Silber Zadars', it: 'Oro e argento di Zara' }, description: { hr: 'Stalna izložba sakralnih predmeta i relikvijara zadarskih crkava u samostanu sv. Marije. Jedna od najvrjednijih riznica na Jadranu.', en: 'Permanent exhibition of sacred objects and reliquaries from Zadar churches in St. Marys monastery. One of the most valuable treasuries on the Adriatic.', de: 'Dauerausstellung sakraler Gegenstände aus Zadarer Kirchen im Kloster St. Maria.', it: 'Mostra permanente di oggetti sacri delle chiese di Zara nel monastero di Santa Maria.' }, address: 'Trg opatice Čike 1, Zadar', hours: { hr: 'Uto–Sub: 10:00–13:00, 18:00–20:00', en: 'Tue–Sat: 10:00–13:00, 18:00–20:00', de: 'Di–Sa: 10:00–13:00, 18:00–20:00', it: 'Mar–Sab: 10:00–13:00, 18:00–20:00' }, free: false, mapUrl: 'https://maps.google.com/?q=zlato+i+srebro+zadra', category: 'muzej' },
  { id: 'rimski-forum', name: { hr: 'Rimski forum', en: 'Roman Forum', de: 'Römisches Forum', it: 'Foro romano' }, description: { hr: 'Najveći rimski forum na istočnoj jadranskoj obali iz 1. st. pr. Kr. Ostaci stupova i popločenja u centru starog grada.', en: 'The largest Roman forum on the eastern Adriatic coast from the 1st century BC. Remains of columns and paving in the old town center.', de: 'Das größte römische Forum an der östlichen Adriaküste aus dem 1. Jh. v. Chr.', it: 'Il più grande foro romano sulla costa adriatica orientale del I sec. a.C.' }, address: 'Trg rimskog foruma, Zadar', free: true, mapUrl: 'https://maps.google.com/?q=rimski+forum+zadar', category: 'kultura' },
  { id: 'kopnena-vrata', name: { hr: 'Kopnena vrata', en: 'Land Gate', de: 'Landtor', it: 'Porta terraferma' }, description: { hr: 'Monumentalna renesansna gradska vrata iz 1543., djelo Michelea Sammichelija. Glavni ulaz u stari grad s lavljim reljefom sv. Marka.', en: 'Monumental Renaissance city gate from 1543 by Michele Sammicheli. Main entrance to the old town with the lion relief of St. Mark.', de: 'Monumentales Renaissance-Stadttor von 1543, Werk von Michele Sammicheli.', it: 'Monumentale porta rinascimentale del 1543 di Michele Sammicheli. Ingresso principale alla città vecchia.' }, address: 'Ulica kralja Dmitra Zvonimira, Zadar', free: true, mapUrl: 'https://maps.google.com/?q=kopnena+vrata+zadar', category: 'kultura' },
  { id: 'narodni-muzej', name: { hr: 'Narodni muzej Zadar', en: 'National Museum Zadar', de: 'Volksmuseum Zadar', it: 'Museo nazionale Zara' }, description: { hr: 'Bogata zbirka arheoloških i etnografskih predmeta. Kronološki prikaz razvoja Zadra od prapovijesti do danas.', en: 'Rich collection of archaeological and ethnographic objects. Chronological overview of Zadar from prehistory to the present.', de: 'Reiche archäologische und ethnographische Sammlung. Chronologischer Überblick über Zadar.', it: 'Ricca collezione di oggetti archeologici ed etnografici. Panoramica cronologica di Zara dalla preistoria ad oggi.' }, address: 'Poljana pape Aleksandra III 1, Zadar', hours: { hr: 'Pon–Pet: 9:00–21:00', en: 'Mon–Fri: 9:00–21:00', de: 'Mo–Fr: 9:00–21:00', it: 'Lun–Ven: 9:00–21:00' }, free: false, mapUrl: 'https://maps.google.com/?q=narodni+muzej+zadar', category: 'muzej' },
];


const icons = {
  'sv-donat': Church, 'morske-orgulje': Waves, 'pozdrav-suncu': Sun, 'sv-stosija': Church,
  'zlato-srebro': Landmark, 'rimski-forum': Landmark, 'kopnena-vrata': Castle, 'narodni-muzej': Amphora,
};

const categories = {
  all: { hr: 'Sve', en: 'All', de: 'Alle', it: 'Tutte' },
  kultura: { hr: 'Kultura', en: 'Culture', de: 'Kultur', it: 'Cultura' },
  crkva: { hr: 'Crkve', en: 'Churches', de: 'Kirchen', it: 'Chiese' },
  muzej: { hr: 'Muzeji', en: 'Museums', de: 'Museen', it: 'Musei' },
  free: { hr: 'Besplatan ulaz', en: 'Free entry', de: 'Freier Eintritt', it: 'Ingresso libero' },
};
type Filter = keyof typeof categories;

export default function Znamenitosti() {
  const { language: lang } = useLanguage();
  const [filter, setFilter] = useState<Filter>('all');
  const shown = ATTRACTIONS.filter(a => filter === 'all' || (filter === 'free' ? a.free : a.category === filter));
  return (
    <>
      <PageSEO
        title="Znamenitosti Zadra — što posjetiti | ZadarIQ"
        description="Vodič kroz znamenitosti Zadra: Morske orgulje, Pozdrav Suncu, Sv. Donat, Katedrala sv. Stošije, Rimski forum i više."
        path="/znamenitosti"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Znamenitosti Zadra',
          itemListElement: ATTRACTIONS.map((a, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'TouristAttraction',
              name: a.name.hr,
              description: a.description.hr,
              address: { '@type': 'PostalAddress', streetAddress: a.address, addressLocality: 'Zadar', addressCountry: 'HR' },
              isAccessibleForFree: a.free,
            },
          })),
        }}
      />

      <main className="iq-wrap outing">
        <OutingHeading motif="city"
          title={{ hr: 'Znamenitosti', en: 'Attractions', de: 'Sehenswürdigkeiten', it: 'Attrazioni' }[lang]}
          caption={{ hr: 'Od rimskog foruma do Morskih orgulja.', en: 'From the Roman Forum to the Sea Organ.',
            de: 'Vom Römischen Forum bis zur Meeresorgel.', it: 'Dal Foro romano all’Organo del mare.' }[lang]} />
        <div className="outing-row">
          <div className="outing-filters" role="group" aria-label={lang === 'hr' ? 'Vrsta znamenitosti' : 'Attraction type'}>
            {(Object.keys(categories) as Filter[]).map(key =>
              <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>{categories[key][lang]}</button>)}
          </div>
          <GuideLink to="/quest"><Compass size={17} />Zadar Quest</GuideLink>
        </div>
        <div className="outing-grid">
          {shown.map(a => {
            const Icon = icons[a.id];
            return (
              <article className="outing-card outing-body" key={a.id}>
                <div className="outing-row">
                  <span className="outing-icon"><Icon size={24} /></span>
                  {a.free && <span className="outing-kicker">{categories.free[lang]}</span>}
                </div>
                <h2 className="outing-title">{a.name[lang]}</h2>
                <p>{a.description[lang]}</p>
                <div className="outing-place">
                  <span><MapPin size={16} />{a.address}</span>
                  {a.hours && <span><Clock size={16} />{a.hours[lang]}</span>}
                </div>
                <div className="outing-foot">
                  <SourceLink href={a.mapUrl}>{{ hr: 'Otvori kartu', en: 'Open map', de: 'Zur Karte', it: 'Apri mappa' }[lang]}</SourceLink>
                </div>
              </article>
            );
          })}
        </div>
        <div className="outing-note">
          {{ hr: 'Radna vremena su okvirna. Prije posjeta provjeri raspored i cijene ulaznica.',
            en: 'Hours are indicative. Confirm opening times and ticket prices before visiting.',
            de: 'Öffnungszeiten ohne Gewähr. Bitte vor dem Besuch Zeiten und Eintrittspreise prüfen.',
            it: 'Gli orari sono indicativi. Verifica gli orari e i prezzi dei biglietti prima della visita.' }[lang]}
        </div>
      </main>
      <Footer />
    </>
  );
}
