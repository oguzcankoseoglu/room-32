import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractChords, parseChart, scanDraft } from '../src/chords.js';
import { scoreLines, scannedMeasures } from '../src/score-text.js';
import { studies } from '../src/studies.js';

function piece(str, x, y, width = 15, height = 12) {
  return { str, transform: [height, 0, 0, height, x, -y], width, height };
}
const textPage = (items) => ({ getTextContent: async () => ({ items }) });

test('rejoins superscript extensions and sorts text without treating prose as measures', async () => {
  const page = textPage([
    piece('Dm7', 110, 100),
    piece('maj7', 29, 96, 23, 9),
    piece('C', 20, 100, 9),
    piece('G7', 220, 100),
    piece('A', 20, 10),
    piece('song', 50, 10),
    piece('by', 98, 10),
    piece('A', 20, 35),
    piece('second', 50, 35),
    piece('line', 98, 35),
    { type: 'beginMarkedContent' },
    piece('Am | G7 | C', 20, 150, 90),
  ]);
  assert.deepEqual(await scoreLines(page), [
    'A song by',
    'A second line',
    'Cmaj7 Dm7 G7',
    'Am | G7 | C',
  ]);
  assert.deepEqual(await scoreLines(textPage([])), []);
});

test('a repeating grid keeps half and quarter measures grouped across different rows', async () => {
  const row = (y, chords) => chords.map(([text, x]) => piece(text, x + 20, y, 9));
  const page = textPage([
    ...row(20, [
      ['F', 0],
      ['Bb6', 80],
      ['Am', 160],
    ]),
    ...row(80, [
      ['Dm7', 0],
      ['G7', 40],
      ['Cmaj7', 80],
      ['C', 160],
    ]),
    ...row(140, [
      ['A', 0],
      ['D', 20],
      ['E', 40],
      ['A', 60],
      ['F', 80],
      ['B', 160],
    ]),
    ...row(200, [
      ['D', 0],
      ['G7', 80],
      ['Bb', 160],
    ]),
  ]);
  assert.deepEqual(await scoreLines(page), [
    'F | Bb6 | Am',
    'Dm7 G7 | Cmaj7 | C',
    'A D E A | F | B',
    'D | G7 | Bb',
  ]);
});

test('unequal measures are read from staff strokes, ignoring a rehearsal mark and double rule', async (t) => {
  // The fake canvas represents a small PDF page at three pixels per point.
  const canvas = {
    getContext() {
      return {
        getImageData(x, y, w, h) {
          const data = new Uint8ClampedArray(w * h * 4).fill(255);
          const black = (u, v) => {
            data[4 * (v * w + u)] = 0;
          };
          for (let i = 0; i < 5; i++) for (let u = 30; u <= 840; u++) black(u, 210 + i * 15);
          for (const u of [30, 423, 432, 630, 840]) for (let v = 210; v <= 270; v++) black(u, v);
          return { data };
        },
      };
    },
  };
  const old = globalThis.document;
  globalThis.document = { createElement: () => canvas };
  t.after(() => {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  });
  const page = {
    ...textPage([
      piece('A', 12, 60),
      piece('Dm7', 42, 60),
      piece('G7', 112, 60),
      piece('C', 146, 60),
      piece('F', 220, 60),
    ]),
    getViewport: ({ scale }) => ({ width: 300 * scale, height: 200 * scale }),
    render: () => ({ promise: Promise.resolve() }),
  };
  assert.deepEqual(await scoreLines(page), ['Dm7 G7 | C | F']);
  assert.equal(canvas.height, 0);
});

test('all original studies import as 32 bars from ordinary PDF text, without demo mode', async () => {
  const data = new Uint8Array(readFileSync(new URL('../assets/studies.pdf', import.meta.url)));
  const task = getDocument({ data, verbosity: 0 });
  try {
    const pdf = await task.promise;
    assert.equal(pdf.numPages, studies.length);
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const chart = extractChords(await scoreLines(page));
      assert.equal(parseChart(chart).length, 32);
      assert.equal(chart, studies[number - 1].text);
    }
  } finally {
    await task.destroy();
  }
});

test('scanned charts preserve both empty measures and unreadable changes', () => {
  const staves = [
    { top: 70, gap: 5, left: 5, bars: [38, 128, 250] },
    { top: 150, gap: 5, left: 5, bars: [128, 250] },
  ];
  const word = (left, text) => ({ left, text, size: 9 });
  const rows = [
    {
      top: 65,
      words: [
        word(6, 'B'),
        word(54, 'Dm7'),
        word(89, 'G7'),
        word(142, 'illegible'),
        word(258, 'Cmaj7'),
      ],
    },
    { top: 142, words: [word(135, 'Gm7'), word(252, 'C7')] },
  ];
  const measures = scannedMeasures(rows, staves);
  assert.deepEqual(measures, ['Dm7 G7', 'illegible', 'Cmaj7', '', 'Gm7', 'C7']);
  assert.equal(scanDraft(measures), 'Dm7 G7 | ? | Cmaj7 | ? | Gm7 | C7');
  assert.equal(scanDraft(['The', 'table', 'of contents']), '');
  assert.deepEqual(scannedMeasures(rows, []), []);
});
