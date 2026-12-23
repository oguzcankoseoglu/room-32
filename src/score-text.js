function scoreViewport(page) {
  const view = page.getViewport({ scale: 1 });
  if (![view.width, view.height].every((n) => Number.isFinite(n) && n > 0 && n <= 1_000_000))
    throw Error('Unsupported score page dimensions.');
  return view;
}

// Chord roots and their superscript extensions are often separate PDF text objects.
// Group nearby baselines, then infer gaps using glyph bounds in page coordinates.
export async function scoreLines(page) {
  const { items } = await page.getTextContent();
  if (!Array.isArray(items) || items.length > 25000) throw Error('Too many score elements.');
  const view = page.getViewport ? scoreViewport(page) : null;
  const parts = [];
  let chars = 0;
  for (const item of items) {
    if (typeof item?.str !== 'string' || !item.transform) continue;
    chars += item.str.length;
    if (chars > 120000) throw Error('Too much text on this page.');
    if (!item.str.trim()) continue;
    const [, , a, b, x, y] = item.transform;
    const [left, top] = view?.convertToViewportPoint?.(x, y) ?? [x, -y];
    const size = item.height || Math.hypot(a, b) || 10;
    if (![left, top, size, item.width ?? 0].every(Number.isFinite) || size <= 0) continue;
    parts.push({ left, top, size, right: left + (item.width || 0), text: item.str.trim() });
  }
  const rows = [];
  for (const part of parts.sort((a, b) => a.top - b.top)) {
    const row = rows.at(-1);
    if (row && part.top - row[0].top <= Math.max(row[0].size, part.size) * 0.44) row.push(part);
    else rows.push([part]);
  }
  const lines = rows.map((row) => {
    const words = [];
    for (const part of row.sort((a, b) => a.left - b.left)) {
      const previous = words.at(-1);
      if (previous && part.left - previous.right <= part.size * 0.18) {
        previous.text += part.text;
        previous.right = Math.max(previous.right, part.right);
      } else words.push({ ...part });
    }
    return { top: words.reduce((y, w) => Math.max(y, w.top), -Infinity), words };
  });

  // Real barlines take priority over spacing. A small offscreen render also
  // works when the staff was embedded as an image beneath a PDF text layer.
  let staves = [];
  if (
    view &&
    page.render &&
    typeof document !== 'undefined' &&
    lines.some((row) => isChordLine(row) || isChordLine({ words: row.words.slice(1) }))
  ) {
    const scale = Math.min(2300 / Math.max(view.width, view.height), 3);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    try {
      const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
      await page.render({ canvasContext: ctx, viewport, background: 'white' }).promise;
      staves = scoreStaves(ctx, canvas.width, canvas.height, scale);
    } catch {
      // Text extraction still works if the browser cannot render this page.
    } finally {
      canvas.width = canvas.height = 0;
    }
  }
  return measureLines(lines, staves);
}

