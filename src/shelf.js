// On a large stand the repertoire lives beside the score. On smaller screens
// the same controls move into a dialog, leaving page turns and playback visible.
const dockSpace = matchMedia('(min-width: 1180px)');
const bookDockSpace = matchMedia('(min-width: 1380px)');
let shelfSource,
  shelfKey,
  shelfLists,
  shelfRows,
  shelfMode = 'all';
let dockClosed = false,
  shelfLimit = 60;

function indexShelf() {
  const changed = shelfSource !== book;
  shelfSource = book;
  shelfKey = book ? 'room32.pages.v1.' + book.id : 'room32.repertoire.v1';
  shelfRows = new Map();
  if (book) {
    for (const entry of book.entries) {
      // A PDF has a single playable chart per physical page.
      if (!shelfRows.has(entry.page))
        shelfRows.set(entry.page, {
          id: entry.page,
          title: entry.title,
          detail: 'Page ' + entry.page,
          entry,
        });
    }
  } else {
    for (const song of [...songbook].sort((a, b) => a.title.localeCompare(b.title, 'en'))) {
      const id = identity(song.title);
      const style = { swing: 'Swing', ballad: 'Ballad', bossa: 'Bossa nova' }[song.style];
      shelfRows.set(id, {
        id,
        title: song.title,
        detail: song.key + ' · ' + style,
        search: identity([song.title, song.composer, style, song.key, song.recording].join(' ')),
      });
    }
  }
  if (changed) {
    shelfMode = 'all';
    shelfLimit = 60;
    $('findSong').value = '';
    let data;
    try {
      const raw = localStorage.getItem(shelfKey);
      if (raw && raw.length < 160000) data = JSON.parse(raw);
    } catch {
      /* The list can also live in the current tab. */
    }
    const allowed = book ? { has: (id) => isBookPage(id, book.pdf.numPages) } : shelfRows;
    shelfLists = readShelf(data, allowed);
  }
  $('listAll').textContent = book ? 'Pages' : 'Charts';
  $('findSong').placeholder = book ? 'Title or page number' : 'Title, composer or style';
  $('shelfHeading').textContent = book ? 'This book' : 'Repertoire';
  $('shelfItems').scrollTop = 0;
  placeShelf();
}

function placeShelf() {
  const wide = (book ? bookDockSpace : dockSpace).matches;
  const docked = wide && !dockClosed;
  if (wide && $('shelfDialog').open) $('shelfDialog').close();
  document.body.classList.toggle('docked', docked);
  $('shelfDock').hidden = !docked;
  const host = wide ? $('shelfDock') : $('shelfDialog');
  if ($('shelf').parentNode !== host) host.append($('shelf'));
  const nav = docked ? $('wideSet') : $('smallSet');
  if ($('setNav').parentNode !== nav) nav.append($('setNav'));
  $('showShelf').setAttribute('aria-expanded', String(docked || $('shelfDialog').open));
}
for (const query of [dockSpace, bookDockSpace]) query.addEventListener('change', placeShelf);
$('shelfDialog').onclose = placeShelf;
$('hideShelf').onclick = () => {
  dockClosed = true;
  placeShelf();
  $('showShelf').focus();
};
$('showShelf').onclick = () => {
  dockClosed = false;
  placeShelf();
  setShelfMode(shelfLists.order.length ? 'order' : 'all');
  if ($('shelfDock').hidden) {
    $('shelfDialog').showModal();
    $('showShelf').setAttribute('aria-expanded', 'true');
  } else $('findSong').focus();
};
function setShelfMode(mode) {
  shelfMode = mode;
  $('findSong').value = '';
  resetShelfFilter();
}
function resetShelfFilter() {
  shelfLimit = 60;
  $('shelfItems').scrollTop = 0;
  refreshShelf();
}
for (const tab of document.querySelectorAll('[data-list]'))
  tab.onclick = () => setShelfMode(tab.dataset.list);
$('findSong').oninput = resetShelfFilter;

