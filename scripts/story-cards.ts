import type { Plugin } from 'vite';
import { stories, type Story } from '../src/lib/discover/stories';
import { assertEditorialReview, assertLunchReview, assertStoryReview } from './otkrica/review';
import { films } from '../src/lib/watch/films';
import { series } from '../src/lib/watch/series';
import { launchPhotos, photoPath } from '../src/lib/photos/collection';

type Card = Pick<Story,'title'|'summary'|'image'> & {path:string};
const byPath = new Map<string, Card>();
for (const s of stories) {
  const path = '/otkrice/' + s.slug;
  byPath.set(path, {...s,path});
}
for (const item of [...films, ...series]) {
  const path = '/gledaj/' + item.id;
  byPath.set(path, { path, title: item.title, summary: item.hook, image: 'zadar' });
}
for(const [path,title,summary,image] of [
  ['/pozadine','Zadar na ekranu','Poklon tjedna na ZadarIQ-u. Besplatno preuzmi pozadinu za mobitel ili računalo, bez prijave.','zadar'],
  ['/autori','Autorski kutak','Pogledaj izložbe fotografa i odaberi besplatnu zadarsku pozadinu za svoj ekran.','zadar'],
  ['/autori/zadariq','ZadarIQ · Izložba pozadina','Galeb nad zelenim morem i šetnica na jugu. Preuzmi potpisane pozadine za mobitel ili računalo.','zadar'],
  ['/gledaj','Što gledati večeras?', 'Filmovi i serije kod kuće ili kino u Zadru. Odaberi prema vremenu i raspoloženju.', 'zadar'],
  ['/marenda','Gdje na marendu u Zadru i okolici?','Istraži jelovnike i cijene, nazovi lokal i dogovori marendu s ekipom.','marenda'],
  ['/emergency','Hitne službe i defibrilatori u Zadru','Hitni brojevi i četiri lokacije defibrilatora na zadarskom Poluotoku.','zadar'],
  ['/izleti','Gdje na izlet iz Zadra?','Tri ideje za ovaj tjedan, s polazištima i prijedlozima za put.','izleti'],
  ['/puls','Puls grada','Kakva je gužva? Pogledaj svježe dojave i javi kako je u tvom dijelu Zadra.','zadar'],
  ['/radar','Radar Zadar','Pogledaj što radi u nedjelju, odaberi vrijeme dolaska i pronađi najbližu poslovnicu.','zadar'],
  ['/events','Događanja u Zadru','Prolistaj najave, provjeri termine i pošalji prijedlog ekipi.','zadar'],
  ['/prognoza','Prognoza za Zadar','Kad će kiša, kako puše i kad je najbolje prošetati uz more?','zadar'],
  ['/grad','Gradski vodič za Zadar','Radno vrijeme, dežurstva, događanja i prognoza na jednom mjestu.','zadar'],
] as const) byPath.set(path,{path,title,summary,image});
for (const item of launchPhotos) {
  const path=photoPath(item.id);
  byPath.set(path, {path,title:item.title,summary:item.story+' Besplatno preuzmi pozadinu za računalo ili mobitel.',image:item.id});
}

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function withStory(html: string, story: Card) {
  const url = 'https://www.zadariq.city' + story.path;
  const title = escapeHtml(story.title + ' · ZadarIQ');
  const description = escapeHtml(story.summary);
  const cover = ['/pozadine','/autori','/autori/zadariq'].includes(story.path) ? launchPhotos[0] : launchPhotos.find(p=>photoPath(p.id)===story.path);
  const image = 'https://www.zadariq.city' + (cover?.preview ?? '/otkrica/'+escapeHtml(story.image)+'.jpg');
  return html
    .replace(/<title data-rh="true">.*?<\/title>/, () => `<title data-rh="true">${title}</title>`)
    .replace(/(rel="canonical" href=")[^"]*/g, (_, prefix) => prefix + url)
    .replace(/(property="og:url" content=")[^"]*/g, (_, prefix) => prefix + url)
    .replace(/(property="og:type" content=")[^"]*/g, (_, prefix) => prefix + 'article')
    .replace(/("(?:og:|twitter:)?description" content=")[^"]*/g, (_, prefix) => prefix + description)
    .replace(/("(?:og:|twitter:)title" content=")[^"]*/g, (_, prefix) => prefix + title)
    .replace(/("(?:og:|twitter:)image" content=")[^"]*/g, (_, prefix) => prefix + image);
}

function pathOnly(url = '') {
  return url.split('?')[0].replace(/\/$/, '');
}

// Link-preview crawlers often read only the original HTML. Keep the SPA and
// its hashed assets intact, changing just the head for each known story.
export function storyCards(): Plugin {
  return {
    name: 'zadariq-story-cards',
    configResolved(config) {
      if (config.command === 'build') {
        assertStoryReview();
        assertEditorialReview();
        assertLunchReview();
      }
    },
    enforce: 'post',
    transformIndexHtml(html, context) {
      const story = context.server && byPath.get(pathOnly(context.originalUrl));
      return story ? withStory(html, story) : html;
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset' || typeof index.source !== 'string') {
        this.error('Missing built index.html for discovery cards');
      }
      for (const [pathname, story] of byPath) {
        this.emitFile({
          type: 'asset',
          fileName: pathname.slice(1) + '/index.html',
          source: withStory(index.source, story),
        });
      }
    },
    configurePreviewServer(server) {
      // Vite 5 otherwise falls back to the root index for URLs without a slash.
      server.middlewares.use((req, _res, next) => {
        const path = pathOnly(req.url);
        if (byPath.has(path)) req.url = path + '/index.html';
        next();
      });
    },
  };
}
