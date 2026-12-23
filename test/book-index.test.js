import test from 'node:test';
import assert from 'node:assert/strict';
import { pageEntries, parseIndex, readBookmarks } from '../src/book-index.js';

test('bookmarks resolve named, indirect and zero-based pages and retain only leaf titles', async () => {
  const ref = { num: 23, gen: 0 };
  const pdf = {
    numPages: 12,
    async getOutline() {
      return [
        {
          title: 'The book',
          dest: [0],
          items: [
            {
              title: '  A   section ',
              items: [
                { title: 'All   Blues', dest: 'blues' },
                { title: 'Afro Blue', dest: [0, { name: 'Fit' }] },
              ],
            },
            { title: 'Oleo', dest: [{ num: 9, gen: 0 }] },
          ],
        },
        { title: '  ALL BLUES  ', dest: [11] },
        { title: 'Take Five', dest: 'take' },
      ];
    },
    async getDestination(name) {
      return name === 'blues' ? [ref, { name: 'XYZ' }, 0, 0, null] : [1];
    },
    async getPageIndex(obj) {
      return obj === ref ? 11 : 4;
    },
  };
  assert.deepEqual(await readBookmarks(pdf), [
    { page: 1, title: 'Afro Blue' },
    { page: 2, title: 'Take Five' },
    { page: 5, title: 'Oleo' },
    { page: 12, title: 'All Blues' },
  ]);
});

test('missing outlines, broken links and front matter do not become tunes', async () => {
  assert.deepEqual(await readBookmarks({ getOutline: async () => null }), []);
  const pdf = {
    numPages: 3,
    getOutline: async () => [
      ...['Cover', 'Title Page', 'TABLE OF CONTENTS', 'Preface', 'Index', ' '].map((title) => ({
        title,
        dest: [0],
      })),
      { title: 'External', url: 'https://example.com', dest: [1] },
      { title: 'Missing', dest: 'missing' },
      { title: 'Invalid', dest: [{ num: 6, gen: 0 }] },
      ...[null, -1, 3, 0.1, '1'].map((index) => ({ title: 'Bad', dest: [index] })),
      { title: 'Blue\nMonk', dest: [1] },
      { title: 'Introduction to the Blues', dest: [2] },
    ],
    getDestination: async () => null,
    getPageIndex: async () => {
      throw Error('Dangling reference');
    },
  };
  assert.deepEqual(await readBookmarks(pdf), [
    { page: 2, title: 'Blue Monk' },
    { page: 3, title: 'Introduction to the Blues' },
  ]);
});

test('oversized outlines fail with an alternative', async () => {
  const pdf = { getOutline: async () => Array(10_001), numPages: 5 };
  await assert.rejects(readBookmarks(pdf), /page range/);
});

test('step counts page starts inclusively, independent of exclusions', () => {
  assert.deepEqual(pageEntries(3, 9, 2, [3, 6, 7]), [
    { page: 5, title: 'Page 5' },
    { page: 9, title: 'Page 9' },
  ]);
  assert.deepEqual(pageEntries(5, 5, 1), [{ page: 5, title: 'Page 5' }]);
  assert.equal(pageEntries(1, 10_000, 1).length, 10_000);
});

test('page range validation prevents invalid or unbounded loops', () => {
  for (const args of [
    [0, 10, 1],
    [1, 10_001, 1],
    [2, 1, 1],
    [1.5, 3, 1],
    [1, 3, Infinity],
    [1, 3, 0],
    [1, 3, -1],
    [1, 3, NaN],
    [1, 3, 0.5],
    [1, 3, 1, [1, 2, 3]],
  ]) {
    assert.throws(() => pageEntries(...args), /page/i);
  }
});

test('pasted indexes accept varied separators, Unicode and numeric song titles', () => {
  const pasted = [
    'Stella by Starlight ... 12',
    '',
    ' 5   All Blues ',
    '12: Blue Bossa',
    'Água de Beber … 3',
    '500 Miles High .... 8',
    '1\t502 Blues',
    '9. Take Five',
    'ALL BLUES 5',
  ].join('\r\n');
  assert.deepEqual(parseIndex(pasted, 12), [
    { page: 1, title: '502 Blues' },
    { page: 3, title: 'Água de Beber' },
    { page: 5, title: 'All Blues' },
    { page: 8, title: '500 Miles High' },
    { page: 9, title: 'Take Five' },
    { page: 12, title: 'Stella by Starlight' },
    { page: 12, title: 'Blue Bossa' },
  ]);
  assert.deepEqual(parseIndex('1: 春', 1), [{ page: 1, title: '春' }]);
});

test('manual indexes identify malformed lines and out-of-range pages', () => {
  assert.throws(() => parseIndex(' \n  ', 3), /at least one/i);
  assert.throws(() => parseIndex('1 So What', 0), /pages/);
  for (const line of [
    'Misty',
    '1.2 Misty',
    '9:',
    '-4 Misty',
    '3',
    '1 ....',
    '1 ' + 'x'.repeat(201),
  ]) {
    assert.throws(() => parseIndex('1 Oleo\n\n' + line, 9), /Line 3/);
  }
  for (const line of ['0 Oleo', '10: So What', 'Misty ... 13']) {
    assert.throws(() => parseIndex(line, 9), /Line 1.*1 to 9/);
  }
  assert.throws(() => parseIndex('1 Oleo\n'.repeat(10_001), 4), /10,000/);
});
