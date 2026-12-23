import test from 'node:test';
import assert from 'node:assert/strict';
import { readPractice, readShelf, changeOrder } from '../src/practice.js';

test('practice settings default to one count-in, continuous play and full mix', () => {
  assert.deepEqual(readPractice(null), {
    countIn: 1,
    choruses: 0,
    stepBpm: 0,
    pianoLevel: 100,
    bassLevel: 100,
    drumsLevel: 100,
  });
  assert.deepEqual(
    readPractice({
      countIn: 0,
      choruses: 5,
      stepBpm: 10,
      pianoLevel: 0,
      bassLevel: 45,
      drumsLevel: 73,
    }),
    {
      countIn: 0,
      choruses: 5,
      stepBpm: 10,
      pianoLevel: 0,
      bassLevel: 45,
      drumsLevel: 73,
    },
  );
  assert.deepEqual(
    readPractice({
      countIn: '1',
      choruses: -1,
      stepBpm: 7,
      pianoLevel: -1,
      bassLevel: NaN,
      drumsLevel: 1000,
      other: 'bad',
    }),
    readPractice({}),
  );
});

test('set lists reject unknown IDs and duplicate and mistyped page numbers', () => {
  const data = {
    starred: [null, [], 1, 1, '1', 2, 3, 'blues'],
    order: ['blues', '__proto__', 3, 2, 1, 1, '<script>'],
  };
  assert.deepEqual(readShelf(data, new Set([1, 3])), { starred: [1, 3], order: [3, 1] });
  assert.deepEqual(readShelf(data, new Map([['blues', 1]])), {
    starred: ['blues'],
    order: ['blues'],
  });
  assert.deepEqual(readShelf('no', new Set()), { starred: [], order: [] });
});

test('moving an item leaves the source intact and handles either edge', () => {
  const ids = ['a', 'b', 'c'];
  assert.deepEqual(changeOrder(ids, 'b', 'up'), ['b', 'a', 'c']);
  assert.deepEqual(changeOrder(ids, 'a', 'down'), ['b', 'a', 'c']);
  assert.deepEqual(changeOrder(ids, 'b', 'toggle'), ['a', 'c']);
  assert.deepEqual(changeOrder(ids, 'd', 'toggle'), ['a', 'b', 'c', 'd']);
  assert.equal(changeOrder(ids, 'a', 'up'), ids);
  assert.equal(changeOrder(ids, 'c', 'down'), ids);
  assert.equal(changeOrder(ids, 'd', 'up'), ids);
  assert.deepEqual(ids, ['a', 'b', 'c']);
});
