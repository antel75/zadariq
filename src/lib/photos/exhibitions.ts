import type { GalleryEntry } from './client';
import { authorLink } from './weekly';

// Use only the approved public credit, never an account name or invitation code.
// Preserve distinct diacritics and escape separators so two credits cannot silently merge.
function slugFor(author: string) {
  const slug = author.normalize('NFC').trim().toLocaleLowerCase('hr')
    .replace(/[^\p{L}\p{N}\s]/gu, char => '~' + char.codePointAt(0)!.toString(16) + '~')
    .replace(/\s+/gu, '-');
  return slug === 'prijava' ? '~prijava' : slug;
}

export function authorPath(author: string) {
  return '/autori/' + encodeURIComponent(slugFor(author));
}

const brala = 'Filip Brala';

export function defaultPortfolio(author: string) {
  return slugFor(author) === slugFor(brala) ? 'https://www.filipbrala.com/' : '';
}

export type Exhibition = {
  author: string;
  path: string;
  shots: GalleryEntry[];
  link: ReturnType<typeof authorLink>;
};

// useWallpapers supplies public, released photographs in newest-first order.
// An intentionally blank link on the latest work supersedes previous links.
export function exhibitions(shots: GalleryEntry[]) {
  const groups = new Map<string, Exhibition>();
  for (const shot of shots) {
    if (shot.illustration || !shot.author.trim()) continue;
    const slug = slugFor(shot.author);
    const current = groups.get(slug);
    if (current) current.shots.push(shot);
    else groups.set(slug, {
      author: shot.author, path: authorPath(shot.author), link: authorLink(shot), shots: [shot],
    });
  }
  return groups;
}

// The prepared profile is accessible by its own address only. The index lists
// photographers as soon as their first reviewed photograph becomes public.
export function preparedProfile(slug: string): Exhibition | undefined {
  if (slug !== slugFor(brala)) return;
  return { author: brala, path: authorPath(brala), shots: [], link: authorLink({ portfolio: defaultPortfolio(brala) }) };
}
