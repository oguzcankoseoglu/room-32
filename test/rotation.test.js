import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cleanTitles,
  dateKey,
  dayFromKey,
  identity,
  localDay,
  makeDeck,
  pick,
} from '../src/rotation.js';

const catalog = JSON.parse(readFileSync(new URL('../standards.json', import.meta.url), 'utf8'));
const titles = catalog.map((song) => song.title);

test('publisher catalog has 399 distinct, nonempty titles', () => {
  assert.equal(titles.length, 399);
  assert.deepEqual(cleanTitles(titles), titles);
  for (const title of [
    'Autumn Leaves',
    'Giant Steps',
    'Yesterday',
    'Yesterdays',
    'Água De Beber (Water To Drink)',
  ]) {
    assert.ok(titles.includes(title), title);
  }
});

test('normalisation retains the first spelling and works beyond ASCII', () => {
  const raw = ['  Blue   Bossa ', 'BLUE-BOSSA', '', '  ', '…', 'Água', 'agua', '春', '夏'];
  assert.deepEqual(cleanTitles(raw), ['Blue Bossa', 'Água', '春', '夏']);
  assert.equal(identity('Take The “A” Train'), identity('take the a train'));
  for (const tooSmall of [[], ['So What'], ['So What', 'so-what!', '']]) {
    assert.throws(() => pick(tooSmall, 1), /at least two/i);
  }
});

test('each catalog cycle covers every title exactly once, including across day zero', () => {
  const copy = [...titles];
  const deck = makeDeck(titles);
  assert.deepEqual(makeDeck([...titles]), deck);
  assert.deepEqual(titles, copy);
  assert.notDeepEqual(deck, titles);
  for (const firstDay of [-27, dayFromKey('2026-12-31')]) {
    const cycle = Array.from({ length: titles.length }, (_, i) => pick(titles, firstDay + i));
    assert.deepEqual(new Set(cycle), new Set(titles));
    assert.equal(pick(titles, firstDay + titles.length), cycle[0]);
    assert.notEqual(pick(titles, firstDay - 1), cycle[0]);
  }
});

test('two titles alternate even on the first day of a new cycle', () => {
  const pair = ['So What', 'Oleo'];
  for (let day = -4; day < 7; day++) {
    assert.notEqual(pick(pair, day), pick(pair, day - 1));
    assert.equal(pick(pair, day), pick(pair, day + 2));
  }
});

test('switching or editing a list cannot reselect yesterday’s actual title', () => {
  const lists = [
    ['Blue Bossa', 'Oleo'],
    ['Oleo', 'Naima', 'Blue Bossa'],
    ['Oleo', 'Blue Bossa'],
  ];
  let yesterday = 'BLUE-BOSSA!';
  for (let day = 0; day < 30; day++) {
    const list = lists[day % lists.length];
    const today = pick(list, day, yesterday);
    assert.ok(list.includes(today));
    assert.notEqual(identity(today), identity(yesterday));
    assert.equal(pick(list, day, yesterday), today);
    // Force a collision even when punctuation and case have changed.
    const scheduled = pick(list, day);
    const substitute = pick(list, day, scheduled.toUpperCase() + '!');
    assert.notEqual(substitute, scheduled);
    if (list.length > 2) assert.notEqual(substitute, pick(list, day + 1));
    assert.equal(pick(list, day, 'Removed tune'), scheduled);
    yesterday = today;
  }
});

test('date keys cross leap days and year boundaries, rejecting invalid dates', () => {
  assert.equal(dayFromKey('1970-01-01'), 0);
  assert.equal(dateKey(-1), '1969-12-31');
  assert.equal(dateKey(dayFromKey('2024-02-28') + 1), '2024-02-29');
  assert.equal(dateKey(dayFromKey('2024-02-29') + 1), '2024-03-01');
  assert.equal(dateKey(dayFromKey('2026-12-31') + 1), '2027-01-01');
  for (const date of ['2025-02-29', '2026-04-31', '2024-13-01', '2024-1-2', 'today', '']) {
    assert.throws(() => dayFromKey(date), /YYYY-MM-DD/);
  }
});

test('local midnight advances one pick across 23-hour and 25-hour days', () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = 'Europe/Berlin';
    for (const date of ['2025-03-30', '2025-10-26']) {
      const start = localDay(new Date(date + 'T00:00:00'));
      const end = new Date(date + 'T23:59:59.999');
      assert.equal(dateKey(start), date);
      assert.equal(localDay(end), start);
      assert.equal(localDay(new Date(end.getTime() + 1)), start + 1);
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

const cli = fileURLToPath(new URL('../random.ts', import.meta.url));
function run(args, zone = 'UTC') {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: tmpdir(),
    encoding: 'utf8',
    env: { ...process.env, TZ: zone },
  });
  assert.ifError(result.error);
  return result;
}

test('CLI follows the local date by default and agrees with the picker for explicit dates', () => {
  for (const zone of ['Pacific/Honolulu', 'Asia/Kathmandu', 'Pacific/Kiritimati']) {
    const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
    const before = calendar.format(new Date());
    const today = run([], zone);
    const after = calendar.format(new Date());
    assert.equal(today.status, 0, today.stderr);
    const key = today.stdout.slice(0, 10);
    assert.ok([before, after].includes(key), zone);
    assert.equal(today.stdout.trim(), key + '  ' + pick(titles, dayFromKey(key)));
    const fixed = run(['--date', '2024-02-29'], zone);
    assert.equal(fixed.status, 0, fixed.stderr);
    assert.equal(fixed.stdout.trim(), '2024-02-29  ' + pick(titles, dayFromKey('2024-02-29')));
  }
});

test('CLI reads CRLF lists and honours --yesterday after an edit', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'daily-changes-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'my tunes.txt');
  const args = ['--list', file, '--date', '2027-01-01'];
  writeFileSync(file, 'Oleo\r\n\r\nOLEO!\r\n');
  assert.match(run(args).stderr, /at least two/i);
  writeFileSync(file, 'Oleo\r\n  Blue   Bossa\r\nOLEO!\r\n');
  const first = run(args);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout.trim(), /^2027-01-01  (Oleo|Blue Bossa)$/);
  const blocked = first.stdout.trim().slice(12);
  const second = run([...args, '--yesterday', blocked.toLowerCase() + '!']);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(
    second.stdout.trim(),
    '2027-01-01  ' + (blocked === 'Oleo' ? 'Blue Bossa' : 'Oleo'),
  );
});

test('CLI returns usage on request and fails cleanly for bad arguments', () => {
  const help = run(['--help']);
  assert.equal(help.status, 0);
  for (const flag of ['--date', '--list', '--yesterday']) assert.ok(help.stdout.includes(flag));
  for (const args of [['--date', '2025-02-29'], ['--list'], ['--yesterday'], ['--unknown', 'x']]) {
    const result = run(args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /YYYY-MM-DD/);
  }
});
