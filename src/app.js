const $ = (id) => document.getElementById(id);
const storageKey = 'daily-changes.v1';
let preferences = {};
try {
  preferences = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {
  $('storageWarning').hidden = false;
}
const state = {
  custom: [],
  own: false,
  picks: {},
  logs: [],
  bpm: 100,
  meter: '4/4',
  duration: 20,
  ...preferences,
};
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    $('storageWarning').hidden = false;
  }
}
let messageTimer;
function notify(text) {
  clearTimeout(messageTimer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  messageTimer = setTimeout(() => ($('notice').hidden = true), 3300);
}
function setAction(id, title, icon) {
  $(id).querySelector('span').textContent = title;
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + icon);
}

let day,
  tune,
  timer,
  startTimestamp,
  elapsed = 0;
const clock = () => performance.now();
const stepTimes = () => [0.25, 0.4, 0.35].map((f) => Math.round(state.duration * f * 60));
const prompts = [
  ['Find the melody', 'Sing the first phrase, then play it by ear.'],
  ['Map the changes', 'Play the roots, then connect the 3rds and 7ths.'],
  ['Trade fours', 'Play a four-bar idea. Answer it with a variation.'],
  ['Hear the form', 'Count the sections and sing the first note of each.'],
  ['Move the melody', 'Take the opening phrase through three keys.'],
  ['Leave space', 'Alternate two bars of playing with two bars of rest.'],
  ['Lock in the pulse', 'Clap the melody over a steady quarter-note pulse.'],
  ['Trace the bass', 'Sing the root movement through the whole form.'],
  ['Build a solo', 'Limit yourself to three notes for a full chorus.'],
];
function stamp(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
function renderSet() {
  $('duration').value = state.duration;
  const offset = (((day % 3) + 3) % 3) * 3;
  const stages = prompts.slice(offset, offset + 3).map(([name, desc], i) => {
    const row = document.createElement('div');
    row.className = 'stage';
    row.innerHTML = '<span class="step"></span><div><strong></strong><p></p></div><time></time>';
    row.querySelector('strong').textContent = name;
    row.querySelector('p').textContent = desc;
    row.querySelector('.step').textContent = '0' + (i + 1);
    return row;
  });
  $('stages').replaceChildren(...stages);
  paintTime();
}
function paintTime() {
  let total = 0;
  stepTimes().forEach((seconds, i) => {
    const stage = $('stages').children[i];
    const current = elapsed >= total && elapsed < total + seconds && (elapsed > 0 || timer);
    total += seconds;
    const complete = elapsed >= total;
    stage.classList.toggle('active', !!current);
    stage.classList.toggle('complete', complete);
    stage.querySelector('.step').textContent = complete ? '✓' : '0' + (i + 1);
    stage.querySelector('time').textContent = complete
      ? 'Done'
      : current
        ? stamp(Math.ceil(total - elapsed))
        : seconds % 60
          ? stamp(seconds)
          : seconds / 60 + ' min';
  });
  $('reset').disabled = !elapsed && !timer;
  $('duration').disabled = !!timer;
}
function pause() {
  if (!timer) return;
  elapsed = Math.min(state.duration * 60, (clock() - startTimestamp) / 1000);
  clearInterval(timer);
  timer = null;
  setAction('start', 'Resume', 'play');
  paintTime();
}
function resetTimer() {
  pause();
  elapsed = 0;
  setAction('start', 'Start practice', 'play');
  paintTime();
}
$('start').onclick = () => {
  if (timer) return pause();
  if (elapsed >= state.duration * 60) resetTimer();
  startTimestamp = clock() - elapsed * 1000;
  setAction('start', 'Pause', 'pause');
  timer = setInterval(() => {
    elapsed = (clock() - startTimestamp) / 1000;
    if (elapsed >= state.duration * 60) {
      pause();
      stopClick();
      setAction('start', 'Practise again', 'play');
      openLog();
    }
    paintTime();
  }, 200);
  paintTime();
};
$('duration').onchange = () => {
  state.duration = Number($('duration').value);
  resetTimer();
  persist();
};
$('reset').onclick = resetTimer;

function today() {
  day = localDay();
  const artist =
    day % 2 === 0
      ? ['assets/parker.webp', 'Charlie Parker', '1947', 'playing the saxophone']
      : ['assets/dizzy.webp', 'Dizzy Gillespie', '1946', 'holding a trumpet'];
  $('portrait').src = artist[0];
  $('portrait').alt = artist[1] + ' ' + artist[3];
  document.querySelector('figcaption').textContent =
    artist[1] + ' / NYC ' + artist[2] + ' • W. P. Gottlieb';
  const key = dateKey(day);
  const yesterday = state.picks[dateKey(day - 1)] || '';
  const titles = state.own ? state.custom : catalogue;
  tune = pick(titles, day, yesterday);
  state.picks[key] = tune;
  for (const date in state.picks) if (date < dateKey(day - 2)) delete state.picks[date];
  persist();
  $('title').textContent = tune;
  $('title').className = tune.length > 27 ? 'longest' : tune.length > 11 ? 'long' : '';
  $('date').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  $('source').textContent = state.own
    ? 'My own list · ' + titles.length + ' tunes'
    : 'The Real Book · Volume I, Sixth Edition';
  $('last').textContent = yesterday
    ? 'Yesterday · ' + yesterday
    : titles.length + ' tunes · A new pick at local midnight';
  $('recordings').href =
    'https://www.youtube.com/results?search_query=' + encodeURIComponent(tune + ' jazz standard');
  document.title = tune + ' · Daily Changes';
  renderSet();
  resetTimer();
}
function changeDay() {
  if (localDay() !== day && !$('logDialog').open) {
    stopClick();
    pause();
    today();
    notify('A new standard is ready.');
  }
}
setInterval(changeDay, 15000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopClick();
  else changeDay();
});
window.addEventListener('pageshow', changeDay);
document
  .querySelectorAll('.dismiss')
  .forEach((button) => (button.onclick = () => button.closest('dialog').close()));
