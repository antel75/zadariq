import type { Plugin } from 'vite';
import { stories, type Story } from '../src/lib/discover/stories';

const byPath = new Map(stories.map((s) => ['/otkrice/' + s.slug, s]));

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function withStory(html: string, story: Story) {
  const url = 'https://www.zadariq.city/otkrice/' + story.slug;
  const title = escapeHtml(story.title + ' · ZadarIQ');
  const description = escapeHtml(story.summary);
  const image = 'https://www.zadariq.city/otkrica/' + escapeHtml(story.image) + '.jpg';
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
