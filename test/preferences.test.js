import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readPreferences,
  readBookSettings,
  recentPicks,
  validSavedChart,
} from '../src/preferences.js';
import { makeBookSet, skippedPages } from '../src/book-picks.js';
import { pick } from '../src/rotation.js';
import { parseChart } from '../src/chords.js';
import { scoreLines } from '../src/score-text.js';
import { readBookmarks } from '../src/book-index.js';

test('restore only known settings and preserve good notes beside malformed entries', () => {
  const valid = {
    date: '2026-03-01',
    tune: 'Autumn Leaves',
    bpm: 97,
    meter: '3/4',
    notes: 'Listen to the bridge.',
    instrument: 'chords',
    feel: 'gap',
    book: 'mybook-8',
    page: 7,
  };
  const prefs = readPreferences({
    custom: [null, [], 0, 'Blue Bossa', 'BLUE BOSSA', 'So What'],
    own: true,
    full: true,
    bpm: '220',
    written: 99,
    logs: [null, valid, { date: '2026-02-31', tune: 'Title' }],
    instrument: 'invalid',
    duration: 1,
    extra: true,
  });
  assert.deepEqual(prefs.logs, [valid]);
  assert.deepEqual(prefs.custom, ['Blue Bossa', 'So What']);
  assert.ok(prefs.own && !prefs.full);
  assert.equal(prefs.bpm, 100);
  assert.equal(prefs.duration, 20);
  assert.equal(prefs.instrument, 'combo');
  assert.equal(prefs.written, 0);
  assert.ok(!('extra' in prefs));
  assert.deepEqual(readPreferences(null), readPreferences({ picks: 1, custom: {}, logs: {} }));
  assert.deepEqual(recentPicks({ '2026-01-01': 'Blue Monk', '2026-01-02': 42, bad: 'title' }), {
    '2026-01-01': 'Blue Monk',
  });
});

test('book settings and edited charts are constrained to the controls the player offers', () => {
  const defaults = { method: 'pages', first: 1, last: 7, step: 1, index: '', excluded: '' };
  assert.deepEqual(
    readBookSettings(
      { method: 'pages', first: 19, last: -2, step: 0, index: null, excluded: 2 },
      defaults,
    ),
    defaults,
  );
  const score = { style: 'bossa', meter: 4, bpm: 116, shift: -3, text: 'Cm7 | F7' };
  assert.ok(validSavedChart(score));
  for (const change of [
    { style: 1 },
    { shift: 8 },
    { bpm: 33 },
    { meter: '3/4' },
    { text: '' },
    { text: 'Z'.repeat(16001) },
  ])
    assert.equal(validSavedChart({ ...score, ...change }), false);
  assert.deepEqual(skippedPages('5-7, 1, 4-6, 5-7', 7), [1, 4, 5, 6, 7]);
  assert.throws(() => skippedPages('1,'.repeat(30001), 7), /shorter/);
});

test('shuffle excludes the last daily tune even on a fresh browser, and honours edited lists', () => {
  const names = ['Solar', 'So What', 'Blue Bossa', 'Blue Monk'];
  const entries = names.map((title, i) => ({ title, page: i + 1 }));
  for (let day = -10; day <= 10; day++) {
    for (const yesterday of ['', pick(names, day)]) {
      const { daily, others } = makeBookSet(entries, day, yesterday);
      const played = [daily, ...others].map((e) => e.title);
      assert.equal(new Set(played).size, 3);
      assert.ok(!played.includes(yesterday || pick(names, day - 1)));
    }
  }
  assert.equal(makeBookSet(entries.slice(0, 2), 1).others.length, 0);
  assert.equal(makeBookSet(entries.slice(0, 1), 1).daily.title, 'Solar');
});

test('large charts and extreme page dimensions are rejected before rendering', async () => {
  assert.equal(parseChart('Cm7 |' + ' % |'.repeat(511)).length, 512);
  assert.throws(() => parseChart('Cm7 |' + ' % |'.repeat(512)), /512/);
  assert.throws(() => parseChart('C'.repeat(16001)), /16,000/);
  const page = {
    getTextContent: async () => ({ items: [] }),
    getViewport: () => ({ width: 0, height: 1200 }),
  };
  await assert.rejects(scoreLines(page), /dimensions/);
  await assert.rejects(
    scoreLines({ getTextContent: async () => ({ items: new Array(25001) }) }),
    /elements/,
  );
  await assert.rejects(
    scoreLines({
      getTextContent: async () => ({ items: [{ str: 'x'.repeat(120001), transform: [] }] }),
    }),
    /text/,
  );
});

test('ignore empty outline labels and discard invisible title direction controls', async () => {
  const bookmarks = await readBookmarks({
    numPages: 3,
    getOutline: () => [
      { title: '\u202eBlue\u2067 Bossa', dest: [0] },
      { title: '...', dest: [1] },
      { title: '春', dest: [2] },
    ],
  });
  assert.deepEqual(bookmarks, [
    { title: 'Blue Bossa', page: 1 },
    { title: '春', page: 3 },
  ]);
});
