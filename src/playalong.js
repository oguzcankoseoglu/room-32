// Play the chart in view. Keep PDF contents and OCR results out of storage
// until the player explicitly saves a page.
let progression = [],
  playing = false,
  scoreRequest = 0,
  marked,
  scanQueue = Promise.resolve();
const grid = $('changes');
const scoreKey = () => 'daily-changes.chart.v1.' + book.id + '.' + book.page;
const parts = ['piano', 'bass', 'drums'];
const band = createBand((bar, beat, chorus) => {
  $('where').textContent =
    bar < 0 ? 'Count in · ' + beat : 'Bar ' + (bar + 1) + ' · Pass ' + chorus;
  [...$('lights').children].forEach((el, i) => el.classList.toggle('on', beat === i + 1));
  if (marked === grid.children[bar]) return;
  marked?.removeAttribute('aria-current');
  marked = grid.children[bar];
  if (marked) {
    marked.setAttribute('aria-current', 'true');
    const y = marked.offsetTop - grid.scrollTop;
    if (y < 0 || y + marked.offsetHeight > grid.clientHeight) grid.scrollTop = marked.offsetTop;
  }
});
function bandSettings() {
  const options = {
    bpm: state.bpm,
    meter: state.meter === '3/4' ? 3 : 4,
    style: $('style').value,
    shift: +$('shift').value,
    from: loopStart,
    to: loopEnd,
  };
  for (const name of parts) options[name] = $(name).checked;
  return options;
}
function updateBand() {
  $('bandBpm').value = state.bpm;
  $('timeSig').value = state.meter === '3/4' ? '3/4' : '4/4';
  $('lights').lastElementChild.hidden = state.meter === '3/4';
  if (progression.length) band.set(bandSettings());
}
function stopBand() {
  band.stop();
  playing = false;
  marked?.removeAttribute('aria-current');
  marked = null;
  $('where').textContent = 'One-bar count-in';
  for (const el of $('lights').children) el.classList.remove('on');
  $('bandPlay').setAttribute('aria-pressed', 'false');
  $('focusPlay').textContent = 'Play';
  setAction('bandPlay', 'Play', 'play');
}
async function startBand(first) {
  if (!progression.length) return;
  stopClick();
  if (!parts.some((id) => $(id).checked)) return notify('Unmute at least one instrument.');
  if (first != null && (first < loopStart || first > loopEnd)) setLoop();
  updateBand();
  playing = true;
  $('bandPlay').setAttribute('aria-pressed', 'true');
  $('focusPlay').textContent = 'Stop';
  setAction('bandPlay', 'Stop', 'pause');
  try {
    await band.start(progression, first ?? loopStart);
  } catch {
    stopBand();
    notify('Audio unavailable. Check your browser’s sound settings.');
  }
}
let loopStart = 0,
  loopEnd = 0;
function setLoop(from = 1, to = progression.length) {
  const n = progression.length;
  const bound = (x) => Math.min(n || 1, Math.max(1, Math.trunc(x) || 1));
  $('loopFrom').value = bound(from);
  $('loopTo').value = bound(Math.max(from, to));
  for (const id of ['loopFrom', 'loopTo']) $(id).max = n || 1;
  loopStart = +$('loopFrom').value - 1;
  loopEnd = +$('loopTo').value - 1;
  for (const id of ['loopFrom', 'loopTo', 'whole', 'bandPlay', 'savePage', 'focusPlay'])
    $(id).disabled = !n;
  [...grid.children].forEach((cell, i) =>
    cell.classList.toggle('outside', i + 1 < bound(from) || i + 1 > +$('loopTo').value),
  );
  updateBand();
}
let chartText = '',
  missingBars = [];
