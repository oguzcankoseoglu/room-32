// Calendar days, not elapsed 24-hour windows. Local midnight can be 23 or 25 hours away.
const DAY = 86400000;
export function localDay(now = new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
}
export function dateKey(day) {
  return new Date(day * DAY).toISOString().slice(0, 10);
}
export function dayFromKey(key) {
  const d = Date.parse(key + 'T00:00:00Z') / DAY;
  if (!Number.isInteger(d) || dateKey(d) !== key) throw Error('Use a valid YYYY-MM-DD date.');
  return d;
}
export function identity(name) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}
export function cleanTitles(titles) {
  const unique = new Map();
  for (const raw of titles) {
    const title = raw
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
    const id = identity(title);
    if (id && !unique.has(id)) unique.set(id, title);
  }
  return [...unique.values()];
}

// A reproducible Fisher-Yates shuffle. Walk the deck once before repeating it.
// The final card is always different from the first, even with a two-song list.
export function makeDeck(titles) {
  const deck = cleanTitles(titles);
  if (deck.length < 2) throw Error('Choose at least two different tunes.');
  let seed = 0x7f4a7c15;
  for (let i = deck.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = Math.floor(((seed >>> 0) / 4294967296) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function pick(titles, day, yesterday = '') {
  const deck = makeDeck(titles);
  const position = ((day % deck.length) + deck.length) % deck.length;
  // A list edit can put the actual previous pick at today's position.
  // Move backwards so tomorrow's normal pick is still available for N > 2.
  return identity(deck[position]) === identity(yesterday)
    ? deck[(position + deck.length - 1) % deck.length]
    : deck[position];
}
