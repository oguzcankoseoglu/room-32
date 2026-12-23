// The audio clock runs the band. Only its beat notifications drive the UI.
export function createBand(onPosition) {
  let audio,
    noise,
    master,
    timer = null,
    generation = 0;
  let chart = [],
    startBar = 0,
    last = null,
    queued = null;
  let settings = {
    bpm: 100,
    meter: 4,
    style: 'swing',
    shift: 0,
    piano: true,
    bass: true,
    drums: true,
    from: 0,
    to: Infinity,
  };
  const voices = new Set();
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const pc = (n) => ((n % 12) + 12) % 12;
  const bassRoot = (chord) => (chord.bass ?? chord.root) + settings.shift;
  const bassNote = (pitch, previous) => {
    const low = 28 + pc(pitch - 28);
    return low <= 35 && Math.abs(low + 12 - previous) < Math.abs(low - previous) ? low + 12 : low;
  };

  // Choose close-position inversions that keep common tones and small voice
  // movements. Keep the thirds, sevenths and altered tones before doubling bass.
  function voicing(chord, previous) {
    const intervals = [...new Set(chord.intervals)];
    const order = [3, 4, 10, 11, 9, 6, 8, 2, 5];
    const rank = (i) => {
      if (!settings.bass && i === 0) return -1;
      if (i > 11) return 4;
      const position = order.indexOf(i);
      return position < 0 ? (i === 0 ? 11 : 10) : position;
    };
    const tones = [
      ...new Set(
        intervals
          .sort((a, b) => rank(a) - rank(b))
          .map((i) => pc(chord.root + settings.shift + i)),
      ),
    ].slice(0, 4);
    let best = [],
      cost = Infinity;
    for (const low of tones) {
      const bottom = 49 + pc(low - 49);
      const notes = tones.map((t) => bottom + pc(t - low)).sort((a, b) => a - b);
      const centre = (notes[0] + notes.at(-1)) / 2;
      const movement = notes.reduce((sum, n, i) => sum + Math.abs(n - (previous[i] ?? n)), 0);
      const score = movement + Math.abs(centre - 62) * 0.8;
      if (score < cost) {
        cost = score;
        best = notes;
      }
    }
    return best;
  }

  function register(source, at, length, nodes = []) {
    const voice = { source, at };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
    source.start(at);
    source.stop(at + length);
  }

  function envelope(at, length, peak, attack, sustain) {
    const env = audio.createGain();
    const param = env.gain;
    param.setValueAtTime(0, at);
    param.linearRampToValueAtTime(peak, at + attack);
    param.exponentialRampToValueAtTime(peak * sustain, at + length * 0.75);
    param.exponentialRampToValueAtTime(0.00001, at + length);
    env.connect(master);
    return env;
  }

  function tone(at, pitch, peak, length, bend = 1) {
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(pitch * bend, at);
    if (bend !== 1)
      osc.frequency.exponentialRampToValueAtTime(pitch, at + Math.min(0.055, length * 0.6));
    const env = envelope(at, length, peak, 0.002, 0.12);
    osc.connect(env);
    register(osc, at, length, [env]);
  }

  function keys(at, notes, length, velocity) {
    // A briefly bright FM attack softens to a sustained electric piano tone.
    notes.forEach((note, i) => {
      const start = at + i * 0.003;
      const pitch = hz(note);
      const carrier = audio.createOscillator(),
        tine = audio.createOscillator();
      const depth = audio.createGain();
      carrier.frequency.setValueAtTime(pitch, start);
      tine.frequency.setValueAtTime(pitch * 2.005, start);
      depth.gain.setValueAtTime(pitch * 0.72 * velocity, start);
      depth.gain.exponentialRampToValueAtTime(
        pitch * 0.045,
        start + Math.min(0.24, length * 0.72),
      );
      tine.connect(depth);
      depth.connect(carrier.frequency);
      const env = envelope(start, length, 0.072 * velocity, 0.007, 0.32);
      carrier.connect(env);
      register(tine, start, length, [depth]);
      register(carrier, start, length, [env]);
    });
  }

  function brush(at, pitch, level, length, attack = 0.003) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    const env = envelope(at, length, level, attack, 0.1);
    source.connect(filter);
    filter.connect(env);
    register(source, at, length, [filter, env]);
  }

  function upright(at, note, length, velocity) {
    const pitch = hz(note);
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(pitch * 1.022, at);
    osc.frequency.exponentialRampToValueAtTime(pitch, at + 0.042);
    const env = envelope(at, length, 0.22 * velocity, 0.006, 0.42);
    osc.connect(env);
    register(osc, at, length, [env]);
    tone(at, pitch * 2, 0.104 * velocity, length * 0.81, 1.015);
    tone(at, pitch * 3, 0.055 * velocity, length * 0.52);
    brush(at, 970, 0.075 * velocity, 0.05);
  }

  function percussion(at, b, bar, q) {
    const { style, meter } = settings;
    const back = b % 2 === 1;
    const kick = (t, level) => tone(t, 55, level, 0.125, 2.1);
    if (style === 'swing') {
      const ride = (t, level) => {
        brush(t, 6900, 0.077 * level, 0.34);
        tone(t, 3424, 0.014 * level, 0.34);
        tone(t, 5065, 0.009 * level, 0.25);
      };
      ride(at, back ? 1 : 0.79);
      if (back) {
        brush(at, 5800, 0.12, 0.086);
        ride(at + q * 0.66, 0.53);
      }
      if (b === 0) kick(at, 0.052);
    } else if (style === 'bossa') {
      brush(at, 7100, 0.056, 0.075);
      brush(at + q * 0.5, 6900, 0.037, 0.06);
      if (b === 0 || (b === 2 && meter === 4)) kick(at, 0.113);
      if (back) kick(at + q * 0.5, 0.073);
      // Two-bar bossa clave, in eighth-note units.
      for (const eighth of bar % 2 === 0 ? [0, 3, 6] : [2, 5]) {
        if (Math.floor(eighth / 2) === b) {
          const stick = at + (eighth % 2) * q * 0.5;
          tone(stick, 458, 0.062, 0.054);
          brush(stick, 2100, 0.09, 0.04);
        }
      }
    } else {
      brush(at, 3100, 0.065, Math.min(0.85, q * 0.94), 0.055);
      if (back) brush(at, 1700, 0.097, 0.14);
      else kick(at, 0.054);
    }
  }

  function limits() {
    const end = Math.min(settings.to, chart.length - 1);
    return [Math.min(settings.from, end), end];
  }

  function arrange(frame, q) {
    const { at, bar, beat } = frame,
      b = beat - 1;
    const { meter, style, drums, bass, piano, shift } = settings;
    if (bar === -1) {
      tone(at, b === 0 ? 1175 : 784, 0.17, 0.09);
      tone(at, b === 0 ? 1890 : 1262, 0.06, 0.034);
      return;
    }
    if (drums) percussion(at, b, bar, q);
    const row = chart[bar],
      [from, to] = limits();
    const after = chart[bar === to ? from : bar + 1];
    // Split at chord boundaries, including half-beats in 3/4 and triplets.
    row.forEach((chord, i) => {
      const start = (i * meter) / row.length,
        end = ((i + 1) * meter) / row.length;
      if (!chord || start >= b + 1 || end <= b) return;
      const onset = start >= b;
      const offset = Math.max(start, b);
      const hit = at + (offset - b) * q;
      const span = end - offset;
      const following = i + 1 < row.length ? row[i + 1] : after[0];
      if (piano) {
        const stab = style === 'swing' ? 0.66 : 0.5;
        const extra =
          style !== 'ballad' && !onset && (bar + frame.chorus) % 2 === b % 2 && span >= 1;
        if (onset || extra) {
          frame.keys = voicing(chord, frame.keys);
          const length =
            style === 'ballad' ? span : Math.min(extra ? 0.52 : 1.26, span - (extra ? stab : 0));
          keys(
            hit + (extra ? stab * q : 0),
            frame.keys,
            Math.max(0.06, length * q) + 0.044,
            extra ? 0.73 : 1,
          );
        }
      }
      if (!bass) return;
      const walk = style === 'swing';
      const halfNote = b === 2 && meter === 4 && span >= 1;
      if (!onset && !(walk && span >= 0.6) && !halfNote) return;
      let note = bassNote(bassRoot(chord), frame.bass);
      if (!onset) {
        if (walk && span <= 1 && following) {
          const target = bassNote(bassRoot(following), frame.bass);
          note = target > frame.bass ? target - 1 : target + 1;
        } else {
          const notes = chord.intervals;
          const fifth = notes.find((n) => [6, 7, 8].includes(n));
          const third = notes.find((n) => [2, 3, 4, 5].includes(n));
          const pitch = chord.root + shift + (halfNote ? (fifth ?? 0) : (third ?? fifth ?? 0));
          note = bassNote(pitch, frame.bass);
        }
      }
      frame.bass = note;
      const length = style === 'ballad' ? 1.86 : walk ? 0.94 : 1.22;
      upright(hit, note, Math.max(0.055, q * Math.min(span, length)), onset ? 1 : 0.8);
      if (style === 'bossa' && onset && span >= 2) {
        upright(hit + q * 1.5, note, 0.36 * q, 0.6);
      }
    });
  }

  function nextFrame(at) {
    const [from, to] = limits();
    let { bar, beat, chorus, keys, bass } = last || {
      bar: -1,
      beat: 0,
      chorus: 1,
      keys: [],
      bass: 36,
    };
    beat++;
    if (beat > settings.meter) {
      beat = 1;
      if (bar === -1) bar = Math.max(from, Math.min(to, startBar));
      else if (bar === to) {
        bar = from;
        chorus++;
      } else bar++;
    }
    if (bar !== -1 && (bar < from || bar > to)) {
      bar = from;
      beat = 1;
    }
    return { at, bar, beat, chorus, keys, bass };
  }

  function pump() {
    if (timer === null || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (queued && now >= queued.at) {
      last = queued;
      queued = null;
      onPosition(last.bar, last.beat, last.chorus);
    }
    if (timer === null || queued) return;
    const q = 60 / settings.bpm;
    const due = last ? last.at + q : now + 0.03;
    if (due - now > 0.085) return;
    queued = nextFrame(Math.max(due, now + 0.012));
    arrange(queued, q);
  }

  function stop() {
    ++generation;
    clearInterval(timer);
    timer = queued = last = null;
    if (!master) return;
    const now = audio.currentTime;
    master.gain.setTargetAtTime(0, now, 0.003);
    for (const { source } of voices) source.stop(now + 0.018);
    voices.clear();
    master = null;
  }

  // Mobile browsers need a user gesture before the PDF download begins.
  async function prepare() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) throw Error('This browser does not support Web Audio.');
    if (!audio || audio.state === 'closed') {
      audio = new Audio();
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (audio.state !== 'running') await audio.resume();
  }

  async function start(bars, first = 0) {
    stop();
    if (!Array.isArray(bars) || !bars.length || bars.some((b) => !Array.isArray(b) || !b.length)) {
      throw Error('Add at least one chord or rest per bar.');
    }
    const token = generation;
    await prepare();
    if (token !== generation) return;
    if (audio.state !== 'running') throw Error('Could not start audio.');
    chart = bars;
    startBar = Number.isInteger(first) ? first : 0;
    master = audio.createGain();
    master.gain.value = 0.78;
    master.connect(audio.destination);
    timer = setInterval(pump, 15);
    pump();
  }

  function set(options) {
    const s = { ...settings, ...options };
    if (
      !Number.isFinite(s.bpm) ||
      s.bpm < 20 ||
      s.bpm > 400 ||
      ![3, 4].includes(s.meter) ||
      !['swing', 'ballad', 'bossa'].includes(s.style) ||
      !Number.isInteger(s.shift) ||
      !Number.isInteger(s.from) ||
      s.from < 0 ||
      (s.to !== Infinity && !Number.isInteger(s.to)) ||
      s.to < s.from
    ) {
      throw RangeError('Check tempo, meter, style, transposition and loop bounds.');
    }
    if (!Object.keys(options).some((key) => s[key] !== settings[key])) return;
    if (timer !== null) pump();
    settings = s;
    if (timer === null) return;
    // Keep the sounding beat intact. Rebuild the next one with the new controls.
    if (queued) {
      for (const { source, at } of voices) if (at >= queued.at) source.stop();
      queued = null;
    }
    pump();
  }
  return { prepare, start, set, stop };
}
