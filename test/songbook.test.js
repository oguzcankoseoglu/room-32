import { phrases } from '../src/phrases.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { songbook } from '../src/songbook.js';
import { parseChart } from '../src/chords.js';
import { pick, identity } from '../src/rotation.js';

const titles = songbook.map((song) => song.title);
test('playable arrangements are credited, distinct entries from the publisher index', () => {
  const catalogue = JSON.parse(readFileSync(new URL('../standards.json', import.meta.url))).map(
    (e) => e.title,
  );
  assert.equal(new Set(titles.map(identity)).size, titles.length);
  assert.ok(titles.length >= 20);
  for (const song of songbook) {
    assert.ok(catalogue.includes(song.title), song.title);
    assert.ok(song.composer && song.recording && song.key);
    assert.ok(['swing', 'ballad', 'bossa'].includes(song.style));
    assert.ok(song.bpm >= 35 && song.bpm <= 280);
  }
});
test('every one-tap loop covers a contiguous section with real changes', () => {
  for (const { title, starts, text, form } of songbook) {
    const bars = parseChart(text);
    assert.equal(starts.map((s) => s.letter).join(''), form);
    let at = 1;
    for (const { first, last } of starts) {
      assert.equal(first, at, title);
      assert.ok(last >= first);
      assert.equal((last - first + 1) % 4, 0, title);
      for (const row of bars.slice(first - 1, last))
        assert.ok(row.length && row.every(Boolean), title);
      at = last + 1;
    }
    assert.equal(at - 1, bars.length, title);
  }
});
test('no repeat in a full rotation or at the boundary, even after switching lists', () => {
  const deck = Array.from({ length: titles.length }, (_, i) => pick(titles, 20000 + i));
  assert.equal(new Set(deck).size, titles.length);
  assert.notEqual(deck.at(-1), pick(titles, 20000 + deck.length));
  assert.notEqual(pick(titles, 20000, deck[0].toLowerCase()), deck[0]);
});
test('modal bridge, blues choruses and multi-key standards have the expected lengths', () => {
  const chart = (t) => parseChart(songbook.find((s) => s.title === t).text);
  assert.equal(chart('Blue Bossa').length, 16);
  assert.equal(chart('So What')[16][0].label, 'Ebm7');
  assert.equal(chart('So What')[24][0].label, 'Dm7');
  assert.equal(chart('Blue Monk').length, 12);
  assert.equal(chart('Freddie Freeloader').length, 24);
  assert.equal(chart('Autumn Leaves').length, 32);
  assert.equal(chart('Giant Steps').length, 16);
});

test('every loop cue lands inside its own form', () => {
  for (const song of songbook) {
    const [first, last, note] = phrases.get(song.title);
    assert.ok(first > 0 && first <= last && last <= parseChart(song.text).length);
    assert.ok(note.length > 0);
  }
});
