import { CityHeading } from '@/components/CityShell';
import { useLanguage } from '@/contexts/LanguageContext';
import { Database, Building2, Trophy, Film } from 'lucide-react';
import { Footer } from '@/components/Footer';

const sections = {
  hr: [
    {
      title: 'Javni izvori',
      icon: Database,
      items: [
        'DHMZ / Open-Meteo — vremenski podaci',
        'HAK — stanje na cestama',
        'Grad Zadar — komunalne obavijesti',
        'Jadrolinija i prijevoznički servisi — rasporedi',
      ],
    },
    {
      title: 'Poslovni podaci',
      icon: Building2,
      items: [
        'Poslovni subjekti (radna vremena, lokacije)',
        'Javna objava lokala može potvrditi jelovnik za određeni dan.',
        'Dojave i javne rasprave služe za pronalaženje ideja. Ponudu provjeravamo kod lokala ili organizatora.',
        'Ne prenosimo osobne priče, komentare, snimke zaslona ni podatke po kojima bi se netko mogao prepoznati.',
      ],
    },
    {
      title: 'Sportski rezultati',
      icon: Trophy,
      items: [
        'Javno dostupni sportski rezultati (rezultati su činjenice, ne autorski sadržaj)',
      ],
    },
    {
      title: 'Kino i događanja',
      icon: Film,
      items: [
        'Prikaz rasporeda uz poveznicu na izvor',
        'Aplikacija ne pohranjuje niti distribuira multimediju',
      ],
    },
  ],
  en: [
    {
      title: 'Public Sources',
      icon: Database,
      items: [
        'DHMZ / Open-Meteo — weather data',
        'HAK — road conditions',
        'City of Zadar — municipal notices',
        'Jadrolinija and transport services — schedules',
      ],
    },
    {
      title: 'Business Data',
      icon: Building2,
      items: [
        'Business entities (working hours, locations)',
        'A public announcement from a venue can confirm its menu for a specific day.',
        'Tips and public discussions suggest leads. We check the details with the venue or organiser.',
        'We do not republish personal stories, comments, screenshots or details that could identify an individual.',
      ],
    },
    {
      title: 'Sports Results',
      icon: Trophy,
      items: [
        'Publicly available sports results (results are facts, not copyrighted content)',
      ],
    },
    {
      title: 'Cinema & Events',
      icon: Film,
      items: [
        'Schedule display with links to source',
        'The application does not store or distribute multimedia',
      ],
    },
  ],
};

export default function DataSources() {
  const { language } = useLanguage();
  const lang = language === 'hr' ? 'hr' : 'en';
  const data = sections[lang];

  return (
    <div className="city-page medium">
      <CityHeading title={lang === 'hr' ? 'Izvori podataka' : 'Data sources'} back="/" section="ZadarIQ" />
      <main className="city-content city-grid">
        <section className="bg-card border border-border rounded-2xl p-4 text-sm">
          <h2 className="font-bold mb-2">{lang === 'hr'?'Karta i adrese':'Map and addresses'}</h2>
          <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL</a>
          <p><a className="underline" href="https://geoportal.dgu.hr/cms/podaci-i-servisi/" target="_blank" rel="noopener noreferrer">Državna geodetska uprava · INSPIRE Adrese</a></p>
          <p className="mt-2">{lang==='hr'?'Točka adrese može označavati zgradu ili centar. Ulaz pojedine trgovine može biti na drugoj strani. Ako nema pouzdane točke, otvaramo pretragu po nazivu i adresi.':'Address points may refer to a building. If a location is uncertain, the link opens an address search.'}</p>
        </section>
        {data.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.title} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className="h-4 w-4 text-accent" />
                <h2 className="text-sm font-semibold text-foreground">{section.title}</h2>
              </div>
              <ul className="space-y-1.5">
                {section.items.map((item) => (
                  <li key={item} className="text-xs text-muted-foreground leading-relaxed pl-6 relative before:content-['•'] before:absolute before:left-2 before:text-accent">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        <p className="city-full text-sm text-muted-foreground">
          {lang === 'hr'
            ? 'Ova aplikacija ne predstavlja službenu stranicu nijedne institucije.'
            : 'This application does not represent the official website of any institution.'}
        </p>
      </main>
      <Footer />
    </div>
  );
}