function isChordLine({ words }) {
  if (words.length < 2 || words.length > 64) return false;
  return words.every(
    ({ text }) =>
      text.length <= 64 &&
      /^(?:%|N\.?C\.?|[A-G](?:maj|min|dim|sus|aug|add|alt|[b♭#♯mMΔø°+−/(),0-9A-G-])*)$/u.test(
        text,
      ),
  );
}

// In a chord chart without a staff, look for a repeating grid of downbeats.
// A whole-measure gap on another line reveals the beat spacing when a row
// has two chords in every measure. Never infer a grid from just one row.
function repeatedColumns(chords) {
  const anchors = [];
  for (const { words } of chords) {
    if (words.length < 3) continue;
    const gaps = words.slice(1).map((w, i) => w.left - words[i].left);
    const step = Math.max(...gaps);
    if (step < words[0].size * 2.5) continue;
    if (gaps.filter((g) => g > step * 0.92).length >= 2) {
      anchors.push({ left: words[0].left, step });
    }
  }
  // Prefer a whole measure to a subdivided grid when both recur.
  return anchors
    .sort((a, b) => b.step - a.step)
    .find(
      ({ left, step }) =>
        anchors.filter(
          (other) =>
            Math.abs(other.left - left) < step * 0.2 && Math.abs(other.step - step) < step * 0.07,
        ).length >= 2,
    );
}

function measureLines(lines, staves) {
  const grid = repeatedColumns(lines.filter(isChordLine).slice(0, 128));
  return lines.map((row) => {
    const { top } = row;
    let words = row.words;
    const text = words.map((w) => w.text).join(' ');
    if (words.length < 2) return text;
    const staff = staves.find((s) => s.top >= top && s.top - top < s.gap * 6);
    // Drop rehearsal marks only with an explicit label or evidence they lie
    // in the clef margin. An ordinary A at a downbeat is a valid chord.
    const first = words[0];
    if (
      /^(?:\[[A-Z]\]|[A-Z]:|\d+[.)])$/.test(first.text) ||
      (staff &&
        /^[A-Z]$/.test(first.text) &&
        first.left < staff.left + 2.5 * staff.gap &&
        words[1].left > staff.left + 4 * staff.gap)
    )
      words = words.slice(1);
    if (!isChordLine({ words })) return text;
    let indices;
    if (staff && staff.bars.length) {
      indices = words.map((w) => staff.bars.filter((x) => x < w.left + staff.gap * 0.45).length);
    } else if (grid && Math.abs(words[0].left - grid.left) < grid.step * 0.2) {
      const gaps = words.slice(1).map((w, i) => w.left - words[i].left);
      const full = gaps.filter((g) => Math.abs(g - grid.step) < grid.step * 0.1);
      const width = full.length ? full.reduce((a, b) => a + b) / full.length : grid.step;
      const slots = words.map((w) => (w.left - words[0].left) / width);
      if (slots.some((x) => Math.abs(x * 4 - Math.round(x * 4)) > 0.23)) return text;
      indices = slots.map((x) => Math.floor(x + 0.06));
    } else return text;
    const bars = [];
    for (let i = 0; i < words.length; i++) {
      if (i === 0 || indices[i] !== indices[i - 1]) bars.push([]);
      bars.at(-1).push(words[i].text);
    }
    if (bars.length < 2 || bars.some((bar) => bar.length > 4)) return text;
    return bars.map((bar) => bar.join(' ')).join(' | ');
  });
}

// Five evenly spaced rules define a staff. Detect vertical strokes that span
// the whole staff, collapsing double barlines and omitting its outer edges.
function scoreStaves(ctx, width, height, scale = 1) {
  const staves = [];
  const { data } = ctx.getImageData(0, 0, width, height);
  const rules = [];
  let inside = false;
  for (let y = 0; y < height; y++) {
    let dark = 0;
    for (let x = 0; x < width; x += 2) {
      if (data[4 * (y * width + x)] < 175) dark++;
    }
    const ink = dark > width * 0.23;
    if (ink && !inside) rules.push(y);
    inside = ink;
  }
  for (let i = 0; i + 4 < rules.length; i++) {
    const gap = (rules[i + 4] - rules[i]) / 4;
    if (gap < 3 || gap > height / 30) continue;
    if (![1, 2, 3].every((n) => Math.abs(rules[i + n] - rules[i] - n * gap) <= gap * 0.2))
      continue;
    const top = rules[i];
    let left = 0,
      right = width - 1;
    const ink = (x, y) => data[(y * width + x) * 4] < 175;
    while (left < width && !ink(left, top)) left++;
    while (right > left && !ink(right, top)) right--;
    const bars = [];
    for (let x = left; x <= right; x++) {
      let count = 0;
      for (let y = top; y <= rules[i + 4]; y++) if (ink(x, y)) count++;
      if (count < gap * 3.6 || x - left < 4 * gap || right - x < 2 * gap) continue;
      if (!bars.length || x / scale - bars.at(-1) > (gap * 1.5) / scale) bars.push(x / scale);
    }
    staves.push({ top: top / scale, gap: gap / scale, left: left / scale, bars });
    i += 4;
  }
  return staves;
}

function clearScoreStaves(ctx, width, staves) {
  ctx.fillStyle = 'white';
  for (const { top, gap, left } of staves) {
    ctx.fillRect(0, top - gap * 0.35, width, gap * 5.2);
    // A boxed rehearsal letter can otherwise look like a bare major chord.
    ctx.fillRect(0, top - gap * 6.5, Math.min(left + gap * 3.5, width * 0.1), gap * 12);
  }
}

// On a ruled scan the shape of the form can survive even if the lettering
// doesn't. Keep empty measures so a dropped chord won't move the next downbeat.
export function scannedMeasures(lines, staves) {
  if (staves.length < 2) return [];
  const rows = [];
  for (const { top, gap, left, bars } of staves) {
    const words = lines
      .filter((line) => line.top <= top + gap && line.top > top - gap * 5)
      .flatMap((line) => line.words)
      .filter((w) => w.left > left + gap * 3 && w.size > gap * 0.6)
      .sort((a, b) => a.left - b.left);
    // The clef and time signature can create an extra upright at the start.
    const dividers = bars.filter((x) => x > left + gap * 10);
    if (!dividers.length || dividers.length > 11) return [];
    const row = Array.from({ length: dividers.length + 1 }, () => []);
    for (const word of words) {
      const position = dividers.filter((x) => x <= word.left + gap * 0.4).length;
      row[position].push(word.text);
    }
    rows.push(...row.map((cell) => cell.join(' ')));
  }
  return rows.length <= 512 ? rows : [];
}

export async function scanLines(page, onProgress = () => {}) {
  if (!['http:', 'https:'].includes(location.protocol)) {
    throw Error('Open the hosted app to use local text recognition.');
  }
  const base = new URL('./vendor/ocr/', location.href).href;
  onProgress(0);
  const { default: ocr } = await import(base + 'tesseract.esm.min.js');
  const { width, height } = scoreViewport(page);
  const scale = Math.min(2600 / Math.max(width, height), Math.sqrt(4_000_000 / (width * height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  let worker;
  try {
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    await page.render({ canvasContext: ctx, viewport, background: 'white' }).promise;
    const staves = scoreStaves(ctx, canvas.width, canvas.height);
    clearScoreStaves(ctx, canvas.width, staves);
    onProgress(0.1);
    // Tesseract reports some language initialization failures only via errorHandler.
    worker = await new Promise((resolve, reject) =>
      ocr
        .createWorker('eng', ocr.OEM.LSTM_ONLY, {
          workerPath: base + 'worker.min.js',
          workerBlobURL: false,
          corePath: base + 'tesseract-core-lstm.wasm.js',
          langPath: base,
          cacheMethod: 'none',
          errorHandler: reject,
          logger({ status, progress }) {
            if (status === 'recognizing text' && Number.isFinite(progress)) {
              onProgress(0.25 + 0.74 * Math.max(0, Math.min(1, progress)));
            }
          },
        })
        .then(resolve, reject),
    );
    onProgress(0.25);
    await worker.setParameters({ tessedit_pageseg_mode: ocr.PSM.SINGLE_BLOCK });
    const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
    onProgress(1);
    const lines = [];
    for (const block of data.blocks || []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          const words = line.words.map((w) => ({
            left: w.bbox.x0,
            size: w.bbox.y1 - w.bbox.y0,
            text: w.text.trim(),
          }));
          if (words.length) lines.push({ top: line.bbox.y1, words });
        }
      }
    }
    if (lines.length)
      return { lines: measureLines(lines, staves), measures: scannedMeasures(lines, staves) };
    return {
      measures: [],
      lines: data.text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    };
  } finally {
    canvas.width = canvas.height = 0;
    await worker?.terminate();
  }
}
