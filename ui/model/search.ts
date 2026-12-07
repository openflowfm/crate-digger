import { CATALOGUE } from './fixtures';
import type { Find } from './types';

const aliases = new Map(Object.entries({
  drum: ['drums'], breakbeats: ['breakbeat'], breaks: ['breakbeat'], jazzy: ['jazz'],
  lofi: ['dusty', 'hip'], hazy: ['ambient', 'dusty'], atmospheric: ['ambient'],
  ambience: ['ambient'], textures: ['texture'], crackle: ['texture'], keyboard: ['keys'],
  brushed: ['brush'], drums: ['drums', 'breakbeat'],
}));
const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const ignored = new Set('a an the i my some something like want find me with in on at that of and from for sounds bpm'.split(' '));

export function searchCatalogue(text: string, freesound: boolean): Find[] {
  const terms = [...new Set(words(text.replace(/lo[- ]fi/gi, 'lofi')).filter(word => !ignored.has(word)))];
  if (!terms.length) return [];
  const ranked = CATALOGUE.filter(find => find.source !== 'fs' || freesound).map(find => {
    const titles = words([find.title, find.creator, ...find.tracks.map(track => track.title)].join(' '));
    const metadata = [...titles, ...find.tags, find.year, String(find.analysis?.tempo?.bpm ?? '')].filter((v): v is string => !!v);
    const score = terms.reduce((sum, word) => {
      if (titles.includes(word)) return sum + 6;
      if (metadata.includes(word)) return sum + 4;
      if (aliases.get(word)?.some(term => metadata.includes(term))) return sum + 3;
      if (word.length >= 2 && metadata.some(term => term.startsWith(word))) return sum + 1;
      return sum;
    }, 0);
    return { find, score };
  });
  return ranked.filter(match => match.score > 0).sort((a, b) => b.score - a.score).map(match => match.find);
}