function spellGrid() {
  progression.forEach((bar, i) => {
    const cell = grid.children[i];
    if (missingBars[i]) {
      cell.textContent = '?';
      cell.classList.add('unknown');
      cell.setAttribute('aria-label', 'Correct unreadable bar ' + (i + 1));
      return;
    }
    const names = bar.map((c) => displayChord(c, +$('shift').value));
    cell.textContent = names.join(' ');
    cell.setAttribute('aria-label', 'Play from bar ' + (i + 1) + ', ' + cell.textContent);
    cell.classList.toggle('dense', names.join(' ').length > 7);
  });
}
function useChart(text, note) {
  const bars = text ? parseChart(text.replace(/(^|[|\n\r])\s*\?\s*(?=[|\n\r]|$)/g, '$1N.C.')) : [];
  if (bars.length > 512) throw Error('Use up to 512 bars on one page.');
  stopBand();
  progression = bars;
  chartText = text;
  missingBars = text
    .split(/[|\r\n]/)
    .filter((t) => t.trim())
    .map((t) => t.trim() === '?');
  const missing = missingBars.filter(Boolean).length;
  $('symbols').value = text;
  $('chordError').textContent = '';
  $('draft').textContent = missing
    ? note.split(' · ')[0] +
      ' · Tap ? to fix ' +
      missing +
      ' unclear ' +
      (missing === 1 ? 'bar' : 'bars') +
      '. Drums keep time there.'
    : note;
  $('editor').hidden = !!bars.length;
  $('cancelEdit').hidden = !bars.length;
  $('edit').hidden = !bars.length;
  grid.hidden = !bars.length;
  grid.replaceChildren(
    ...bars.map((bar, i) => {
      const cell = document.createElement('button');
      cell.dataset.bar = i + 1;
      cell.onclick = () => {
        if (!missingBars[i]) return startBand(i);
        $('edit').click();
        const index = missingBars.slice(0, i).filter(Boolean).length;
        const start = [...chartText.matchAll(/\?/g)][index].index;
        $('symbols').setSelectionRange(start, start + 1);
      };
      return cell;
    }),
  );
  spellGrid();
  setLoop();
  grid.scrollTop = 0;
}
function clearScore() {
  ++scoreRequest;
  useChart('', '');
  $('editor').hidden = true;
  $('rescan').disabled = false;
  $('erase').hidden = true;
}
function restoreChart(saved, note) {
  useChart(saved.text, note);
  $('style').value = saved.style;
  $('shift').value = saved.shift ?? 0;
  state.meter = saved.meter === 3 ? '3/4' : '4/4';
  tempo(saved.bpm);
  spellGrid();
}
async function readScore(scan = false) {
  const request = ++scoreRequest;
  const source = book,
    pageNo = book.page;
  const stale = () => request !== scoreRequest;
  stopBand();
  $('rescan').disabled = true;
  if (!scan) {
    clearScore();
    return loadPageChart();
  }
  $('draft').textContent = 'Scanning on this device…';
  // Serialize OCR so that rapid page turns cannot start multiple heavy workers.
  scanQueue = scanQueue
    .then(async () => {
      if (stale()) return;
      const page = await source.pdf.getPage(pageNo);
      if (stale()) return;
      const { lines, measures } = await scanLines(page, (p) => {
        if (!stale()) $('draft').textContent = 'Scanning locally · ' + Math.round(100 * p) + '%';
      });
      if (stale()) return;
      const draft = scanDraft(measures);
      if (draft) useChart(draft, 'Scan draft · Check the chords and bar lines.');
      else if (measures.length) {
        manualScore('Check the scan. Enter chords in place of each question mark.');
        $('symbols').value = measures.map(() => '?').join(' | ');
      } else offerDraft(lines, true);
    })
    .catch(() => {
      if (!stale()) manualScore('Scan unavailable. Enter the chords by hand.');
    })
    .finally(() => {
      if (!stale()) $('rescan').disabled = false;
    });
  return scanQueue;
}
function manualScore(message) {
  $('draft').textContent = message;
  $('editor').hidden = false;
  $('edit').hidden = true;
  grid.hidden = true;
  $('bandPlay').disabled = $('savePage').disabled = true;
  $('focusPlay').disabled = true;
}
function offerDraft(lines, scanned) {
  const text = extractChords(lines);
  if (!text) return manualScore('No clear chord symbols found. Type or paste the changes.');
  useChart(text, (scanned ? 'Scan' : 'PDF') + ' draft · Check the chords and bar lines.');
}
async function loadPageChart() {
  const request = ++scoreRequest;
  const edit = book.edits.get(book.page);
  if (edit) {
    restoreChart(edit, 'Edited in this tab · Save to keep.');
    $('erase').hidden = !edit.saved;
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(scoreKey()));
    if (saved) {
      restoreChart(saved, 'Saved on this device');
      $('erase').hidden = false;
      return;
    }
  } catch {
    /* Storage is optional. */
  }
  if (book.demo) return restoreChart(studies[book.page - 1], 'Original study · 32 bars, AABA');
  $('draft').textContent = 'Reading chord symbols…';
  $('edit').hidden = false;
  try {
    const page = await book.pdf.getPage(book.page);
    const lines = await scoreLines(page);
    if (request !== scoreRequest) return;
    if (!extractChords(lines) && location.protocol !== 'file:') return readScore(true);
    offerDraft(lines, false);
  } catch {
    if (request === scoreRequest)
      manualScore('Could not read the chords. Type or paste the changes.');
  }
}
$('edit').onclick = () => {
  scoreRequest++;
  stopBand();
  $('rescan').disabled = false;
  manualScore('Write the original chords before transposing.');
  $('symbols').focus();
};
$('symbols').oninput = () => {
  scoreRequest++;
  $('rescan').disabled = false;
};
$('cancelEdit').onclick = () => {
  scoreRequest++;
  useChart(chartText, 'Check the chords and bar lines.');
};
$('editor').onsubmit = (e) => {
  e.preventDefault();
  ++scoreRequest;
  try {
    const text = $('symbols').value.trim();
    if (!text) throw Error('Enter chords before playing.');
    useChart(text, 'Edited · Save to keep these changes.');
    book.edits.set(book.page, { ...bandSettings(), text, saved: !$('erase').hidden });
    $('rescan').disabled = false;
  } catch (err) {
    $('chordError').textContent = err.message;
  }
};
$('rescan').onclick = () => readScore(true);
$('savePage').onclick = () => {
  try {
    const { bpm, style, meter, shift } = bandSettings();
    localStorage.setItem(
      scoreKey(),
      JSON.stringify({ bpm, style, meter, shift, text: $('symbols').value }),
    );
    book.edits.delete(book.page);
    $('erase').hidden = false;
    $('draft').textContent = 'Saved on this device';
  } catch {
    notify('Storage unavailable. Changes last only until you leave the page.');
  }
};
$('erase').onclick = () => {
  try {
    localStorage.removeItem(scoreKey());
    book.edits.delete(book.page);
    $('erase').hidden = true;
    $('draft').textContent = 'Saved copy removed.';
  } catch {
    notify('Storage unavailable.');
  }
};
for (let n = -6; n <= 6; n++)
  $('shift').add(
    new Option(
      n === 0
        ? 'As written'
        : (n > 0 ? '+' : '') + n + ' semitone' + (Math.abs(n) === 1 ? '' : 's'),
      n,
    ),
  );
