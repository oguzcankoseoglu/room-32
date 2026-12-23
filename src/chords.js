// Pitches and slash basses are absolute pitch classes. Extensions keep their
// octave so a ninth can be voiced above the seventh rather than as a second.
const chordRoots = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const chordSpellings = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const sharpSpellings = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const chordDegree = { 2: 2, 4: 5, 5: 7, 6: 9, 9: 14, 11: 17, 13: 21 };

function chordPitch(note) {
  const offset = note[1] === 'b' ? -1 : note[1] === '#' ? 1 : 0;
  return (chordRoots[note[0]] + offset + 12) % 12;
}

function chordText(raw) {
  return raw
    .normalize('NFKC')
    .replace(/[♯＃]/g, '#')
    .replace(/♭/g, 'b')
    .replace(/♮/g, '')
    .replace(/[‐‑‒–—−]/g, '-')
    .replace(/[∆△▲]/g, 'Δ')
    .replace(/[Ø∅]/g, 'ø')
    .replace(/[│┃¦]/g, '|')
    .replace(/[‖𝄁𝄂𝄃𝄆𝄇]/gu, '|')
    .replace(/𝄎/gu, '%')
    .replace(/\|:|:\|/g, '|')
    .replace(/N\.\s*C\.?/gi, 'N.C.')
    .replace(/[ \t]*\/[ \t]*/g, '/')
    .replace(/[ \t]+(?=\((?:[b#][59]|[b#]1[13]|alt|maj7|sus))/gi, '')
    .replace(/\(([^()\n|]+)\)/g, (_, group) => '(' + group.replace(/[ ,]/g, '') + ')');
}

function chordIntervals(suffix) {
  const quality = suffix
    .replace(/\(([^()]+)\)/g, '$1')
    .replace(/M(?![AaIi])/g, 'maj')
    .toLowerCase()
    .replace(/major|ma(?!j)/g, 'maj')
    .replace(/^mi(?:nor|n)?/, 'm')
    .replace(/^-/, 'm')
    .replace(/δ/g, 'maj')
    .replace('6/9', '69')
    .replace(/^sus(2|4)?(7|9|11|13)/, '$2sus$1');
  const match = /^(mmaj|maj|m|dim|o|°|ø|aug|\+|dom)?(69|13|11|9|7|6|5|4|2)?(sus[24]?)?(.*)$/.exec(
    quality,
  );
  if (!match) return null;
  const [, type, number, suspension, modifiers] = match;
  const degree = Number(number || 0);
  const diminished = ['dim', '°', 'o', 'ø'].includes(type);
  const minor = type === 'm' || type === 'mmaj';
  const majorSeventh = type === 'maj' || type === 'mmaj';
  const augmented = type === '+' || type === 'aug';
  if (
    (degree === 5 && (type || suspension || modifiers)) ||
    (diminished && degree && degree !== 7) ||
    (suspension && (minor || augmented || diminished))
  )
    return null;

  const tones = new Map([
    [1, 0],
    [5, diminished ? 6 : augmented ? 8 : 7],
  ]);
  if (suspension) tones.set(3, suspension === 'sus2' ? 2 : 5);
  else if (degree !== 5) tones.set(3, minor || diminished ? 3 : 4);
  if ([2, 4, 6].includes(degree)) tones.set(degree, chordDegree[degree]);
  if (degree === 69) tones.set(6, 9);
  if (degree === 69) tones.set(9, 14);
  const extension = [7, 9, 11, 13].includes(degree);
  if (
    extension ||
    type === 'ø' ||
    type === 'dom' ||
    (!degree && (suffix.includes('Δ') || type === 'mmaj'))
  ) {
    tones.set(7, majorSeventh ? 11 : diminished && type !== 'ø' ? 9 : 10);
  }
  if (extension && degree >= 9) tones.set(9, 14);
  if (degree === 11 || (degree === 13 && minor)) tones.set(11, 17);
  if (degree === 13) tones.set(13, 21);

  let rest = modifiers;
  while (rest) {
    const mod = /^(alt|add(?:13|11|9|6|4|2)|no[35]|[b#+-](?:13|11|9|5)|\+$)/.exec(rest)?.[0];
    if (!mod) return null;
    if (mod === 'alt') {
      tones.set(7, 10);
      tones.delete(5);
      tones.delete(9);
      tones.set('b9', 13);
      tones.set('#9', 15);
      tones.set('b13', 20);
    } else if (mod.startsWith('no')) {
      tones.delete(Number(mod.slice(2)));
    } else if (mod.startsWith('add')) {
      const n = Number(mod.slice(3));
      tones.set(n, chordDegree[n]);
    } else {
      const n = Number(mod.slice(1) || 5);
      tones.delete(n);
      tones.set(mod, chordDegree[n] + ('b-'.includes(mod[0]) ? -1 : 1));
    }
    rest = rest.slice(mod.length);
  }
  return [...new Set(tones.values())].sort((a, b) => a - b);
}

function chordSymbol(token) {
  if (/^N[./]?C\.?$/i.test(token)) return null;
  if (!token || token.length > 64) return undefined;
  const parts = /^([A-Ga-g])([b#]?)(.*?)(?:\/([A-Ga-g])([b#]?))?$/.exec(token);
  if (!parts) return undefined;
  const [, letter, accidental, suffix, bassLetter, bassAccidental] = parts;
  const intervals = chordIntervals(suffix);
  if (!intervals) return undefined;
  const root = letter.toUpperCase() + accidental;
  const bass = bassLetter && bassLetter.toUpperCase() + bassAccidental;
  return {
    root: chordPitch(root),
    intervals,
    bass: bass ? chordPitch(bass) : null,
    label: root + suffix + (bass ? '/' + bass : ''),
  };
}

// A page turn belongs to a position in the form. It must not reset the beat,
// introduce a rest, or break a repeat sign at the top of the next page.
export function performanceChart(text, availablePages = 1) {
  if (typeof text !== 'string' || text.length > 16000)
    throw Error('Use up to 16,000 characters for one chart.');
  if (!text) return { bars: [], missing: [], starts: [] };
  const pages = chordText(text).split(/^[ \t]*---[ \t]*$/m);
  if (pages.length > availablePages) throw Error('There is no next PDF page for that page break.');
  const starts = [],
    labels = [];
  for (const page of pages) {
    const raw = page
      .split(/[|\r\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!raw.length) throw Error('Put at least one bar on each side of a page break.');
    starts.push(labels.length);
    labels.push(...raw);
  }
  const missing = labels.map((label) => label === '?');
  const bars = parseChart(labels.map((label, i) => (missing[i] ? 'N.C.' : label)).join('|'));
  return { bars, missing, starts };
}

export function parseChart(text) {
  if (typeof text !== 'string' || text.length > 16000)
    throw Error('Use up to 16,000 characters for one chart.');
  const bars = [];
  for (const raw of chordText(text).split(/[|\r\n]/)) {
    const bar = raw.trim();
    if (!bar) continue; // outer and double barlines
    if (bars.length >= 512) throw Error('Use up to 512 bars in one chart.');
    const where = 'Bar ' + (bars.length + 1);
    if (bar === '%') {
      if (!bars.length) throw Error(where + ' needs chords before you can repeat it with %.');
      bars.push(
        bars.at(-1).map((chord) => chord && { ...chord, intervals: [...chord.intervals] }),
      );
      continue;
    }
    const names = bar.split(/[,\s]+/);
    if (names.length > 4) throw Error(where + ' has more than four chords. Split it with |.');
    bars.push(
      names.map((name) => {
        if (name === '%')
          throw Error(where + ' must use % on its own to repeat the previous bar.');
        const chord = chordSymbol(name);
        if (chord === undefined)
          throw Error(
            where + ' has an unknown chord “' + name.slice(0, 40) + '”. Try Dm7, G7 or N.C.',
          );
        return chord;
      }),
    );
  }
  if (!bars.length) throw Error('Enter at least one bar, for example Dm7 G7 | Cmaj7.');
  return bars;
}

// Prefer familiar key signatures for the written part of the arrangement.
export function transposedKey(key, shift) {
  const [note, kind] = key.replace('♭', 'b').replace('♯', '#').split(' ');
  const root = (chordPitch(note) + (shift % 12) + 12) % 12;
  const sharp = (kind === 'minor' ? [1, 4, 6, 8, 11] : [2, 4, 7, 9, 11]).includes(root);
  const names = sharp ? sharpSpellings : chordSpellings;
  const label = names[root].replace('b', '♭').replace('#', '♯') + ' ' + kind;
  return { label, names };
}

export function displayChord(chord, shift = 0, spellings = chordSpellings) {
  if (chord === null) return 'N.C.';
  if (!Number.isInteger(shift)) throw Error('Transpose by a whole number of semitones.');
  if (shift % 12 === 0) return chord.label;
  const name = (pitch) => spellings[(pitch + (shift % 12) + 12) % 12];
  const suffix = chord.label.replace(/^[A-G][b#]?/, '').replace(/\/[A-G][b#]?$/, '');
  return name(chord.root) + suffix + (chord.bass === null ? '' : '/' + name(chord.bass));
}

function scanChordRow(line) {
  // OCR often reads a thin barline as an isolated I or l and raised sevens
  // as a separate word. Repair only adjacent pieces of a chord symbol.
  return chordText(line)
    .replace(/^\s*(?:\[[A-Z]\]|[A-Z]:|\d+[.)])\s*/i, '')
    .replace(/(^|\s)[Il](?=\s|$)/g, '$1|')
    .replace(/([A-G])\s+([b#])(?=\s|[0-9mΔø°+\-|]|$)/g, '$1$2')
    .replace(
      /([A-G][b#]?)\s+(?=(?:maj|min|dim|aug|sus|m|Δ|ø|°|[-+])[0-9(\s|]|(?:maj|min|dim|aug|sus|m|Δ|ø|°|[-+])$)/gi,
      '$1',
    )
    .replace(/([A-G][#b]?(?:maj|min|dim|aug|sus|m|Δ|ø|°|[-+])?)\s+(?=\d)/gi, '$1')
    .replace(/([A-G][#b]?(?:m|maj|[-+])?[679])\s+(?=[b#](?:5|9|11|13))/gi, '$1')
    .replace(/([A-G][b#]?(?:m|maj|[-+])?)(?:[Tt]|\?)(?=\s|\||$)/g, (_, root) => root + '7')
    .replace(/([A-G][b#]?)0(?=7)/g, '$1ø')
    .replace(/([A-G][b#]?)(?:maj|Maj)T(?=\s|\||$)/g, '$1maj7');
}

// A question mark reserves one full measure for the player to check.
// Keep it separate from N.C., which is an intentional rest in the score.
export function scanDraft(measures) {
  if (!measures.length) return '';
  let recognized = 0;
  const labels = measures.map((raw, i) => {
    const label = scanChordRow(raw).trim();
    if (label === '%' && i > 0) return '%';
    if (!label || label.includes('|') || !/^(?:[A-G]|N[.\/]?C)/.test(label)) return '?';
    try {
      const [bar] = parseChart(label);
      recognized++;
      return bar.map((chord) => displayChord(chord)).join(' ');
    } catch {
      return '?';
    }
  });
  return recognized >= Math.max(2, measures.length / 8) ? labels.join(' | ') : '';
}

export function extractChords(lines) {
  const bars = [];
  // Some PDFs put an entire chord in each separate text row. In that case
  // the context distinguishes a plain major triad from a section marker.
  const isolated =
    lines.length > 1 &&
    lines.every((row) => {
      const symbol = chordText(row).trim();
      return symbol === '%' || (/^[A-G]/.test(symbol) && chordSymbol(symbol) !== undefined);
    });
  for (const raw of lines) {
    const line = scanChordRow(raw);
    const explicit = line.includes('|');
    const groups = explicit ? line.split('|') : line.split(/\s+/);
    const found = [];
    let misses = 0;
    for (const group of groups) {
      const tokens = group
        .trim()
        .split(/[,\s]+/)
        .filter(Boolean);
      if (tokens.length === 0) continue;
      if (tokens.length > 4) {
        misses += tokens.length;
        continue;
      }
      if (tokens.length === 1 && tokens[0] === '%') {
        if (found.length || bars.length) found.push('%');
        continue;
      }
      const labels = [];
      for (const token of tokens) {
        const cleaned = token
          .replace(/^[([{]+|[\]}.,;:]+$/g, '')
          .replace(/^([A-G])B(?=\d|m|Δ)/, '$1b');
        const chord = /^(?:[A-G]|N[./]?C)/.test(cleaned) ? chordSymbol(cleaned) : undefined;
        if (chord === undefined) {
          misses++;
          continue;
        }
        labels.push(chord === null ? 'N.C.' : chord.label);
      }
      if (labels.length) found.push(labels.join(' '));
    }
    // A lone A or B is usually a section label. A stray chord in a line of
    // lyrics is less useful than skipping the line and letting the player edit.
    if (
      !found.length ||
      (found.length === 1 && /^[A-G]$/.test(found[0]) && !explicit && !isolated)
    )
      continue;
    if (misses && misses >= found.length) continue;
    if (bars.length + found.length > 512) throw Error('Use up to 512 bars on one page.');
    bars.push(...found);
  }
  return bars.join(' | ');
}
