import assert from 'node:assert/strict';
import test from 'node:test';
import { parseChart, displayChord, extractChords, transposedKey } from '../src/chords.js';

const one = (symbol) => parseChart(symbol)[0][0];

test('named keys and slash basses follow both concert and horn transpositions', () => {
  const { label, names } = transposedKey('G minor', 4);
  assert.equal(label, 'B minor');
  assert.equal(displayChord(one('D7/F#'), 4, names), 'F#7/A#');
  assert.equal(transposedKey('B♭ blues', -2).label, 'A♭ blues');
  assert.equal(transposedKey('E♭ major', -4).label, 'B major');
  for (const key of ['C minor', 'G major', 'F blues', 'B♭ major']) {
    for (let n = -6; n <= 15; n++)
      assert.deepEqual(transposedKey(key, n), transposedKey(key, n + 12));
  }
});

test('bars, newlines, rests and independent repeated bars', () => {
  const song = parseChart('|: Dm7 G7 | Cmaj7 | % :|\r\nN.C. Bb7#11 || NC | %');
  assert.deepEqual(
    song.map((bar) => bar.length),
    [2, 1, 1, 2, 1, 1],
  );
  assert.deepEqual(song[0][0], { root: 2, intervals: [0, 3, 7, 10], bass: null, label: 'Dm7' });
  assert.deepEqual(song[1], song[2]);
  assert.notEqual(song[1][0].intervals, song[2][0].intervals);
  assert.equal(song[3][0], null);
  assert.deepEqual(song[5], [null]);
  assert.equal(parseChart('C F G C')[0].length, 4);
});

test('common jazz spellings produce semitone intervals', () => {
  for (const [symbols, tones] of [
    ['CM7 Cmaj7 CΔ C△7 C∆7 CMA7', [0, 4, 7, 11]],
    ['Cm7 Cmin7 C−7 Cmi7', [0, 3, 7, 10]],
    ['Cø CØ7 Cm7b5 C-7(♭5)', [0, 3, 6, 10]],
    ['Co7 C°7 Cdim7', [0, 3, 6, 9]],
    ['Cdim C°', [0, 3, 6]],
    ['C+ Caug', [0, 4, 8]],
    ['C7+ C7#5 C+7', [0, 4, 8, 10]],
    ['C6/9 C69 C6add9', [0, 4, 7, 9, 14]],
    ['Cm6/9', [0, 3, 7, 9, 14]],
    ['Cm(maj7) CmM7 C-Δ7', [0, 3, 7, 11]],
    ['C7sus4 Csus7 C7sus', [0, 5, 7, 10]],
    ['Cadd9', [0, 4, 7, 14]],
    ['C7(b9,#11) C7b9#11', [0, 4, 7, 10, 13, 18]],
    ['C13', [0, 4, 7, 10, 14, 21]],
    ['C9b5', [0, 4, 6, 10, 14]],
  ]) {
    for (const symbol of symbols.split(' '))
      assert.deepEqual(one(symbol).intervals, tones, symbol);
  }
  assert.ok(one('C7alt').intervals.includes(10));
});

test('transpose root and slash bass without moving altered degrees or 6/9', () => {
  assert.equal(displayChord(null, 2), 'N.C.');
  assert.equal(displayChord(one('B♭6/9 / F'), 2), 'C6/9/G');
  assert.equal(displayChord(one('F♯m7♭5/C'), -2), 'Em7b5/Bb');
  assert.equal(displayChord(one('C7#11/G#'), -14), 'Bb7#11/Gb');
  assert.equal(displayChord(one('C#Δ7'), 12), 'C#Δ7');
  assert.equal(one('Cb/E#').root, 11);
  assert.equal(one('Cb/E#').bass, 5);
});

test('chart errors identify the affected bar and give editing guidance', () => {
  assert.throws(() => parseChart(' || '), /at least one bar/i);
  assert.throws(() => parseChart('% | C'), /Bar 1.*repeat/);
  assert.throws(() => parseChart('Dm7 | % G7'), /Bar 2.*own/);
  assert.throws(() => parseChart('Dm7 G7 | C D E F G'), /Bar 2.*four/);
  for (const bad of ['H7', 'G7foo', 'G7/H', 'C14', 'Am7/X', 'G7()']) {
    assert.throws(() => parseChart('C|%\n' + bad), /Bar 3.*unknown chord/);
  }
});

test('extract chord lines conservatively from mixed PDF/OCR text', () => {
  assert.equal(
    extractChords(['A Night in Tunisia', 'Words by A Singer', '[A]', 'A', 'I saw a dream', '123']),
    '',
  );
  assert.equal(
    extractChords([
      '[A] | D - 7 G 7 | C Δ 7 | % | B♭7#11 |',
      'F♯m7♭5 B7b9',
      'Em7 / B | A7 | N.C.',
    ]),
    'D-7 G7 | CΔ7 | % | Bb7#11 | F#m7b5 | B7b9 | Em7/B | A7 | N.C.',
  );
  assert.equal(
    extractChords(['D07 I GT I Cmaj7', 'E♭Δ7  F-7 B♭7']),
    'Dø7 | G7 | Cmaj7 | EbΔ7 | F-7 | Bb7',
  );
  const chart = extractChords(['% | C | Dm7 G7 | % | F6/9 | G7(♭9, ♯11)']);
  assert.deepEqual(
    parseChart(chart).map((bar) => bar.length),
    [1, 2, 2, 1, 1],
  );
});

test('single-symbol PDF rows keep bare triads and attached alterations', () => {
  assert.equal(extractChords(['C', 'F', 'G7', 'C']), 'C | F | G7 | C');
  assert.equal(extractChords(['CΔ7 G7 (b9) | Cm7 F7']), 'CΔ7 G7(b9) | Cm7 F7');
});

import { performanceChart } from '../src/chords.js';

test('joined pages preserve time and chord repeats even across the paper break', () => {
  const { bars, starts, missing } = performanceChart(
    'Cm7 | F7\r\n---\r\n% | Bbmaj7 | ?\n --- \n N.C. | Dm7 G7',
    3,
  );
  assert.deepEqual(starts, [0, 2, 5]);
  assert.deepEqual(missing, [false, false, false, false, true, false, false]);
  assert.equal(bars.length, 7);
  assert.equal(bars[2][0].label, 'F7');
  assert.deepEqual(bars[4], [null]);
  assert.equal(bars[6].length, 2);
});
test('page boundaries must have changes on each side and stay inside the book', () => {
  assert.throws(() => performanceChart('C7\n---\nAm7', 1), /next PDF page/);
  assert.throws(() => performanceChart('C7\n---\n', 2), /each side/);
  assert.throws(() => performanceChart('C7\n---\n---\nDm7', 3), /each side/);
  assert.throws(() => performanceChart('C7|'.repeat(512) + '\n---\nF7', 2), /512/);
  assert.deepEqual(performanceChart(''), { bars: [], missing: [], starts: [] });
});
