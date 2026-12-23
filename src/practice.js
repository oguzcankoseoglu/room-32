// Only accept fields musicians can adjust in the player. Keep tempo, transposition
// and chord edits on their own chart. Count-in and balance travel with the player.
export function readPractice(raw) {
  const valid = (key, values, initial) => (values.includes(raw?.[key]) ? raw[key] : initial);
  const settings = {
    countIn: valid('countIn', [0, 1, 2], 1),
    choruses: valid('choruses', [0, 1, 2, 3, 4, 5, 6, 8, 12, 16, 24, 32], 0),
    stepBpm: valid('stepBpm', [0, 1, 2, 3, 4, 5, 10], 0),
  };
  for (const id of ['piano', 'bass', 'drums']) {
    const n = raw?.[id + 'Level'];
    settings[id + 'Level'] = Number.isInteger(n) && n >= 0 && n <= 100 ? n : 100;
  }
  return settings;
}

// Rebuild lists from known IDs every time. Keep PDF and built-in lists separate.
// PDF lists contain page numbers only, never titles, chords or filenames.
export function readShelf(raw, known) {
  const select = (value) => {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.slice(0, 10000).filter((id) => known.has(id)))];
  };
  return { starred: select(raw?.starred), order: select(raw?.order) };
}

export function changeOrder(ids, id, action) {
  const current = ids.indexOf(id);
  if (action === 'toggle') return current < 0 ? [...ids, id] : ids.filter((value) => value !== id);
  const target = current + (action === 'up' ? -1 : 1);
  if (!['up', 'down'].includes(action) || current < 0 || target < 0 || target >= ids.length)
    return ids;
  const next = ids.slice();
  [next[current], next[target]] = [next[target], next[current]];
  return next;
}
