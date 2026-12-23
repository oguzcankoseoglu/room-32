import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSampler } from '../src/sample-bank.js';
const regions = JSON.parse(readFileSync(new URL('../assets/trio.json', import.meta.url)));
const buffer = { duration: 53.848 };

test('every note is inside the recording and regions do not bleed into each other', () => {
  let end = 0;
  for (const rows of Object.values(regions)) {
    for (const [, offset, duration] of rows) {
      assert.ok(offset > end + 0.05);
      end = offset + duration;
    }
  }
  assert.ok(end < buffer.duration);
  assert.throws(() => createSampler(regions, { duration: 40 }), /Incomplete/);
});
test('pitches use the nearest recorded note and repeated plucks use alternate takes', () => {
  const take = createSampler(regions, buffer);
  const c = take('piano', 60);
  assert.equal(c.rate, 1);
  assert.equal(take('piano', 59).offset, c.offset);
  assert.equal(take('piano', 61).rate, 2 ** (1 / 12));
  assert.equal(take('piano', 63).offset, take('piano', 64).offset);
  const v = take('bass', 42);
  assert.notEqual(take('bass', 42).offset, v.offset);
  assert.equal(take('bass', 42).offset, v.offset);
  for (const name of ['ride', 'snare', 'kick', 'stick']) assert.equal(take(name, 0).rate, 1);
});
