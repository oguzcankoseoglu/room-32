// The audio file contains isolated notes from CC0 recordings. Each row gives
// MIDI root, start time and safe duration in seconds. A new performance picks
// the closest recorded pitch and alternates available takes for repeated notes.
export function createSampler(regions, buffer) {
  const groups = new Map();
  for (const [instrument, rows] of Object.entries(regions)) {
    const pitches = new Map();
    for (const [root, offset, duration] of rows) {
      if (
        !Number.isInteger(root) ||
        !Number.isFinite(offset) ||
        offset <= 0 ||
        !Number.isFinite(duration) ||
        duration < 0.025 ||
        offset + duration > buffer.duration
      )
        throw Error('Incomplete instrument recording.');
      if (!pitches.has(root)) pitches.set(root, { takes: [], next: 0 });
      pitches.get(root).takes.push({ offset, duration });
    }
    groups.set(instrument, pitches);
  }
  return (instrument, note) => {
    const pitches = groups.get(instrument === 'count' ? 'stick' : instrument);
    let closest;
    for (const root of pitches.keys()) {
      if (closest === undefined || Math.abs(note - root) < Math.abs(note - closest))
        closest = root;
    }
    const group = pitches.get(closest);
    const take = group.takes[group.next++ % group.takes.length];
    return { buffer, ...take, rate: 2 ** ((note - closest) / 12) };
  };
}

let decodedTrio;
async function decodeTrio(audio) {
  let bytes;
  if (embeddedTrio) {
    bytes = Uint8Array.from(atob(embeddedTrio), (c) => c.charCodeAt(0)).buffer;
  } else {
    const response = await fetch('./assets/trio.mp3?v=' + appBuild, {
      signal: AbortSignal.timeout(15000),
      credentials: 'omit',
      redirect: 'error',
    });
    if (!response.ok) throw Error('Trio unavailable.');
    bytes = await response.arrayBuffer();
  }
  return audio.decodeAudioData(bytes);
}
async function prepareSamples(audio) {
  if (!decodedTrio) {
    decodedTrio = decodeTrio(audio).catch(() => {
      decodedTrio = null;
      return null;
    });
  }
  // An offline cache miss or slow connection must not block a downbeat.
  let timer;
  try {
    const buffer = await Promise.race([
      decodedTrio,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), 1300);
      }),
    ]);
    return buffer ? createSampler(sampleRegions, buffer) : null;
  } finally {
    clearTimeout(timer);
  }
}
