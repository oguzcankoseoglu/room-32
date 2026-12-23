// Play the chart in view. Keep PDF contents and OCR results out of storage
// until the player explicitly saves a page.
let progression = [],
  playing = false,
  scoreRequest = 0,
  marked,
  scanQueue = Promise.resolve();
const grid = $('changes');
const homeEdits = new Map();
const edits = () => book?.edits ?? homeEdits;
const editKey = () => (book ? book.page : identity(tune));
const scoreKey = () =>
  book ? 'daily-changes.chart.v1.' + book.id + '.' + book.page : 'room32.chords.v1.' + editKey();
const parts = ['piano', 'bass', 'drums'];
const practiceKey = 'room32.practice.v1';
let practice = readPractice();
try {
  practice = readPractice(JSON.parse(localStorage.getItem(practiceKey)));
} catch {
  // Use defaults for unavailable or invalid preferences.
}
let currentChorus = 1;
let cycleOffset = 0;
function updateCycle(chorus) {
  const offset = chorusShift(+$('stepKey').value, chorus);
  if (cycleOffset === offset) return;
  cycleOffset = offset;
  spellGrid();
}
function readyLabel() {
  return ['No count-in', 'One-bar count-in', 'Two-bar count-in'][practice.countIn];
}
function displayTempo() {
  if (document.activeElement !== $('bandBpm')) {
    $('bandBpm').value = playing ? band.tempoAt(currentChorus) : state.bpm;
  }
}
const band = createBand(
  (bar, beat, chorus) => {
    currentChorus = chorus;
    updateCycle(chorus);
    displayTempo();
    const total = practice.choruses ? '/' + practice.choruses : '';
    $('where').textContent =
      bar < 0
        ? 'Count in · ' + beat
        : 'Bar ' + (bar + 1) + ' · ' + (total ? chorus + total : 'Pass ' + chorus);
    [...$('lights').children].forEach((el, i) => el.classList.toggle('on', beat === i + 1));
    if (book) followPerformance(bar, beat, chorus);
    if (marked === grid.children[bar]) return;
    marked?.removeAttribute('aria-current');
    marked = grid.children[bar];
    if (marked) {
      marked.setAttribute('aria-current', 'true');
      const y = marked.offsetTop - grid.scrollTop;
      if (y < 0 || y + marked.offsetHeight > grid.clientHeight) grid.scrollTop = marked.offsetTop;
    }
  },
  () => {
    stopBand();
    $('where').textContent =
      practice.choruses + (practice.choruses === 1 ? ' chorus' : ' choruses') + ' done';
  },
  prepareSamples,
);
function bandSettings() {
  const options = {
    ...practice,
    stepKey: +$('stepKey').value,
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
  $('timeSig').value = state.meter === '3/4' ? '3/4' : '4/4';
  $('lights').lastElementChild.hidden = state.meter === '3/4';
  if (progression.length) band.set(bandSettings());
  displayTempo();
}
function stopBand() {
  band.stop();
  playing = false;
  $('followLine').hidden = true;
  marked?.removeAttribute('aria-current');
  marked = null;
  currentChorus = 1;
  updateCycle(1);
  displayTempo();
  $('where').textContent = readyLabel();
  for (const el of $('lights').children) el.classList.remove('on');
  $('bandPlay').setAttribute('aria-pressed', 'false');
  $('focusPlay').textContent = 'Play';
  setAction('bandPlay', 'Play', 'play');
}
async function startBand(first) {
  if (!progression.length || $('bandPlay').disabled) return;
  endSelection();
  stopClick();
  if (!parts.some((id) => $(id).checked && practice[id + 'Level'] > 0))
    return notify('Turn up at least one instrument in the mixer.');
  if (first != null && (first < loopStart || first > loopEnd)) setLoop();
  currentChorus = 1;
  updateCycle(1);
  updateBand();
  if (book) turnToBar(first ?? loopStart);
  playing = true;
  $('bandPlay').setAttribute('aria-pressed', 'true');
  $('focusPlay').textContent = 'Stop';
  setAction('bandPlay', 'Stop', 'pause');
  try {
    $('soundSource').textContent = 'Preparing trio…';
    await band.start(progression, first ?? loopStart);
    $('soundSource').textContent = band.sampled()
      ? 'Acoustic trio'
      : 'Synth trio · samples unavailable';
  } catch {
    $('soundSource').textContent = 'Audio unavailable';
    stopBand();
    notify('Audio unavailable. Check your browser’s sound settings.');
  }
}
let loopStart = 0,
  loopEnd = 0;
let selectingBars = false,
  firstBar = null;
function showSelection() {
  const active = loopStart > 0 || loopEnd < progression.length - 1;
  $('loopPicker').hidden = !progression.length || !$('editor').hidden;
  $('pickBars').setAttribute('aria-pressed', String(selectingBars));
  $('pickBars').querySelector('span').textContent = selectingBars
    ? 'Cancel'
    : active
      ? loopStart === loopEnd
        ? 'Bar ' + (loopStart + 1)
        : 'Bars ' + (loopStart + 1) + '–' + (loopEnd + 1)
      : 'Select bars';
  $('resetBars').hidden = selectingBars || !active;
  $('loopGuide').hidden = !selectingBars;
  $('loopGuide').textContent = selectingBars
    ? firstBar === null
      ? 'Tap the first bar to loop.'
      : 'From bar ' + (firstBar + 1) + ' · Tap the last bar.'
    : '';
  grid.classList.toggle('choosing', selectingBars);
  grid.setAttribute(
    'aria-label',
    selectingBars ? 'Choose bars to repeat' : 'Choose a bar to start playback',
  );
  for (const cell of grid.children) {
    cell.classList.toggle('anchor', +cell.dataset.bar === firstBar + 1 && firstBar !== null);
    if (selectingBars) {
      if (!cell.dataset.playLabel) cell.dataset.playLabel = cell.getAttribute('aria-label');
      cell.setAttribute('aria-label', cell.textContent + ' · Select bar ' + cell.dataset.bar);
    } else if (cell.dataset.playLabel) {
      cell.setAttribute('aria-label', cell.dataset.playLabel);
      delete cell.dataset.playLabel;
    }
  }
}
function endSelection() {
  selectingBars = false;
  firstBar = null;
  showSelection();
}
$('pickBars').onclick = () => {
  if (selectingBars) return endSelection();
  stopBand();
  selectingBars = true;
  showSelection();
};
$('resetBars').onclick = () => setLoop();
function selectBoundary(i) {
  if (firstBar === null) {
    firstBar = i;
    return showSelection();
  }
  setLoop(Math.min(firstBar, i) + 1, Math.max(firstBar, i) + 1);
}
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
  markSection();
  endSelection();
}
let chartText = '',
  missingBars = [];
