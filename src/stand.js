// Files are passed as bytes to a local PDF.js worker, never posted to a server.
let readerPromise,
  renderTask,
  renderNumber = 0,
  loading = false;
function localModule(base64) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
}
async function pdfLibrary() {
  if (!readerPromise)
    readerPromise = (async () => {
      const lib = await import(
        embeddedReader ? localModule(embeddedReader.core) : './vendor/pdfjs/pdf.min.mjs'
      );
      lib.GlobalWorkerOptions.workerSrc = embeddedReader
        ? localModule(embeddedReader.worker)
        : new URL('./vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
      return lib;
    })();
  return readerPromise;
}
function status(text) {
  $('importStatus').textContent = text;
  $('importStatus').hidden = !text;
}
function bookSettingsKey(id) {
  return 'daily-changes.book.v1.' + id;
}
function storeBook() {
  const { id, settings, picks } = book;
  try {
    localStorage.setItem(bookSettingsKey(id), JSON.stringify({ settings, picks }));
  } catch {
    $('storageWarning').hidden = false;
  }
}
function selections(settings) {
  if (settings.method === 'outline') {
    if (!book.outline.length) throw Error('No usable bookmarks. Set the page range instead.');
    return book.outline;
  }
  if (settings.method === 'index') return parseIndex(settings.index, book.pdf.numPages);
  const { first, last, step, excluded } = settings;
  if (last > book.pdf.numPages) throw Error('Choose a range inside this PDF.');
  return pageEntries(first, last, step, skippedPages(excluded, book.pdf.numPages));
}
const defaultSettings = () => ({
  method: book.outline.length >= 2 ? 'outline' : 'pages',
  first: 1,
  last: book.pdf.numPages,
  step: 1,
  excluded: '',
  index: '',
});
async function openFile(file) {
  if (!file || loading) return;
  if (file.size > 300 * 1024 * 1024)
    return status('Choose a book under 300 MB or split the PDF into volumes.');
  if (!file.size) return status('That file is empty. Choose another PDF.');
  loading = true;
  $('openPdf').disabled = true;
  pause();
  stopClick();
  stopBand();
  status('Opening your book on this device…');
  let task;
  try {
    const lib = await pdfLibrary();
    const base = new URL('./vendor/pdfjs/', location.href).href;
    task = lib.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      ...(!embeddedReader
        ? {
            cMapUrl: base + 'cmaps/',
            cMapPacked: true,
            standardFontDataUrl: base + 'standard_fonts/',
            wasmUrl: base + 'wasm/',
            iccUrl: base + 'iccs/',
          }
        : {}),
      enableXfa: false,
      isEvalSupported: false,
      maxImageSize: 24_000_000,
      canvasMaxAreaInBytes: 64 * 1024 * 1024,
      useSystemFonts: true,
    });
    task.onPassword = (send, reason) => {
      const password = window.prompt(
        reason === lib.PasswordResponses.INCORRECT_PASSWORD
          ? 'Incorrect password. Try again or cancel.'
          : 'Password for this PDF (used on this device only)',
      );
      if (password === null) send(new Error('Password cancelled'));
      else send(password);
    };
    const pdf = await task.promise;
    if (pdf.numPages > BOOK_LIMIT) throw Error('Book too long');
    const outline = await readBookmarks(pdf).catch(() => []);
    const id = pdf.fingerprints[0] + '-' + pdf.numPages;
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(bookSettingsKey(id)));
    } catch {
      saved = null;
    }
    if (book) releaseBook();
    showTool('trio');
    book = {
      id,
      pdf,
      outline,
      task,
      name: file.name,
      zoom: 1,
      picks: recentPicks(saved?.picks),
      edits: new Map(),
      sheets: new Map(),
    };
    task = null;
    book.settings = readBookSettings(saved?.settings, defaultSettings());
    try {
      book.entries = selections(book.settings);
    } catch {
      book.settings = defaultSettings();
      book.entries = selections(book.settings);
    }
    document.body.classList.add('reading');
    placeChart();
    for (const id of ['stand', 'reader']) $(id).hidden = false;
    $('bookName').textContent = book.name;
    $('pageNo').max = pdf.numPages;
    $('pageCount').textContent = pdf.numPages;
    status('');
    today();
    window.scrollTo(0, 0);
    return book;
  } catch (err) {
    await task?.destroy().catch(() => {});
    if (err.message === 'Book too long') status('Choose a book with 10,000 pages or fewer.');
    else if (err.name === 'PasswordException' || err.message === 'Password cancelled')
      status('This book needs a password. Reopen it to try again.');
    else if (err.name === 'TypeError' && location.protocol === 'file:' && !embeddedReader)
      status('Open the hosted app or the standalone edition to load PDFs.');
    else status('This PDF could not be opened. Try another copy or an up-to-date browser.');
  } finally {
    loading = false;
    $('openPdf').disabled = false;
    $('bookFile').value = '';
  }
}
function setFocus(expanded) {
  document.body.classList.toggle('expanded', expanded);
  $('full').setAttribute('aria-label', expanded ? 'Exit expanded score' : 'Expand score');
  $('full').title = expanded ? 'Exit (Esc)' : 'Expand score (F)';
}
function releaseBook() {
  clearScore();
  renderNumber++;
  renderTask?.cancel();
  book.sheets.clear();
  book.task.destroy().catch(() => {});
  book = null;
  setFocus(false);
  $('sheet').width = 0;
  document.body.classList.remove('reading', 'memory');
  placeChart();
  for (const id of ['stand', 'reader']) $(id).hidden = true;
  $('bookName').textContent = '';
  $('chartTitle').textContent = '';
  $('indexText').value = '';
  $('jump').replaceChildren();
  status('');
}
function dealBook() {
  indexShelf();
  const yesterday = book.picks[dateKey(day - 1)] || '';
  book.set = makeBookSet(book.entries, day, yesterday);
  book.picks[dateKey(day)] = book.set.daily.title;
  for (const d in book.picks) if (d < dateKey(day - 2)) delete book.picks[d];
  storeBook();
  book.extra = 0;
  const options = document.createDocumentFragment();
  options.append(new Option('Go to tune…', ''));
  book.entries.forEach((e, i) => options.append(new Option(e.page + '  ·  ' + e.title, i)));
  $('jump').replaceChildren(options);
  $('jump').hidden = book.entries.length < 2;
  $('another').disabled = !book.set.others.length;
  const type = { outline: 'bookmarks', pages: 'page range', index: 'custom index' }[
    book.settings.method
  ];
  $('bookSummary').textContent =
    book.set.count === 1
      ? 'One selection. Add more pages or tunes in Book setup for a daily rotation.'
      : book.set.count +
        ' picks · ' +
        type +
        (book.settings.method === 'pages'
          ? ' · Skip covers and set pages per tune in Book setup.'
          : ' · Your PDF stays on this device.');
  $('last').textContent = yesterday ? 'Yesterday · ' + yesterday : 'Daily pick · ' + dateKey(day);
  selectChart(book.set.daily);
}
function selectChart(entry) {
  pause();
  stopClick();
  stopBand();
  resetTimer();
  book.selected = entry;
  tune = entry.title;
  if (book.page === entry.page) matchReference();
  $('daily').hidden = entry === book.set.daily;
  $('chartTitle').textContent = tune;
  $('chartTitle').classList.toggle('small-title', tune.length > 32);
  $('bookName').textContent =
    (entry === book.set.daily ? 'Daily pick' : 'Bonus pick') + '  /  ' + book.name;
  document.title = tune + ' · Room 32';
  take = 0;
  renderSet();
  viewPage(entry.page);
}
function conceal(hidden) {
  document.body.classList.toggle('memory', hidden);
  $('sheet').hidden = hidden;
  $('memory').hidden = !hidden;
  $('hideChart').textContent = hidden ? 'Show chart' : 'Hide chart';
  $('hideChart').setAttribute('aria-pressed', String(hidden));
  $('viewport').scrollTo(0, 0);
}
function viewPage(number) {
  const old = book.page;
  book.page = Math.min(book.pdf.numPages, Math.max(1, Math.trunc(number) || book.page || 1));
  book.viewedPage = book.page;
  pageControls();
  $('turnBack').disabled = book.page === book.selected.page;
  if (old !== book.page) {
    const active =
      book.entries.find((e) => e.page === book.page) ||
      book.entries.findLast((e) => e.page <= book.page);
    const title =
      book.page === book.selected.page
        ? book.selected.title
        : active?.title || 'Page ' + book.page;
    if (title !== tune) {
      pause();
      stopClick();
      resetTimer();
      tune = title;
      $('chartTitle').textContent = tune;
      document.title = tune + ' · Room 32';
      $('daily').hidden = book.page === book.set.daily.page;
    }
    $('bookName').textContent =
      (book.page === book.set.daily.page ? 'Daily pick' : 'Page ' + book.page) +
      '  /  ' +
      book.name;
    $('chartTitle').classList.toggle('small-title', title.length > 32);
    readScore();
  }
  $('jump').value = '';
  refreshShelf();
  conceal(false);
  paintSheet(true);
}
// Cache the current and upcoming sheets only. A two-page loop can now turn
// in either direction without decoding the scan on the downbeat.
async function sheetFor(snapshot, pageNumber, width, ratio, token) {
  const key = [pageNumber, width, ratio].join('/');
  const cache = snapshot.sheets;
  if (cache.has(key)) {
    const sheet = cache.get(key);
    cache.delete(key);
    cache.set(key, sheet);
    return sheet;
  }
  const page = await snapshot.pdf.getPage(pageNumber);
  if (token !== renderNumber) return;
  const natural = scoreViewport(page);
  const scale = Math.min(
    (width / natural.width) * ratio,
    Math.sqrt(10000000 / (natural.width * natural.height)),
    8192 / Math.max(natural.width, natural.height),
  );
  const viewport = page.getViewport({ scale });
  const sheet = document.createElement('canvas');
  sheet.id = 'sheet';
  sheet.width = Math.ceil(viewport.width);
  sheet.height = Math.ceil(viewport.height);
  sheet.style.width = width + 'px';
  sheet.setAttribute('aria-label', 'PDF page ' + pageNumber);
  renderTask = page.render({ canvasContext: sheet.getContext('2d'), viewport });
  await renderTask.promise;
  if (token !== renderNumber) return;
  page.cleanup();
  cache.set(key, sheet);
  if (cache.size > 2) cache.delete(cache.keys().next().value);
  return sheet;
}
async function paintSheet(turn = false) {
  if (!book) return;
  const token = ++renderNumber;
  const snapshot = book;
  const pageNumber = snapshot.viewedPage;
  renderTask?.cancel();
  $('sheetStatus').textContent = '';
  $('zoom').textContent = Math.round(book.zoom * 100) + '%';
  $('smaller').disabled = book.zoom <= 0.75;
  $('bigger').disabled = book.zoom >= 2.5;
  const windowEl = $('viewport');
  const width = Math.max(100, windowEl.clientWidth - 16) * snapshot.zoom;
  const ratio = Math.min(2.5, devicePixelRatio || 1.5);
  if (turn) {
    windowEl.scrollTo(0, 0);
    $('sheet').style.visibility = 'hidden';
  }
  try {
    const sheet = await sheetFor(snapshot, pageNumber, width, ratio, token);
    if (!sheet || token !== renderNumber) return;
    sheet.hidden = $('sheet').hidden;
    sheet.style.visibility = '';
    if (sheet !== $('sheet')) $('sheet').replaceWith(sheet);
    if (pageStarts.length > 1 && $('editor').hidden) {
      const next = snapshot.page + ((pageNumber - snapshot.page + 1) % pageStarts.length);
      // Speculative failure is harmless. A manual turn retries it visibly.
      sheetFor(snapshot, next, width, ratio, token).catch(() => {});
    }
  } catch (err) {
    if (token === renderNumber && err.name !== 'RenderingCancelledException') {
      $('sheetStatus').textContent = 'Page unavailable. Try another page or reopen your book.';
    }
  }
}
$('openPdf').onclick = () => $('bookFile').click();
$('bookFile').onchange = (e) => openFile(e.target.files[0]);
document.addEventListener('dragover', (e) => {
  if (e.dataTransfer.types.includes('Files')) e.preventDefault();
});
document.addEventListener('drop', (e) => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  if (!document.querySelector('dialog[open]')) openFile(e.dataTransfer.files[0]);
});
$('closePdf').onclick = () => {
  pause();
  stopClick();
  releaseBook();
  today();
};
$('another').onclick = () => {
  const { others } = book.set;
  if (!others.length || (others.length === 1 && identity(tune) === identity(others[0].title)))
    return selectChart(book.set.daily);
  let next;
  do {
    next = others[book.extra++ % others.length];
  } while (identity(next.title) === identity(tune));
  selectChart(next);
};
$('daily').onclick = () => selectChart(book.set.daily);
$('jump').onchange = (e) => {
  if (e.target.value !== '') selectChart(book.entries[+e.target.value]);
};
$('turnBack').onclick = () => viewPage(book.selected.page);
$('backPage').onclick = () => browseSheet(-1);
$('forwardPage').onclick = () => browseSheet(1);
$('pageNo').onchange = (e) => viewPage(+e.target.value);
$('pageNo').onkeydown = (e) => {
  if (e.key === 'Enter') e.target.blur();
};
$('hideChart').onclick = () => conceal(!$('sheet').hidden);
$('reveal').onclick = () => conceal(false);
$('smaller').onclick = () => {
  book.zoom -= 0.25;
  paintSheet();
};
$('bigger').onclick = () => {
  book.zoom += 0.25;
  paintSheet();
};
$('zoom').onclick = () => {
  book.zoom = 1;
  paintSheet();
};
$('full').onclick = () => setFocus(!document.body.classList.contains('expanded'));
document.addEventListener('keydown', (e) => {
  if (
    document.querySelector('dialog[open]') ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.matches('input,textarea,select')
  )
    return;
  const key = { ArrowLeft: 'backPage', ArrowRight: 'forwardPage', h: 'hideChart', f: 'full' }[
    e.key
  ];
  if (book && key) {
    e.preventDefault();
    $(key).click();
  }
  if (e.code === 'Space' && !e.repeat && !e.target.closest('button,a')) {
    e.preventDefault();
    $('bandPlay').click();
  }
  if (e.key === 'Escape') {
    if (selectingBars) endSelection();
    else setFocus(false);
  }
});
let previousWidth, resizeTimer;
new ResizeObserver(([entry]) => {
  const width = entry.contentRect.width;
  if (width !== previousWidth && book) {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => paintSheet(), 100);
  }
  previousWidth = width;
}).observe($('reader'));

