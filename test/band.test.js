import test from 'node:test';
import assert from 'node:assert/strict';
import { createBand, chorusShift } from '../src/band.js';

const c = { root: 0, intervals: [0, 4, 7, 11], bass: null, label: 'Cmaj7' };
const g = { root: 7, intervals: [0, 4, 7, 10], bass: 11, label: 'G7/B' };

// Advance the scheduler and the audio clock independently; keep onset times
// and pitch ramps so the tests check sounding notes as well as UI callbacks.
function setup(t, suspended = false) {
  let now = 0,
    pump,
    unlock;
  const events = [],
    gains = [],
    endings = [],
    positions = [];
  function param() {
    return {
      setValueAtTime(v) {
        this.value = v;
      },
      linearRampToValueAtTime(v) {
        this.end = v;
      },
      exponentialRampToValueAtTime(v) {
        this.end = v;
      },
      setTargetAtTime(v) {
        this.end = v;
      },
    };
  }
  function source(type) {
    return {
      type,
      frequency: param(),
      connect() {},
      disconnect() {},
      start(at) {
        this.at = at;
        events.push(this);
      },
      stop(at = now) {
        this.until = at;
      },
    };
  }
  const old = globalThis.AudioContext;
  globalThis.AudioContext = class {
    state = suspended ? 'suspended' : 'running';
    sampleRate = 44100;
    get currentTime() {
      return now;
    }
    resume() {
      return new Promise((resolve) => {
        unlock = () => {
          this.state = 'running';
          resolve();
        };
      });
    }
    createGain() {
      const gain = param();
      gains.push(gain);
      return { gain, connect() {}, disconnect() {} };
    }
    createBuffer() {
      return {
        getChannelData() {
          return new Float32Array(10);
        },
      };
    }
    createBufferSource() {
      return source('noise');
    }
    createOscillator() {
      return source('tone');
    }
    createBiquadFilter() {
      return { frequency: param(), Q: param(), connect() {}, disconnect() {} };
    }
  };
  t.after(() => {
    if (old === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = old;
  });
  t.mock.method(globalThis, 'setInterval', (fn) => {
    pump = fn;
    return 1;
  });
  t.mock.method(globalThis, 'clearInterval', () => {
    pump = null;
  });
  const band = createBand(
    (...args) => positions.push(args),
    () => endings.push(now),
  );
  band.set({ bpm: 120 });
  function tick(time) {
    now = time;
    pump?.();
  }
  function advance(time) {
    while (now + 0.015 < time) tick(now + 0.015);
    tick(time);
  }
  function heard() {
    return events.filter((e) => e.at < e.until && e.at <= now);
  }
  return { band, advance, tick, events, positions, heard, gains, endings, unlock: () => unlock() };
}

test('count-in, partial first chorus and repeated inclusive loop follow the audio clock', async (t) => {
  const { band, advance, positions } = setup(t);
  band.set({ from: 1, to: 2, meter: 3 });
  await band.start([[c], [g], [c, g], [null]], 2);
  advance(6.05);
  assert.deepEqual(positions, [
    [-1, 1, 1],
    [-1, 2, 1],
    [-1, 3, 1],
    [2, 1, 1],
    [2, 2, 1],
    [2, 3, 1],
    [1, 1, 2],
    [1, 2, 2],
    [1, 3, 2],
    [2, 1, 2],
    [2, 2, 2],
    [2, 3, 2],
    [1, 1, 3],
  ]);
  band.stop();
  advance(10);
  assert.equal(positions.length, 13);
});

test('slash bass transposes and half-bar changes land between beats in 3/4', async (t) => {
  const { band, advance, heard } = setup(t);
  band.set({ piano: false, drums: false, meter: 3, style: 'ballad', shift: 2 });
  await band.start([[c, g], [null]]);
  advance(4.5);
  const hits = heard().filter((e) => e.at >= 1.5 && e.frequency.end < 130);
  // Fundamentals settle to their target pitch after the pluck.
  const pitches = hits.map((e) => Math.round(69 + 12 * Math.log2(e.frequency.end / 440)) % 12);
  assert.deepEqual(pitches, [2, 1]);
  assert.deepEqual(
    hits.map((e) => Math.round(e.at * 1000)),
    [1530, 2280],
  );
  assert.equal(heard().filter((e) => e.at > 3).length, 0);
  band.stop();
});

test('a swung bass line walks into the next slash bass by semitone', async (t) => {
  const { band, advance, heard } = setup(t);
  band.set({ piano: false, drums: false });
  await band.start([[c], [g]]);
  advance(4.05);
  const line = heard()
    .filter((e) => e.at >= 2 && e.frequency.end < 130)
    .map((e) => Math.round(69 + 12 * Math.log2(e.frequency.end / 440)));
  assert.equal(line.length, 5);
  assert.deepEqual(
    line.slice(0, 3).map((n) => n % 12),
    [0, 4, 7],
  );
  assert.equal(line[4] % 12, 11);
  assert.equal(Math.abs(line[4] - line[3]), 1);
  band.stop();
});

test('piano plays three evenly spaced FM voicings and honours N.C.', async (t) => {
  const { band, advance, heard } = setup(t);
  band.set({ drums: false, bass: false, style: 'ballad' });
  await band.start([[c, g, c], [null]]);
  advance(5.9);
  const notes = heard().filter((e) => e.at >= 2);
  assert.equal(notes.length, 3 * 4 * 2);
  for (const [i, expected] of [
    [0, 2.03],
    [8, 2.03 + 2 / 3],
    [16, 2.03 + 4 / 3],
  ]) {
    assert.ok(Math.abs(notes[i].at - expected) < 1e-8);
  }
  band.stop();
});

for (const [style, offbeat] of [
  ['swing', 0.66],
  ['bossa', 0.5],
  ['ballad', null],
]) {
  test(style + ' percussion continues through rests with idiomatic subdivision', async (t) => {
    const { band, advance, heard } = setup(t);
    band.set({ style, piano: false, bass: false });
    await band.start([[null]]);
    advance(3);
    const hits = heard().filter((e) => e.at > 2.54 && e.type === 'noise');
    if (offbeat === null) assert.equal(hits.length, 0);
    else assert.ok(hits.some((e) => Math.abs(e.at - (2.53 + offbeat * 0.5)) < 1e-8));
    band.stop();
  });
}

test('live tempo and loop edits retime a queued downbeat, never burst after a stall', async (t) => {
  const { band, tick, advance, positions, heard } = setup(t);
  await band.start([[c], [g]]);
  advance(1.99);
  band.set({ bpm: 60, from: 1, to: 1, piano: false, bass: false, drums: false });
  advance(2.54);
  assert.deepEqual(positions.at(-1), [1, 1, 1]);
  assert.equal(heard().length, 8);
  tick(30);
  advance(30.2);
  assert.equal(positions.length, 6);
  band.stop();
});

test('stop while audio unlocks prevents delayed playback and malformed input is rejected', async (t) => {
  const { band, events, positions, advance, unlock } = setup(t, true);
  const starting = band.start([[c]]);
  band.stop();
  unlock();
  await starting;
  advance(5);
  assert.deepEqual(events, []);
  assert.deepEqual(positions, []);
  assert.throws(() => band.set({ bpm: NaN }), RangeError);
  await assert.rejects(band.start([[]]));
});

test('two bars of count-in, two waltz choruses and a full final beat', async (t) => {
  const { band, advance, positions, endings } = setup(t);
  band.set({ countIn: 2, meter: 3, choruses: 2, from: 1, to: 1 });
  await band.start([[g], [c]]);
  advance(6.02);
  assert.deepEqual(endings, []);
  assert.deepEqual(
    positions.slice(0, 6),
    [1, 2, 3, 1, 2, 3].map((beat) => [-1, beat, 1]),
  );
  assert.deepEqual(
    positions.slice(6),
    [1, 2].flatMap((n) => [1, 2, 3].map((beat) => [1, beat, n])),
  );
  advance(12);
  assert.equal(positions.length, 12);
  assert.equal(endings.length, 1);
  assert.ok(Math.abs(endings[0] - 6.03) < 0.016);
});

test('zero count-in starts inside the loop and the next pass speeds up on the downbeat', async (t) => {
  const { band, advance, positions, endings, heard } = setup(t);
  band.set({ countIn: 0, choruses: 2, stepBpm: 10, piano: false, drums: false });
  await band.start([[g], [c]], 1);
  advance(10);
  assert.deepEqual(positions[0], [1, 1, 1]);
  assert.deepEqual(positions[4], [0, 1, 2]);
  assert.equal(positions.length, 12);
  assert.equal(band.tempoAt(2), 130);
  assert.equal(band.tempoAt(500), 280);
  const hits = heard().filter((e) => e.frequency.end < 130);
  assert.equal(hits.length, 12);
  assert.ok(Math.abs(hits[5].at - hits[4].at - 60 / 130) < 0.001);
  assert.ok(Math.abs(endings[0] - (2.03 + (8 * 60) / 130)) < 0.016);
});

test('the mixer changes running levels without restarting the bar or the count', async (t) => {
  const { band, advance, gains, positions, endings } = setup(t);
  band.set({ bassLevel: 70, drums: false, pianoLevel: 60 });
  await band.start([[c]]);
  assert.deepEqual(
    gains.slice(1, 4).map((g) => g.value),
    [0.6, 0.7, 0],
  );
  advance(2.48);
  band.set({ bassLevel: 24, pianoLevel: 100, countIn: 2 });
  assert.deepEqual(
    gains.slice(1, 4).map((g) => g.end),
    [1, 0.24, 0],
  );
  advance(2.55);
  assert.deepEqual(positions.at(-1), [0, 2, 1]);
  band.stop();
  advance(30);
  assert.deepEqual(endings, []);
});

test('invalid mix, speed and repetition settings cannot reach the audio clock', (t) => {
  const { band } = setup(t);
  for (const bad of [
    { countIn: -1 },
    { choruses: Infinity },
    { stepBpm: -2 },
    { stepBpm: 1.5 },
    { pianoLevel: NaN },
    { drumsLevel: 101 },
    { bassLevel: '20' },
    { bass: 1 },
  ])
    assert.throws(() => band.set(bad), RangeError);
});

test('the bass plays the new key exactly on the chorus, with a matching approach', async (t) => {
  const { band, advance, heard } = setup(t);
  band.set({ piano: false, drums: false, choruses: 2, meter: 4, countIn: 0, stepKey: 5 });
  await band.start([[c]]);
  advance(4.5);
  const notes = heard()
    .filter((note) => note.frequency.end < 130)
    .map((note) => Math.round(69 + 12 * Math.log2(note.frequency.end / 440)) % 12);
  assert.equal(notes.length, 8);
  assert.equal(notes[0], 0);
  assert.ok([4, 6].includes(notes[3]));
  assert.equal(notes[4], 5);
  assert.throws(() => band.set({ stepKey: 3 }), RangeError);
});

test('fourths, fifths and semitones visit all twelve keys and return home', () => {
  for (const step of [5, 7, 1, -1]) {
    const pitches = Array.from({ length: 12 }, (_, i) => (12 + chorusShift(step, i + 1)) % 12);
    assert.equal(new Set(pitches).size, 12);
    assert.ok(chorusShift(step, 13) === 0);
  }
});