$('shift').value = 0;
$('shift').onchange = () => {
  updateBand();
  spellGrid();
};
$('style').onchange = updateBand;
$('timeSig').onchange = (e) => {
  state.meter = e.target.value;
  tempo(state.bpm);
};
$('bandBpm').onchange = (e) => tempo(+e.target.value || state.bpm);
$('bandTap').onclick = () => $('tap').click();
for (const id of parts) $(id).onchange = updateBand;
$('loopFrom').onchange = () => setLoop(+$('loopFrom').value, +$('loopTo').value);
$('loopTo').onchange = () =>
  setLoop(Math.min(+$('loopFrom').value, +$('loopTo').value), +$('loopTo').value);
$('whole').onclick = () => setLoop();
$('bandPlay').onclick = () => (playing ? stopBand() : startBand());
$('focusPlay').onclick = () => $('bandPlay').click();
function showTool(name) {
  document
    .querySelectorAll('[data-tool]')
    .forEach((button) =>
      button.setAttribute('aria-pressed', String(name === button.dataset.tool)),
    );
  document.querySelector('.desk').dataset.active = name;
}
for (const button of document.querySelectorAll('[data-tool]'))
  button.onclick = () => showTool(button.dataset.tool);
$('openFakebook').onclick = () => $('bookFile').click();
$('sample').onclick = async () => {
  if (loading) return;
  $('sample').disabled = true;
  $('sample').querySelector('span').textContent = 'Loading…';
  // Prime audio during the click, but always let people read the book if sound fails.
  const ready = band.prepare().then(
    () => true,
    () => false,
  );
  try {
    const data = embeddedReader
      ? Uint8Array.from(atob(embeddedReader.studies), (c) => c.charCodeAt(0))
      : await (await fetch('assets/studies.pdf?v=' + appBuild)).arrayBuffer();
    if (loading || book || document.hidden) return;
    const opened = await openFile(
      new File([data], 'Munich Studies.pdf', { type: 'application/pdf' }),
      true,
    );
    if (!opened || opened !== book || document.hidden) return;
    if (await ready) {
      if (opened === book && !document.hidden && !document.querySelector('dialog[open]'))
        await startBand();
    } else notify('Press Play when you’re ready.');
  } catch {
    status('Sample book unavailable. Try opening a local PDF.');
  } finally {
    $('sample').disabled = false;
    $('sample').querySelector('span').textContent = 'Play a study';
  }
};
