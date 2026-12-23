// Make a single offline file that works on file:// as well as over HTTP.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
const data = JSON.parse(read('standards.json')).map((t) => t.title);
const html = read('src/page.html')
  .replace('/* STYLE */', () => read('src/style.css'))
  .replace('/* APP */', () =>
    [
      'const catalogue = ' + JSON.stringify(data).replaceAll('<', '\\u003c') + ';',
      read('src/rotation.js'),
      read('src/metronome.js'),
      read('src/app.js'),
    ].join('\n'),
  );
const page = process.argv.includes('--standalone')
  ? html
      .replace(/assets\/([a-z-]+)\.(webp|woff2)/g, (path, name, ext) => {
        const data = readFileSync(new URL(path, import.meta.url)).toString('base64');
        return 'data:' + (ext === 'woff2' ? 'font/woff2' : 'image/webp') + ';base64,' + data;
      })
      .replace(
        '</body>',
        '<!--' +
          ['anton', 'archivo', 'plex'].map((id) => read('assets/' + id + '-OFL.txt')).join('\n') +
          '--></body>',
      )
  : html;
writeFileSync(
  new URL(
    process.argv.includes('--standalone') ? 'Daily-Changes.html' : 'index.html',
    import.meta.url,
  ),
  page + '\n',
);
