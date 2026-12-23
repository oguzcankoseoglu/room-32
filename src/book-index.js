// All three sources use physical PDF pages, starting at 1.
const BOOK_LIMIT = 10_000;
const TITLE_LIMIT = 200;

function isBookPage(n, max = BOOK_LIMIT) {
  return Number.isInteger(n) && n >= 1 && n <= max;
}

function bookTitle(raw) {
  if (typeof raw !== 'string' || raw.length > 1024) return '';
  return raw
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function sortedBookEntries(entries) {
  // Two different tunes can start on the same page.
  const seen = new Set();
  return entries
    .filter(({ page, title }) => {
      const key = page + ':' + title.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.page - b.page);
}

const bookFrontMatter =
  /^(?:(?:front |back |inside )?cover(?: page)?|title(?: page)?|copyright(?: page)?|credits|dedication|acknowledg[e]?ments|foreword|preface|intro(?:duction)?|how to use this book|toc|(?:table of )?contents|(?:alphabetical |song |title |composer )?index|index of (?:songs|titles|composers)|blank(?: page)?)$/i;

export async function readBookmarks(pdf) {
  const roots = await pdf.getOutline();
  if (!Array.isArray(roots) || !roots.length) return [];
  const stack = [];
  let count = 0;
  function pushItems(items) {
    count += items.length;
    if (count > BOOK_LIMIT)
      throw Error('This PDF has too many bookmarks. Use a page range instead.');
    for (let i = items.length - 1; i >= 0; i--) stack.push(items[i]);
  }
  pushItems(roots);
  const entries = [];
  // Walk iteratively so deeply nested outlines cannot exhaust the call stack.
  while (stack.length) {
    const item = stack.pop();
    if (!item || item.url) continue;
    if (Array.isArray(item.items) && item.items.length) {
      pushItems(item.items);
      continue;
    }
    const title = bookTitle(item.title);
    if (!/[\p{L}\p{N}]/u.test(title) || title.length > TITLE_LIMIT || bookFrontMatter.test(title))
      continue;
    try {
      const dest = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
      if (!Array.isArray(dest)) continue;
      const ref = dest[0];
      // PDF.js destinations contain either a zero-based index or an indirect page reference.
      const index = ref && typeof ref === 'object' ? await pdf.getPageIndex(ref) : ref;
      if (Number.isInteger(index) && isBookPage(index + 1, Math.min(pdf.numPages, BOOK_LIMIT))) {
        entries.push({ page: index + 1, title });
      }
    } catch {
      // A dangling destination in an otherwise usable outline should not discard the other songs.
    }
  }
  return sortedBookEntries(entries);
}

export function pageEntries(first, last, step, excluded = []) {
  if (!isBookPage(first) || !isBookPage(last) || first > last) {
    throw Error(
      'Choose a page range from 1 to 10,000 with the first page no later than the last.',
    );
  }
  if (!isBookPage(step))
    throw Error('Use a positive whole number up to 10,000 for the page step.');
  const skip = new Set(excluded);
  const entries = [];
  for (let page = first; page <= last; page += step) {
    if (!skip.has(page)) entries.push({ page, title: 'Page ' + page });
  }
  if (!entries.length) throw Error('All pages are excluded. Include at least one starting page.');
  return entries;
}

export function parseIndex(text, maxPage) {
  if (!isBookPage(maxPage)) throw Error('Use a PDF with 1 to 10,000 pages.');
  if (typeof text !== 'string' || text.length > 2_500_000)
    throw Error('Use a shorter text index.');
  const lines = text.trimEnd().split(/\r\n?|\n/, BOOK_LIMIT + 1);
  if (lines.length > BOOK_LIMIT) throw Error('Use at most 10,000 index lines.');
  const entries = [];
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) continue;
    const where = 'Line ' + (i + 1);
    if (line.length > TITLE_LIMIT + 64) throw Error(where + ' is too long.');
    // Dotted leaders disambiguate titles that begin with a number, such as 500 Miles High.
    const dotted = /^(.+?)(?:\.{2,}|…+)\s*(\d+)$/.exec(line);
    const prefix = /^(\d+)(?:\s*[:,-]\s*|\.\s+|\s+)(.+)$/.exec(line);
    const suffix = /^(.+?)\s+(\d+)$/.exec(line);
    const [, titleText, number] =
      dotted || (prefix && [line, prefix[2], prefix[1]]) || suffix || [];
    const title = bookTitle(titleText);
    if (!title || !/[\p{L}\p{N}]/u.test(title)) {
      throw Error(where + ' needs a page and a title. Try “5 All Blues” or “All Blues ... 5”.');
    }
    const page = Number(number);
    if (!isBookPage(page, maxPage))
      throw Error(where + ' needs a page from 1 to ' + maxPage + '.');
    if (title.length > TITLE_LIMIT)
      throw Error(where + ' has a title longer than 200 characters.');
    entries.push({ page, title });
  }
  if (!entries.length) throw Error('Enter at least one page and title.');
  return sortedBookEntries(entries);
}