function spellGrid() {
  if (selectingBars) endSelection();
  const reference = book ? book.reference : activeTune;
  const key = reference && reference.text === chartText ? reference.key : null;
  const offset = +$('shift').value + +$('instrumentKey').value + cycleOffset;
  const spelling = key ? transposedKey(key, offset).names : undefined;
  for (const option of $('shift').options) {
    const n = +option.value;
    const steps = (n > 0 ? '+' : '') + n;
    option.text = key
      ? transposedKey(key, n).label + (n ? ' (' + steps + ')' : '')
      : n === 0
        ? 'As written'
        : steps + ' semitone' + (Math.abs(n) === 1 ? '' : 's');
  }
  progression.forEach((bar, i) => {
    const cell = grid.children[i];
    if (missingBars[i]) {
      cell.textContent = '?';
      cell.classList.add('unknown');
      cell.setAttribute('aria-label', '? · Correct unreadable bar ' + (i + 1));
      return;
    }
    const names = bar.map((c) => displayChord(c, offset, spelling));
    if (book) cell.textContent = names.join(' ');
    else engrave(cell, names, i);
    cell.setAttribute('aria-label', cell.textContent + ' · Play from bar ' + (i + 1));
    cell.classList.toggle('dense', names.join(' ').length > 7);
  });
  if (!book) showSections();
}
function useChart(text, note) {
  const {
    bars,
    missing: unreadable,
    starts,
  } = performanceChart(text, book ? book.pdf.numPages - book.page + 1 : 1);
  stopBand();
  progression = bars;
  pageStarts = starts;
  chartText = text;
  missingBars = unreadable;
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
      if (book && starts.includes(i) && starts.length > 1)
        cell.dataset.turn = book.page + starts.indexOf(i);
      cell.onclick = () => {
        if (selectingBars) return selectBoundary(i);
        if (!missingBars[i]) return startBand(i);
        if (book) turnToBar(i);
        $('edit').click();
        const index = missingBars.slice(0, i).filter(Boolean).length;
        const start = [...chartText.matchAll(/[?？]/gu)][index]?.index ?? 0;
        $('symbols').setSelectionRange(start, start + 1);
      };
      return cell;
    }),
  );
  spellGrid();
  setLoop();
  if (book && bars.length) {
    if (book.viewedPage !== book.page) previewPage(book.page);
    else if (starts.length > 1) paintSheet();
  }
  showLinkedPages();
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
    pageNo = book?.page;
  const stale = () => request !== scoreRequest;
  stopBand();
  $('rescan').disabled = true;
  if (!scan) {
    clearScore();
    if (book) matchReference();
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
  showLinkedPages();
  endSelection();
  $('edit').hidden = true;
  grid.hidden = true;
  $('bandPlay').disabled = $('savePage').disabled = true;
  $('focusPlay').disabled = true;
  $('formStrip').hidden = true;
  $('phrase').hidden = true;
}
function offerDraft(lines, scanned) {
  const text = extractChords(lines);
  if (!text) return manualScore('No clear chord symbols found. Type or paste the changes.');
  useChart(text, (scanned ? 'Scan' : 'PDF') + ' draft · Check the chords and bar lines.');
}
async function loadPageChart() {
  const request = ++scoreRequest;
  const edit = edits().get(editKey());
  if (edit) {
    restoreChart(edit, 'Edited in this tab · Save to keep.');
    $('erase').hidden = !edit.saved;
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(scoreKey()));
    if (validSavedChart(saved)) {
      if (book && byName.get(saved.standard)?.text === saved.text)
        book.reference = byName.get(saved.standard);
      restoreChart(saved, 'Saved on this device');
      $('erase').hidden = false;
      return;
    }
  } catch {
    /* Storage is optional. */
  }
  if (!book) {
    if (activeTune)
      return restoreChart(activeTune, 'Practice changes · Tap any bar to play from there.');
    return manualScore('Title only. Open your PDF or enter the changes below.');
  }
  $('draft').textContent = 'Reading chord symbols…';
  $('edit').hidden = false;
  try {
    const page = await book.pdf.getPage(book.page);
    const lines = await scoreLines(page);
    if (request !== scoreRequest) return;
    if (!embeddedReader && !extractChords(lines) && location.protocol !== 'file:')
      return readScore(true);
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
  if (book) showLinkedPages();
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
    edits().set(editKey(), { ...bandSettings(), text, saved: !$('erase').hidden });
    $('rescan').disabled = false;
  } catch (err) {
    $('chordError').textContent = err.message;
  }
};
$('rescan').onclick = () => {
  if (!book) return;
  if (
    (pageStarts.length > 1 ||
      (!$('editor').hidden && $('symbols').value !== chartText && $('symbols').value.trim())) &&
    !window.confirm(
      'Replace this draft with a scan of page ' +
        book.page +
        '? Your saved copy will stay on this device.',
    )
  )
    return;
  previewPage(book.page);
  readScore(true);
};
function matchReference() {
  book.reference = null;
  $('reference').open = false;
  $('referenceTune').value = byName.has(identity(tune)) ? identity(tune) : '';
  $('referenceTune').onchange();
}
for (const song of [...songbook].sort((a, b) => a.title.localeCompare(b.title, 'en')))
  $('referenceTune').add(new Option(song.title + ' · ' + song.key, identity(song.title)));