function persistShelf() {
  try {
    localStorage.setItem(shelfKey, JSON.stringify(shelfLists));
  } catch {
    $('storageWarning').hidden = false;
    $('shelfHint').textContent = 'Storage unavailable. This list lasts only in this tab.';
  }
}
function nowId() {
  return book ? book.page : activeTune && identity(activeTune.title);
}
function shelfRow(id) {
  return shelfRows.get(id) ?? { id, title: 'Page ' + id, detail: 'PDF' };
}
function openFromShelf(id) {
  // Avoid losing a handwritten correction when switching tunes.
  if (
    !$('editor').hidden &&
    $('symbols').value.trim() &&
    $('symbols').value !== chartText &&
    !window.confirm('Leave this draft and open another chart?')
  )
    return;
  if ($('shelfDialog').open) $('shelfDialog').close();
  const item = shelfRow(id);
  if (book) {
    if (item.entry) selectChart(item.entry);
    else viewPage(id);
  } else chooseTune(item.title);
  showTool('trio');
  window.scrollTo(0, 0);
}
function shelfIcon(name, label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.onclick = action;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#ph-' + name);
  svg.append(use);
  svg.setAttribute('aria-hidden', 'true');
  button.append(svg);
  return button;
}
function adjustShelf(item, list, action, button) {
  const parent = $('shelfItems');
  const old = button.parentElement;
  const i = Array.prototype.indexOf.call(parent.children, old);
  const control = Array.prototype.indexOf.call(old.children, button);
  const next = changeOrder(shelfLists[list], item.id, action);
  shelfLists[list] = next;
  const at = next.indexOf(item.id);
  const message =
    list === 'order'
      ? at < 0
        ? 'removed from set'
        : 'number ' + (at + 1) + ' in set'
      : at < 0
        ? 'removed from starred tunes'
        : 'starred';
  $('setStatus').textContent = item.title + ', ' + message + '.';
  refreshShelf();
  persistShelf();
  const row =
    Array.from(parent.children).find((el) => el.dataset.id === String(item.id)) ??
    parent.children[i] ??
    parent.lastElementChild;
  const target = row?.children[control];
  const focus = target && !target.disabled ? target : (row?.firstElementChild ?? $('findSong'));
  focus.focus({ preventScroll: true });
  if (action !== 'toggle') focus.scrollIntoView({ block: 'nearest' });
}
function makeShelfRow(item, position, starred, current) {
  const { id, title, detail } = item;
  const row = document.createElement('div');
  row.setAttribute('role', 'listitem');
  row.className = 'shelfRow';
  row.dataset.id = id;
  const pick = document.createElement('button');
  pick.className = 'shelfTitle';
  const strong = document.createElement('strong');
  strong.textContent = title;
  const caption = document.createElement('span');
  caption.textContent = detail;
  pick.append(strong, caption);
  if (id === current) pick.setAttribute('aria-current', 'true');
  pick.onclick = () => openFromShelf(id);
  row.append(pick);
  if (shelfMode === 'order') {
    row.dataset.position = position + 1;
    for (const direction of ['up', 'down']) {
      const move = shelfIcon('caret-' + direction, 'Move ' + title + ' ' + direction, (e) =>
        adjustShelf(item, 'order', direction, e.currentTarget),
      );
      move.disabled =
        direction === 'up' ? position === 0 : position === shelfLists.order.length - 1;
      row.append(move);
    }
  } else {
    const star = shelfIcon(starred ? 'star-fill' : 'star', 'Star ' + title, (e) =>
      adjustShelf(item, 'starred', 'toggle', e.currentTarget),
    );
    star.setAttribute('aria-pressed', String(starred));
    row.append(star);
  }
  const inSet = position !== undefined;
  const icon = inSet ? (shelfMode === 'order' ? 'minus' : 'check') : 'plus';
  const label = inSet ? 'Remove ' + title + ' from set' : 'Add ' + title + ' to set';
  const toggle = shelfIcon(icon, label, (e) =>
    adjustShelf(item, 'order', 'toggle', e.currentTarget),
  );
  if (inSet) toggle.classList.add('inSet');
  row.append(toggle);
  return row;
}
function refreshShelf() {
  const current = nowId();
  const { order, starred } = shelfLists;
  const positions = new Map(order.map((id, i) => [id, i]));
  const stars = new Set(starred);
  const index = order.indexOf(current);
  $('setCount').textContent = order.length || '';
  $('setNav').hidden = !order.length;
  $('setPrev').disabled = index < 1;
  $('setNext').disabled = index >= order.length - 1;
  $('setPrev').onclick = () => openFromShelf(order[index - 1]);
  $('setNext').onclick = () => openFromShelf(order[index + 1]);
  $('setNow').textContent =
    index < 0 ? 'Start set · ' + order.length : 'In set · ' + (index + 1) + ' / ' + order.length;
  $('setNow').title = index < 0 ? 'Open first tune' : 'View set list';
  $('setNow').onclick = () => (index < 0 ? openFromShelf(order[0]) : $('showShelf').click());
  for (const tab of document.querySelectorAll('[data-list]'))
    tab.setAttribute('aria-pressed', String(tab.dataset.list === shelfMode));
  const search = identity($('findSong').value);
  let rows;
  if (shelfMode === 'all') {
    rows = Array.from(shelfRows.values());
    if (book && current && !shelfRows.has(current)) rows.unshift(shelfRow(current));
  } else rows = shelfLists[shelfMode].map(shelfRow);
  if (search)
    rows = rows.filter((item) =>
      (item.search ?? identity(item.title + ' ' + item.detail)).includes(search),
    );
  const container = $('shelfItems');
  const visible = rows
    .slice(0, shelfLimit)
    .map((item) => makeShelfRow(item, positions.get(item.id), stars.has(item.id), current));
  if (visible.length < rows.length) {
    const more = document.createElement('button');
    more.textContent = 'Show more · ' + (rows.length - visible.length);
    more.onclick = () => {
      const next = shelfLimit;
      shelfLimit += 60;
      refreshShelf();
      container.children[next]?.firstElementChild?.focus();
    };
    visible.push(more);
  }
  container.replaceChildren(...visible);
  $('shelfHint').textContent =
    search && !rows.length
      ? 'No matches. Try a shorter search.'
      : shelfMode === 'order' && !rows.length
        ? 'Use + beside a title to add it to your set.'
        : shelfMode === 'starred' && !rows.length
          ? 'Tap a star beside a title to keep it here.'
          : shelfMode === 'order'
            ? 'Use the arrows to change the order.'
            : rows.length +
              (book
                ? rows.length === 1
                  ? ' page'
                  : ' pages'
                : rows.length === 1
                  ? ' chart'
                  : ' charts') +
              ' · Use + to build a set.';
}
