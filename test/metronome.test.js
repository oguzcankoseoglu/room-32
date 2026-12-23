import test from 'node:test';
import assert from 'node:assert/strict';
import { createMetronome } from '../src/metronome.js';

// Keep the Web Audio clock independent of the scheduling timer so a stalled
// tab, a tempo change and a queued click can be tested without real time.
function rig(t) {
  let now = 0;
  let pump;
  const beats = [];
  const voices = [];
  class Audio {
    state = 'running';
    get currentTime() {
      return now;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
      };
    }
    createOscillator() {
      const voice = {
        frequency: { setValueAtTime() {} },
        connect() {},
        disconnect() {},
        start(at) {
          this.startAt = at;
          voices.push(this);
        },
        stop(at = now) {
          this.stopAt = at;
        },
      };
      return voice;
    }
  }
  const original = globalThis.AudioContext;
  globalThis.AudioContext = Audio;
  t.after(() => {
    if (original === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = original;
  });
  t.mock.method(globalThis, 'setInterval', (fn) => {
    pump = fn;
    return 1;
  });
  t.mock.method(globalThis, 'clearInterval', () => {
    pump = null;
  });
  function tick(time) {
    now = time;
    pump?.();
  }
  function advance(time) {
    while (now + 0.015 < time) tick(now + 0.015);
    tick(time);
  }
  const clock = createMetronome((...args) => beats.push(args));
  const starts = () => voices.filter((v) => v.startAt < v.stopAt).map((v) => v.startAt);
  return { clock, tick, advance, beats, starts };
}

for (const [mode, bars, audible, meter, backbeat] of [
  ['trade', 8, 4, 4, false],
  ['trade', 8, 4, 4, true],
  ['gap', 4, 3, 3, false],
  ['gap', 4, 3, 4, true],
  ['steady', 4, 4, 4, true],
]) {
  test(`${mode} in ${meter}/4 with backbeat=${backbeat} counts every beat over two cycles`, async (t) => {
    const { clock, advance, beats, starts } = rig(t);
    clock.set(120, meter, backbeat, mode);
    await clock.start();
    const length = bars * meter * 2;
    advance(length / 2 + 0.03);
    assert.equal(beats.length, length + 1);
    const expected = [];
    for (let i = 0; i <= length; i++) {
      const beat = (i % meter) + 1;
      const bar = (Math.floor(i / meter) % bars) + 1;
      const silent = bar > audible;
      assert.deepEqual(beats[i], [beat, bar, silent]);
      if (!silent && (!backbeat || beat % 2 === 0)) {
        const at = Math.round(20 + i * 500);
        expected.push(at, at); // woodblock tone plus its overtone
      }
    }
    assert.deepEqual(
      starts().map((time) => Math.round(time * 1000)),
      expected,
    );
    clock.stop();
    assert.deepEqual(beats.at(-1), [0]);
  });
}

test('retiming keeps the place in the form, meter and mode restart on the next beat', async (t) => {
  const { clock, advance, beats, starts } = rig(t);
  clock.set(120, 4, false, 'trade');
  await clock.start();
  advance(2.49); // bar 2, beat 2 is scheduled but has not sounded
  clock.set(60, 4, false, 'trade');
  advance(3.03);
  assert.deepEqual(beats.at(-1), [2, 2, false]);
  assert.equal(beats.length, 6);
  assert.equal(starts().length, 12);
  clock.set(60, 4, false, 'gap');
  advance(4.03);
  assert.deepEqual(beats.at(-1), [1, 1, false]);
  advance(5.03);
  clock.set(60, 3, false, 'gap');
  advance(6.03);
  assert.deepEqual(beats.at(-1), [1, 1, false]);
  advance(9.03);
  assert.deepEqual(beats.at(-1), [1, 2, false]);
  clock.stop();
});

test('stop cancels queued audio, restart begins a new phrase and long stalls never burst', async (t) => {
  const { clock, tick, advance, beats, starts } = rig(t);
  clock.set(100, 4, false);
  await clock.start();
  clock.stop();
  assert.deepEqual(starts(), []);
  assert.deepEqual(beats, [[0]]);
  await clock.start();
  advance(0.1);
  assert.deepEqual(beats.at(-1), [1, 1, false]);
  tick(20);
  advance(20.3);
  assert.equal(beats.length, 3);
  assert.equal(starts().length, 4);
  assert.ok(starts().at(-1) >= 20);
  clock.stop();
  assert.throws(() => clock.set(120, 4, false, 'unknown'), RangeError);
});
