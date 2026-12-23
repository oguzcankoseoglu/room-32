import { cleanTitles } from './rotation.js';

// Storage can contain partial records from older releases. Keep only the fields
// we use and recover each setting independently, especially practice notes.
const oneOf = (value, choices, fallback) => (choices.includes(value) ? value : fallback);
const validTempo = (n) => Number.isInteger(n) && n >= 35 && n <= 280;
const validDate = (s) =>
  typeof s === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);
const validTitle = (s) => typeof s === 'string' && s.length <= 200 && /[\p{L}\p{N}]/u.test(s);
function playerSettings(value) {
  return {
    bpm: validTempo(value.bpm) ? value.bpm : 100,
    instrument: oneOf(value.instrument, ['combo', 'melody', 'chords', 'bass', 'drums'], 'combo'),
    feel: oneOf(value.feel, ['steady', 'gap', 'trade'], 'steady'),
    meter: oneOf(value.meter, ['4/4', '3/4', 'backbeat'], '4/4'),
  };
}

export function recentPicks(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(([date, title]) => validDate(date) && validTitle(title)),
  );
}

export function readPreferences(raw) {
  const values = raw && typeof raw === 'object' ? raw : {};
  const custom = Array.isArray(values.custom)
    ? cleanTitles(values.custom.slice(0, 10000).filter((t) => validTitle(t) && t.length <= 120))
    : [];
  const own = values.own === true && custom.length >= 2;
  const logs = [];
  if (Array.isArray(values.logs)) {
    for (const entry of values.logs) {
      if (!validDate(entry?.date) || !validTitle(entry.tune)) continue;
      const log = {
        date: entry.date,
        tune: entry.tune,
        ...playerSettings(entry),
        notes: typeof entry.notes === 'string' ? entry.notes.slice(0, 1500) : '',
      };
      if (
        typeof entry.book === 'string' &&
        entry.book.length <= 256 &&
        Number.isInteger(entry.page) &&
        entry.page >= 1 &&
        entry.page <= 10000
      ) {
        log.book = entry.book;
        log.page = entry.page;
      }
      logs.push(log);
    }
  }
  return {
    ...playerSettings(values),
    custom,
    own,
    full: !own && values.full === true,
    picks: recentPicks(values.picks),
    logs,
    duration: oneOf(values.duration, [10, 20, 30], 20),
    written: oneOf(values.written, [0, 2, 9, 7], 0),
  };
}

export function readBookSettings(raw, defaults) {
  const settings = { ...defaults };
  if (!raw || !['outline', 'pages', 'index'].includes(raw.method)) return settings;
  settings.method = raw.method;
  for (const key of ['first', 'last', 'step']) {
    if (Number.isInteger(raw[key]) && raw[key] >= 1 && raw[key] <= defaults.last)
      settings[key] = raw[key];
  }
  if (typeof raw.index === 'string' && raw.index.length <= 2_500_000) settings.index = raw.index;
  if (typeof raw.excluded === 'string' && raw.excluded.length <= 60000)
    settings.excluded = raw.excluded;
  return settings;
}

export function validSavedChart(saved) {
  return (
    typeof saved?.text === 'string' &&
    saved.text.trim().length > 0 &&
    saved.text.length <= 16000 &&
    validTempo(saved.bpm) &&
    ['swing', 'ballad', 'bossa'].includes(saved.style) &&
    [3, 4].includes(saved.meter) &&
    (saved.shift === undefined || (Number.isInteger(saved.shift) && Math.abs(saved.shift) <= 6))
  );
}