$('referenceTune').onchange = () => {
  $('useReference').disabled = !byName.has($('referenceTune').value);
};
$('useReference').onclick = () => {
  const song = byName.get($('referenceTune').value);
  if (!book || !song) return;
  if (
    !$('editor').hidden &&
    $('symbols').value !== chartText &&
    $('symbols').value.trim() &&
    !window.confirm('Replace your draft with this practice arrangement?')
  )
    return;
  // The PDF stays in view, and its stored chart changes only on explicit save.
  ++scoreRequest;
  book.reference = song;
  $('reference').open = false;
  $('rescan').disabled = false;
  restoreChart(song, song.title + ' · Practice changes. Check against the page.');
};
$('savePage').onclick = () => {
  try {
    const { bpm, style, meter, shift } = bandSettings();
    const standard =
      book?.reference?.text === chartText ? identity(book.reference.title) : undefined;
    localStorage.setItem(
      scoreKey(),
      JSON.stringify({ bpm, style, meter, shift, text: chartText, standard }),
    );
    edits().delete(editKey());
    $('erase').hidden = false;
    $('draft').textContent = 'Saved on this device';
  } catch {
    notify('Storage unavailable. Changes last only until you leave the page.');
  }
};
$('erase').onclick = () => {
  try {
    localStorage.removeItem(scoreKey());
    edits().delete(editKey());
    $('erase').hidden = true;
    if (book) $('draft').textContent = 'Saved copy removed.';
    else readScore();
  } catch {
    notify('Storage unavailable.');
  }
};
for (let n = -6; n <= 6; n++) $('shift').add(new Option('', n));
$('shift').value = 0;
$('shift').onchange = () => {
  updateBand();
  spellGrid();
};
$('instrumentKey').value = state.written ?? 0;
$('instrumentKey').onchange = () => {
  state.written = +$('instrumentKey').value;
  persist();
  spellGrid();
};
$('style').onchange = updateBand;
$('stepKey').onchange = () => {
  updateBand();
  updateCycle(currentChorus);
};
$('timeSig').onchange = (e) => {
  state.meter = e.target.value;
  tempo(state.bpm);
};
$('bandBpm').onchange = (e) => tempo(+e.target.value || state.bpm);
$('bandBpm').title = 'Starting tempo. The display follows the band while it plays.';
$('bandBpm').onfocus = () => {
  $('bandBpm').value = state.bpm;
};
$('bandBpm').onblur = () => requestAnimationFrame(displayTempo);
$('bandTap').onclick = () => $('tap').click();
for (const id of parts) $(id).onchange = updateBand;
function savePractice() {
  try {
    localStorage.setItem(practiceKey, JSON.stringify(practice));
  } catch {
    $('storageWarning').hidden = false;
  }
}
for (const id of ['countIn', 'choruses', 'stepBpm']) {
  $(id).value = practice[id];
  $(id).onchange = () => {
    practice[id] = +$(id).value;
    updateBand();
    if (!playing) $('where').textContent = readyLabel();
    savePractice();
  };
}
function updateFaders() {
  for (const id of parts) {
    const level = practice[id + 'Level'];
    $(id + 'Level').value = level;
    $(id + 'Level').setAttribute('aria-valuetext', level + ' percent');
    $(id + 'Gain').value = level + '%';
  }
}
updateFaders();
for (const id of parts) {
  $(id + 'Level').oninput = (e) => {
    practice[id + 'Level'] = +e.target.value;
    updateFaders();
    updateBand();
  };
  $(id + 'Level').onchange = savePractice;
}
$('mixToggle').onclick = () => {
  $('mixControls').hidden = !$('mixControls').hidden;
  $('mixToggle').setAttribute('aria-expanded', String(!$('mixControls').hidden));
};
$('mixReset').onclick = () => {
  for (const id of parts) {
    practice[id + 'Level'] = 100;
    $(id).checked = true;
  }
  updateFaders();
  updateBand();
  savePractice();
};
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
  placeTransport();
}
for (const button of document.querySelectorAll('[data-tool]'))
  button.onclick = () => showTool(button.dataset.tool);