function configureFields() {
  const method = $('method').value;
  $('rangeFields').hidden = method !== 'pages';
  $('indexFields').hidden = method !== 'index';
  $('outlineNote').hidden = method !== 'outline';
  for (const input of $('rangeFields').querySelectorAll('input'))
    input.disabled = method !== 'pages';
  $('bookError').textContent = '';
}
$('configure').onclick = () => {
  pause();
  stopClick();
  stopBand();
  const cfg = book.settings;
  $('bookMeta').textContent =
    book.pdf.numPages + ' pages · ' + book.outline.length + ' usable bookmarks';
  $('method').querySelector('[value=outline]').disabled = !book.outline.length;
  $('method').value = cfg.method;
  $('firstPage').value = cfg.first;
  $('lastPage').value = cfg.last;
  $('step').value = cfg.step;
  $('excluded').value = cfg.excluded;
  $('indexText').value = cfg.index || book.outline.map((e) => e.page + ' ' + e.title).join('\n');
  $('outlineNote').textContent =
    'Using ' +
    book.outline.length +
    ' bookmarks. Choose Custom index to edit tune names or starting pages.';
  configureFields();
  $('bookDialog').showModal();
};
$('method').onchange = configureFields;
$('applyBook').onsubmit = (e) => {
  e.preventDefault();
  const cfg = {
    method: $('method').value,
    first: +$('firstPage').value,
    last: +$('lastPage').value,
    step: +$('step').value,
    excluded: $('excluded').value,
    index: $('method').value === 'index' ? $('indexText').value : book.settings.index,
  };
  try {
    const entries = selections(cfg);
    makeBookSet(entries, day);
    book.settings = cfg;
    book.entries = entries;
    $('bookDialog').close();
    today();
  } catch (err) {
    $('bookError').textContent = err.message;
  }
};

indexShelf();
placeChart();
today();
function followTuneLink() {
  const linkedTune = byName.get(location.hash.slice(1));
  if (linkedTune && !book && !document.querySelector('dialog[open]')) chooseTune(linkedTune.title);
}
followTuneLink();
window.addEventListener('hashchange', followTuneLink);
tempo(state.bpm);

watchForUpdates();
