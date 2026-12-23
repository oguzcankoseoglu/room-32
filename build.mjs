// Static site for GitHub Pages. Only load PDF.js when a musician opens a book.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
const path = (name) => new URL(name, import.meta.url);
const read = (file) => readFileSync(path(file), 'utf8').trim();
const encode = (file) => readFileSync(path(file)).toString('base64');
const data = JSON.parse(read('standards.json')).map((t) => t.title);
const standalone = process.argv.includes('--standalone');
const vendor = 'vendor/pdfjs/';
mkdirSync(path(vendor), { recursive: true });
for (const name of [
  'LICENSE',
  'standard_fonts',
  'cmaps',
  'wasm',
  'iccs',
  'build/pdf.min.mjs',
  'build/pdf.worker.min.mjs',
]) {
  cpSync(path('node_modules/pdfjs-dist/' + name), path(vendor + name.replace('build/', '')), {
    recursive: true,
  });
}
const ocr = 'vendor/ocr/';
mkdirSync(path(ocr), { recursive: true });
for (const name of [
  'tesseract.js/dist/tesseract.esm.min.js',
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'tesseract.js/LICENSE.md',
  'tesseract.js-core/LICENSE',
  'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'tesseract.js/dist/tesseract.min.js.LICENSE.txt',
])
  cpSync(path('node_modules/' + name), path(ocr + name.split('/').pop()));
const embedded = standalone
  ? {
      core: encode(vendor + 'pdf.min.mjs'),
      worker: encode(vendor + 'pdf.worker.min.mjs'),
    }
  : null;
const html = read('src/page.html')
  .replace('<!-- PHOSPHOR -->', () =>
    read('assets/symbols.svg').split('\n').slice(1, -1).join('\n'),
  )
  .replace('/* STYLE */', () =>
    ['style', 'stand', 'sheet', 'player'].map((file) => read('src/' + file + '.css')).join('\n'),
  )
  .replace('/* APP */', () =>
    [
      'const catalogue = ' + JSON.stringify(data).replaceAll('<', '\\u003c') + ';',
      'const embeddedReader = ' + JSON.stringify(embedded) + ';',
      'const sampleRegions = ' + JSON.stringify(JSON.parse(read('assets/trio.json'))) + ';',
      'const embeddedTrio = ' +
        JSON.stringify(standalone ? encode('assets/trio.mp3') : null) +
        ';',
      ...[
        'rotation',
        'preferences',
        'practice',
        'metronome',
        'session',
        'book-index',
        'book-picks',
        'chords',
        'band',
        'sample-bank',
        'score-text',
        'songbook',
        'phrases',
        'updates',
        'app',
        'repertoire',
        'playalong',
        'shelf',
        'page-turns',
        'stand',
      ].map((file) => read('src/' + file + '.js').replace(/^import .*;/, '')),
    ].join('\n'),
  );
const page = standalone
  ? html
      .replace(
        /assets\/([a-z-]+)\.(webp|woff2|otf)/g,
        (file, _, ext) =>
          'data:' + (ext === 'webp' ? 'image/webp' : 'font/' + ext) + ';base64,' + encode(file),
      )
      .replace(
        '</body>',
        () =>
          '<!--' +
          [
            'assets/anton-OFL.txt',
            'assets/archivo-OFL.txt',
            'assets/plex-OFL.txt',
            'assets/musejazz-OFL.txt',
            'assets/phosphor-MIT.txt',
            'assets/trio-CC0.txt',
            vendor + 'LICENSE',
            'SOURCES.md',
          ]
            .map(read)
            .join('\n')
            .replaceAll('--', '- -') +
          '--></body>',
      )
  : html;
// The versioned profile URL skips stale copies at the Pages edge and in browsers.
const version = createHash('sha256')
  .update(html)
  .update(read('package-lock.json'))
  .update(readFileSync(path('assets/musejazz.otf')))
  .update(readFileSync(path('assets/trio.mp3')))
  .digest('hex')
  .slice(0, 12);
if (!standalone) writeFileSync(path('version.json'), JSON.stringify({ version }) + '\n');
const moduleSource = page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const digest = createHash('sha256').update(moduleSource).digest('base64');
writeFileSync(
  path(standalone ? 'Room-32.html' : 'index.html'),
  page.replace('__BUILD__', version).replace('__SCRIPT__', digest) + '\n',
);
