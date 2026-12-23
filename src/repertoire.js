// A daily selection and a manually chosen tune are different things.
// Browsing should never change the next day's exclusion.
const withCharts = songbook.map((s) => s.title);
const byName = new Map(songbook.map((s) => [identity(s.title), s]));
const compact = window.matchMedia('(max-width: 800px)');
let activeTune,
  repertoire,
  extraTune = 0;
function placeTransport() {
  const parent = compact.matches && !book ? $('mobilePlay') : $('playPosition');
  const controls = document.querySelector('.transport');
  if (controls.parentNode !== parent) parent.append(controls);
}
compact.addEventListener('change', placeTransport);
function placeChart() {
  (book ? $('pdfGrid') : $('homeGrid')).append($('chartBlock'));
  (book ? $('pdfLoop') : $('homeLoop')).append($('loopPicker'));
  $('rescan').hidden = !book || !!embeddedReader;
  $('reference').hidden = !book;
  $('copyTune').hidden = !!book || !activeTune;
  $('turnBack').hidden = !book;
  $('savePage').textContent = book ? 'Save on device' : 'Save changes';
  $('erase').textContent = book ? 'Forget' : 'Restore original';
  placeTransport();
}
function pickFromRepertoire() {
  if (shelfSource !== null) indexShelf();
  const yesterday = state.picks[dateKey(day - 1)] || '';
  const titles =
    state.own && state.custom.length >= 2 ? state.custom : state.full ? catalogue : withCharts;
  repertoire = makeBookSet(
    titles.map((title) => ({ title })),
    day,
    yesterday,
  );
  state.picks[dateKey(day)] = repertoire.daily.title;
  for (const date in state.picks) if (date < dateKey(day - 2)) delete state.picks[date];
  persist();
  extraTune = 0;
  $('last').textContent = yesterday
    ? 'Yesterday · ' + yesterday
    : titles.length +
      (state.full ? ' titles from The Real Book' : ' tunes') +
      ' · New pick at midnight';
  $('date').textContent = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  chooseTune(repertoire.daily.title);
}
function chooseTune(title) {
  stopClick();
  pause();
  stopBand();
  take = 0;
  tune = title;
  activeTune = byName.get(identity(tune));
  $('copyTune').hidden = !activeTune;
  const isDaily = tune === repertoire.daily.title;
  $('title').textContent = tune;
  $('title').className = tune.length > 25 ? 'longest' : tune.length > 14 ? 'long' : '';
  $('source').textContent =
    activeTune?.composer || (state.own ? 'My list' : 'The Real Book · Volume I, Sixth Edition');
  $('backDaily').textContent = isDaily ? 'Today’s pick' : '← Today’s pick';
  $('backDaily').disabled = isDaily;
  $('nextTune').disabled = !repertoire.others.length && isDaily;
  const query = tune + ' ' + (activeTune?.recording || 'jazz standard');
  $('recording').textContent = activeTune?.recording || tune;
  $('recordings').href =
    'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  document.title = tune + ' · Room 32';
  $('shift').value = 0;
  renderSet();
  resetTimer();
  showTool('trio');
  readScore();
  refreshShelf();
}
$('nextTune').onclick = () => {
  const { others, daily } = repertoire;
  if (!others.length || (others.length === 1 && tune === others[0].title))
    return chooseTune(daily.title);
  let next;
  do {
    next = others[extraTune++ % others.length];
  } while (next.title === tune);
  chooseTune(next.title);
};
$('backDaily').onclick = () => chooseTune(repertoire.daily.title);
$('copyTune').onclick = async () => {
  if (book || !activeTune) return;
  // Only share public tune identifiers. Never copy a book name, a chart or notes.
  const url = new URL('https://oguzcankoseoglu.github.io/room-32/');
  if (!embeddedReader) url.searchParams.set('v', appBuild);
  url.hash = identity(activeTune.title);
  try {
    await navigator.clipboard.writeText(url.href);
    notify('Tune link copied. Your edits stay on this device.');
  } catch {
    window.prompt('Copy tune link', url.href);
  }
};
function engrave(cell, names, index) {
  cell.replaceChildren();
  const part =
    activeTune?.starts.at(-1).last === progression.length &&
    activeTune.starts.find((s) => s.first === index + 1);
  if (part) cell.dataset.part = part.letter;
  else delete cell.dataset.part;
  const symbol = (text) => text.replaceAll('b', '♭').replaceAll('#', '♯');
  for (const name of names) {
    const chord = document.createElement('span');
    const match = name.match(/^([A-G][b#]?)([^/]*)(.*)$/);
    if (!match) chord.textContent = name;
    else {
      const [, root, quality, bass] = match;
      chord.textContent = symbol(root);
      if (quality) {
        const extension = document.createElement('sup');
        extension.textContent = symbol(
          quality.replace('maj7', 'Δ7').replace('m7b5', 'ø7').replace('dim7', '°7'),
        );
        chord.append(extension);
      }
      if (bass) chord.append(symbol(bass));
    }
    if (cell.childElementCount) cell.append(' ');
    cell.append(chord);
  }
  cell.classList.toggle('many', names.length > 2);
}
function showSections() {
  const n = progression.length;
  $('formStrip').hidden = !n;
  const cue = phrases.get(activeTune?.title);
  $('phrase').hidden = !(cue && activeTune.text === chartText && !book);
  if (!$('phrase').hidden) {
    const [first, last, note] = cue;
    $('cue').textContent = note;
    $('phraseLoop').textContent = 'Loop bars ' + first + '–' + last + ' →';
    $('phraseLoop').onclick = () => {
      setLoop(first, last);
      if (compact.matches) $('mobilePlay').scrollIntoView({ block: 'start' });
    };
  }
  const sections = $('sections');
  sections.replaceChildren();
  if (!n) return;
  const part = $('instrumentKey').selectedOptions[0].text;
  const shift = +$('shift').value + cycleOffset;
  let key = '';
  if (activeTune && activeTune.text === chartText) {
    const soundingKey = (offset) => transposedKey(activeTune.key, offset).label;
    key = soundingKey(shift);
    if (+$('instrumentKey').value)
      key += ' · Written ' + soundingKey(shift + +$('instrumentKey').value);
  }
  $('keyName').textContent = [key || part, n + (n === 1 ? ' bar' : ' bars')].join(' · ');
  if (activeTune?.starts.at(-1).last !== n || activeTune.starts.length < 2) return;
  const label = document.createElement('span');
  label.textContent = 'Loop';
  sections.append(label);
  for (const { letter, first, last } of activeTune.starts) {
    const button = document.createElement('button');
    button.textContent = letter;
    button.title = 'Loop ' + letter + ' · bars ' + first + '–' + last;
    button.setAttribute('aria-label', button.title);
    button.dataset.start = first;
    button.dataset.end = last;
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') === 'true') setLoop();
      else setLoop(first, last);
    };
    sections.append(button);
  }
  markSection();
}
function markSection() {
  for (const button of $('sections').querySelectorAll('button')) {
    button.setAttribute(
      'aria-pressed',
      String(+button.dataset.start === loopStart + 1 && +button.dataset.end === loopEnd + 1),
    );
  }
}
function listTunes() {
  const search = identity($('search').value);
  const scope = $('scope').value;
  const tracks = scope === 'book' ? catalogue : scope === 'own' ? state.custom : withCharts;
  const matches = tracks
    .filter((t) => {
      const song = byName.get(identity(t));
      return identity(t + ' ' + (song?.composer ?? '') + ' ' + (song?.recording ?? '')).includes(
        search,
      );
    })
    .sort((a, b) => a.localeCompare(b, 'en'));
  const buttons = matches.map((title) => {
    const b = document.createElement('button');
    const song = byName.get(identity(title));
    const label = document.createElement('strong');
    label.textContent = title;
    const info = document.createElement('span');
    info.textContent = song ? song.composer : 'Title only';
    b.append(label, info);
    if (tune === title) b.setAttribute('aria-current', 'true');
    b.onclick = () => {
      $('listDialog').close();
      if (book) {
        releaseBook();
        pickFromRepertoire();
      }
      chooseTune(title);
      window.scrollTo(0, 0);
    };
    return b;
  });
  $('tracks').replaceChildren(...buttons);
  $('tracks').scrollTop = 0;
  $('results').textContent = matches.length
    ? matches.length +
      (matches.length === 1 ? ' tune' : ' tunes') +
      (scope === 'playable'
        ? ' with practice changes'
        : ' · Title-only entries need your PDF or chords')
    : scope === 'own' && !state.custom.length
      ? 'Add your list under “Change the daily rotation”.'
      : 'No match. Try part of a name.';
}
$('search').oninput = listTunes;
$('scope').onchange = listTunes;
$('library').onclick = () => {
  $('choose').elements.source.value = state.own ? 'own' : state.full ? 'book' : 'playable';
  $('count').textContent =
    catalogue.length +
    ' titles from the C edition. ' +
    withCharts.length +
    ' include practice changes.';
  $('tunes').value = state.custom.join('\n');
  $('invalid').textContent = '';
  $('settings').open = false;
  $('search').value = '';
  $('scope').value = state.own ? 'own' : state.full ? 'book' : 'playable';
  listTunes();
  $('listDialog').showModal();
};
$('tunes').oninput = () => {
  $('choose').elements.source.value = 'own';
};
$('choose').onsubmit = (e) => {
  e.preventDefault();
  const custom = cleanTitles($('tunes').value.split('\n'));
  const source = $('choose').elements.source.value;
  if (
    custom.length > 10000 ||
    custom.some((t) => t.length > 120) ||
    (source === 'own' && custom.length < 2)
  ) {
    $('invalid').textContent = 'Use 2 to 10,000 unique titles, each up to 120 characters.';
    return;
  }
  state.own = source === 'own';
  state.full = source === 'book';
  state.custom = custom;
  $('listDialog').close();
  if (book) releaseBook();
  today();
};