$('library').onclick = () => {
  $('choose').elements.source.value = state.own ? 'own' : 'book';
  $('count').textContent =
    catalogue.length + ' titles from the C edition. Find each chart in your copy’s index.';
  $('tunes').value = state.custom.join('\n');
  $('invalid').textContent = '';
  $('listDialog').showModal();
};
$('tunes').oninput = () => {
  $('choose').elements.source.value = 'own';
};
$('choose').onsubmit = (e) => {
  e.preventDefault();
  const custom = cleanTitles($('tunes').value.split('\n'));
  const own = $('choose').elements.source.value === 'own';
  if (own && (custom.length < 2 || custom.some((t) => t.length > 120))) {
    $('invalid').textContent = 'Use at least two unique titles, each up to 120 characters.';
    return;
  }
  state.own = own;
  state.custom = custom;
  $('listDialog').close();
  stopClick();
  pause();
  today();
};

let taps = [];
const metronome = createMetronome((beat) => {
  [...$('beats').children].forEach((dot, i) => dot.classList.toggle('lit', i + 1 === beat));
});
function tempo(value) {
  state.bpm = Math.max(35, Math.min(280, Math.round(value)));
  $('rate').value = state.bpm;
  $('bpm').textContent = state.bpm;
  $('meter').value = state.meter;
  const triple = state.meter === '3/4';
  $('beats').lastElementChild.hidden = triple;
  metronome.set(state.bpm, triple ? 3 : 4, state.meter === 'backbeat');
  persist();
}
$('rate').oninput = (e) => tempo(+e.target.value);
$('slower').onclick = () => tempo(state.bpm - 1);
$('faster').onclick = () => tempo(state.bpm + 1);
$('meter').onchange = (e) => {
  state.meter = e.target.value;
  tempo(state.bpm);
};
$('tap').onclick = () => {
  const now = clock();
  if (now - taps.at(-1) > 2000) taps = [];
  taps.push(now);
  taps = taps.slice(-5);
  if (taps.length > 1) tempo((60000 * (taps.length - 1)) / (now - taps[0]));
  else notify('Keep tapping to set the tempo.');
};
function stopClick() {
  metronome.stop();
  $('click').setAttribute('aria-pressed', 'false');
  setAction('click', 'Start click', 'play');
}
$('click').onclick = async () => {
  if ($('click').getAttribute('aria-pressed') === 'true') return stopClick();
  $('click').setAttribute('aria-pressed', 'true');
  setAction('click', 'Stop click', 'pause');
  try {
    await metronome.start();
  } catch {
    stopClick();
    notify('Audio unavailable. Check your browser’s sound settings.');
  }
};

function openLog() {
  if ($('logDialog').open) return;
  pause();
  stopClick();
  const key = dateKey(day);
  const entry = state.logs.find((l) => l.date === key && l.tune === tune);
  $('submit').textContent = entry ? 'Update practice' : 'Save practice';
  $('logTitle').textContent = tune + ' · ' + state.bpm + ' BPM';
  $('notes').value = entry?.notes || '';
  $('entries').textContent = state.logs.length ? 'Recent sessions' : 'No sessions yet';
  $('export').hidden = !state.logs.length;
  $('past').replaceChildren(
    ...state.logs.slice(0, 40).map((l) => {
      const row = document.createElement('article');
      const title = document.createElement('strong');
      const info = document.createElement('p');
      title.textContent = l.tune;
      info.textContent =
        l.date + ' · ' + l.bpm + ' BPM · ' + (l.meter === 'backbeat' ? '2 & 4' : l.meter);
      row.append(title, info, document.createTextNode(l.notes));
      return row;
    }),
  );
  $('logDialog').showModal();
}
$('finish').onclick = $('history').onclick = openLog;
$('logDialog').onclose = changeDay;
$('save').onsubmit = (e) => {
  e.preventDefault();
  const date = dateKey(day);
  state.logs = state.logs.filter((l) => l.date !== date || l.tune !== tune);
  state.logs.unshift({
    date,
    tune,
    bpm: state.bpm,
    meter: state.meter,
    notes: $('notes').value.trim(),
  });
  persist();
  $('logDialog').close();
  notify('Practice logged.');
};
$('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(state.logs, null, 2)], { type: 'application/json' }),
  );
  link.download = 'daily-changes-' + dateKey(day) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
today();
tempo(state.bpm);
