import { identity, pick } from './rotation.js';
// Select by title, not page number. A multi-page song is a single draw.
export function makeBookSet(entries, day, yesterday = '') {
  const songs = new Map();
  for (const entry of entries) {
    const id = identity(entry.title);
    if (id && !songs.has(id)) songs.set(id, entry);
  }
  if (!songs.size) throw Error('This selection has no usable titles.');
  const titles = Array.from(songs.values(), (e) => e.title);
  const title = titles.length === 1 ? titles[0] : pick(titles, day, yesterday);
  const daily = songs.get(identity(title));
  const others = Array.from(songs.values()).filter(
    (e) => e !== daily && identity(e.title) !== identity(yesterday),
  );
  // Bonus tunes use a different shuffle on each visit. The daily tune stays fixed.
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return { daily, others, count: songs.size };
}

export function skippedPages(text, total) {
  const pages = new Set();
  for (const piece of text.split(',')) {
    if (!piece.trim()) continue;
    const match = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(piece);
    const a = Number(match?.[1]),
      b = Number(match?.[2] ?? a);
    if (!match || a < 1 || b < a || b > total)
      throw Error('Use PDF page numbers or ranges, for example 1-4, 12.');
    for (let i = a; i <= b; i++) pages.add(i);
  }
  return [...pages];
}
