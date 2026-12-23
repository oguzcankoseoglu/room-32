// book.page identifies the tune and its saved changes. The sheet on the stand
// can move independently, including back to the head at the end of a chorus.
let pageStarts = [];
function pageControls() {
  $('pageNo').value = book.viewedPage;
  $('backPage').disabled = book.viewedPage <= 1;
  $('forwardPage').disabled = book.viewedPage >= book.pdf.numPages;
  for (const button of $('linkedPages').children) {
    button.setAttribute('aria-pressed', String(+button.dataset.page === book.viewedPage));
  }
}
function previewPage(number) {
  if (!book || number === book.viewedPage || !isBookPage(number, book.pdf.numPages)) return;
  book.viewedPage = number;
  pageControls();
  paintSheet(true);
}
function browseSheet(direction) {
  const page = book.viewedPage + direction;
  if (page >= book.page && page < book.page + linkedCount()) return previewPage(page);
  viewPage(page);
}
function turnToBar(bar) {
  const index = pageStarts.findLastIndex((first) => first <= bar);
  if (index >= 0) previewPage(book.page + index);
}
function followPerformance(bar, beat, chorus) {
  $('followLine').hidden = false;
  if (bar < 0) {
    $('followMeasure').textContent = 'Count in';
    $('followChord').textContent = beat;
    $('followAhead').textContent = band.tempoAt(chorus) + ' bpm';
    return;
  }
  turnToBar(bar);
  const next = bar === loopEnd ? loopStart : bar + 1;
  const ending = bar === loopEnd && practice.choruses === chorus;
  $('followMeasure').textContent = 'Bar ' + (bar + 1) + ' · ' + beat;
  $('followChord').textContent = grid.children[bar].textContent;
  $('followAhead').textContent = ending ? 'End' : '→ ' + grid.children[next].textContent;
}
function linkedCount() {
  if ($('editor').hidden) return pageStarts.length;
  return Math.min(
    512,
    book.pdf.numPages - book.page + 1,
    $('symbols').value.split(/^[ \t]*---[ \t]*$/m).length,
  );
}
function showLinkedPages() {
  const host = $('linkedPages');
  host.replaceChildren();
  $('pageTurns').hidden = !book || !progression.length;
  if ($('pageTurns').hidden) return;
  const count = linkedCount();
  const next = book.page + count;
  $('addPage').hidden =
    next > book.pdf.numPages || !$('editor').hidden || progression.length >= 512;
  $('addPage').textContent = 'Join page ' + next;
  if (count === 1 && $('addPage').hidden) {
    $('pageTurns').hidden = true;
    return;
  }
  if (count > 1) {
    for (let i = 0; i < count; i++) {
      const n = book.page + i;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'p. ' + n;
      button.dataset.page = n;
      button.title =
        'View page ' + n + ($('editor').hidden ? ' from bar ' + (pageStarts[i] + 1) : '');
      button.onclick = () => {
        if (playing) stopBand();
        previewPage(n);
      };
      host.append(button);
    }
    pageControls();
  }
}
async function continuation(source, n, request) {
  // Respect an edited chart when revisiting a page. Only the first leaf of a
  // previously joined score is appended, so it never silently adds more pages.
  let saved = source.edits.get(n);
  if (!saved) {
    try {
      saved = JSON.parse(localStorage.getItem('daily-changes.chart.v1.' + source.id + '.' + n));
    } catch {
      /* Continue from the paper score. */
    }
  }
  if (validSavedChart(saved)) return saved.text.split(/^[ \t]*---[ \t]*$/m)[0].trim();
  const page = await source.pdf.getPage(n);
  const text = extractChords(await scoreLines(page));
  if (text || request !== scoreRequest || embeddedReader || location.protocol === 'file:')
    return text;
  const nextScan = scanQueue.then(async () => {
    if (request !== scoreRequest) return '';
    const { lines, measures } = await scanLines(page, (progress) => {
      if (request === scoreRequest)
        $('draft').textContent = 'Reading page ' + n + ' · ' + Math.round(progress * 100) + '%';
    });
    return scanDraft(measures) || extractChords(lines);
  });
  scanQueue = nextScan.catch(() => '');
  return nextScan;
}
$('addPage').onclick = async () => {
  if (!book || !pageStarts.length || !$('editor').hidden) return;
  const n = book.page + pageStarts.length;
  if (!isBookPage(n, book.pdf.numPages)) return;
  const prefix = chartText.trim() + '\n---\n';
  if (prefix.length >= 16000) return notify('Chart is full. Shorten it before adding a page.');
  const request = ++scoreRequest;
  stopBand();
  const field = $('symbols');
  field.value = prefix;
  manualScore('Reading page ' + n + '…');
  previewPage(n);
  field.scrollTop = field.scrollHeight;
  const text = await continuation(book, n, request).catch(() => '');
  if (request !== scoreRequest) return;
  if (prefix.length + text.length > 16000) {
    $('draft').textContent =
      'That page is too long. Enter only the bars you need after the break.';
  } else {
    field.value = prefix + text;
    $('draft').textContent = text
      ? 'Check page ' + n + ' below the break. Choose Use chords to join.'
      : 'Enter the chords for page ' + n + ' after the break.';
  }
  field.setSelectionRange(field.value.length, field.value.length);
  field.scrollTop = field.scrollHeight;
};
