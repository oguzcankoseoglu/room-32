// Keep the same pitch class calculation for the audio and the written part.
export function chorusShift(step, chorus) {
  return ((chorus - 1) * step) % 12;
}

// The audio clock runs the band. Only its beat notifications drive the UI.
export function createBand(onPosition, onFinish = () => {}, loadSamples) {
  let audio,
    noise,
    sample,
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
    countIn: 1,
    choruses: 0,
    stepBpm: 0,
    stepKey: 0,
    pianoLevel: 100,
    bassLevel: 100,
    drumsLevel: 100,
    from: 0,
    to: Infinity,
  };
  const voices = new Set();
  const buses = new Map();
  const channels = ['piano', 'bass', 'drums'];
  const level = (id) => (settings[id] ? settings[id + 'Level'] / 100 : 0);
  const tempoAt = (chorus) =>
    Math.min(Math.max(280, settings.bpm), settings.bpm + (chorus - 1) * settings.stepBpm);
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const pc = (n) => ((n % 12) + 12) % 12;
  const bassRoot = (chord, shift) => (chord.bass ?? chord.root) + shift;
  const swingFraction = (q) =>
    sample ? Math.min(0.67, Math.max(0.54, 0.77 - (0.00082 * 60) / q)) : 0.66;
  const bassNote = (pitch, previous) => {
    const low = 28 + pc(pitch - 28);
    return low <= 35 && Math.abs(low + 12 - previous) < Math.abs(low - previous) ? low + 12 : low;
  };

  // Choose close-position inversions that keep common tones and small voice
  // movements. Keep the thirds, sevenths and altered tones before doubling bass.
  function voicing(chord, previous, shift) {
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
        intervals.sort((a, b) => rank(a) - rank(b)).map((i) => pc(chord.root + shift + i)),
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

  function register(source, at, length, nodes = [], offset = 0) {
    const voice = { source, at };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      for (const node of nodes) node.disconnect();
    };
    if (offset) source.start(at, offset);
    else source.start(at);
    source.stop(at + length);
  }

  function sampledNote(at, instrument, note, volume, length, speed = 1) {
    const sound = sample(instrument, note);
    const source = audio.createBufferSource();
    source.buffer = sound.buffer;
    const rate = sound.rate * speed;
    source.playbackRate.value = rate;
    const duration = Math.min(length, sound.duration / rate);
    const release = Math.min(duration * 0.35, instrument === 'piano' ? 0.14 : 0.08);
    const env = audio.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + 0.002);
    env.gain.setValueAtTime(volume, at + duration - release);
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    const channel =
      instrument === 'count' ? master : (buses.get(instrument) ?? buses.get('drums'));
    source.connect(env);
    env.connect(channel);
    register(source, at, duration, [env], sound.offset);
  }

  function envelope(at, length, peak, attack, sustain, channel) {
    const env = audio.createGain();
    const param = env.gain;
    param.setValueAtTime(0, at);
    param.linearRampToValueAtTime(peak, at + attack);
    param.exponentialRampToValueAtTime(peak * sustain, at + length * 0.75);
    param.exponentialRampToValueAtTime(0.00001, at + length);
    env.connect(buses.get(channel) ?? master);
    return env;
  }

  function tone(at, pitch, peak, length, bend = 1, channel = 'drums') {
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(pitch * bend, at);
    if (bend !== 1)
      osc.frequency.exponentialRampToValueAtTime(pitch, at + Math.min(0.055, length * 0.6));
    const env = envelope(at, length, peak, 0.002, 0.12, channel);
    osc.connect(env);
    register(osc, at, length, [env]);
  }

  function keys(at, notes, length, velocity) {
    if (sample) {
      notes.forEach((note, i) =>
        sampledNote(at + i * 0.004, 'piano', note, 0.154 * velocity, length + 0.09),
      );
      return;
    }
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
      const env = envelope(start, length, 0.072 * velocity, 0.007, 0.32, 'piano');
      carrier.connect(env);
      register(tine, start, length, [depth]);
      register(carrier, start, length, [env]);
    });
  }

  function brush(at, pitch, level, length, attack = 0.003, channel = 'drums') {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    const env = envelope(at, length, level, attack, 0.1, channel);
    source.connect(filter);
    filter.connect(env);
    register(source, at, length, [filter, env]);
  }

  function upright(at, note, length, velocity) {
    if (sample) {
      sampledNote(at, 'bass', note, 0.38 * velocity, length + 0.06);
      return;
    }
    const pitch = hz(note);
    const osc = audio.createOscillator();
    osc.frequency.setValueAtTime(pitch * 1.022, at);
    osc.frequency.exponentialRampToValueAtTime(pitch, at + 0.042);
    const env = envelope(at, length, 0.22 * velocity, 0.006, 0.42, 'bass');
    osc.connect(env);
    register(osc, at, length, [env]);
    tone(at, pitch * 2, 0.104 * velocity, length * 0.81, 1.015, 'bass');
    tone(at, pitch * 3, 0.055 * velocity, length * 0.52, 1, 'bass');
    brush(at, 970, 0.075 * velocity, 0.05, 0.003, 'bass');
  }

  function percussion(at, b, bar, q) {
    const { style, meter } = settings;
    const back = b % 2 === 1;
    const kick = (t, level) =>
      sample
        ? sampledNote(t, 'kick', 0, level * 1.35, 0.27, 1.05)
        : tone(t, 55, level, 0.125, 2.1);
    if (style === 'swing') {
      const ride = (t, level) => {
        if (sample) {
          sampledNote(
            t,
            'ride',
            0,
            0.159 * level,
            Math.min(1.7, 3 * q),
            0.96 + (back ? 0.015 : 0),
          );
          return;
        }
        brush(t, 6900, 0.077 * level, 0.34);
        tone(t, 3424, 0.014 * level, 0.34);
        tone(t, 5065, 0.009 * level, 0.25);
      };
      ride(at, back ? 1 : 0.79);
      if (back) {
        brush(at, 5800, 0.12, 0.086);
        const swing = swingFraction(q);
        ride(at + q * swing, 0.53);
        if (sample && (bar + b) % 4 === 2) sampledNote(at + q * swing, 'snare', 0, 0.046, 0.28);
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
          if (sample) sampledNote(stick, 'stick', 0, 0.235, 0.21, 0.9);
          else {
            tone(stick, 458, 0.062, 0.054);
            brush(stick, 2100, 0.09, 0.04);
          }
        }
      }
    } else {
      brush(at, 3100, 0.065, Math.min(0.85, q * 0.94), 0.055);
      if (sample && b === 0) sampledNote(at, 'ride', 0, 0.067, 1.72, 0.87);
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
    const { meter, style, drums, bass, piano, stepKey } = settings;
    const shift = settings.shift + chorusShift(stepKey, frame.chorus);
    if (bar === -1) {
      // The count-in is audible even if a drummer has muted the kit.
      if (sample) {
        sampledNote(at, 'count', 0, b === 0 ? 0.52 : 0.37, 0.225, b === 0 ? 1.06 : 0.93);
        return;
      }
      tone(at, b === 0 ? 1175 : 784, 0.17, 0.09, 1, 'count');
      tone(at, b === 0 ? 1890 : 1262, 0.06, 0.034, 1, 'count');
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
        const stab = style === 'swing' ? swingFraction(q) : 0.5;
        const extra =
          style !== 'ballad' && !onset && (bar + frame.chorus) % 2 === b % 2 && span >= 1;
        if (onset || extra) {
          frame.keys = voicing(chord, frame.keys, shift);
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
      let note = bassNote(bassRoot(chord, shift), frame.bass);
      if (!onset) {
        if (walk && span <= 1 && following) {
          // Walk into the new tonic when the loop is moving through keys.
          const change =
            bar === to && i === row.length - 1 && frame.chorus !== settings.choruses ? stepKey : 0;
          const target = bassNote(bassRoot(following, shift + change), frame.bass);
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
    const first = Math.max(from, Math.min(to, startBar));
    let { bar, beat, chorus, keys, bass, remaining } = last || {
      bar: settings.countIn ? -1 : first,
      remaining: settings.countIn,
      beat: 0,
      chorus: 1,
      keys: [],
      bass: 36,
    };
    beat++;
    if (beat > settings.meter) {
      beat = 1;
      if (bar === -1) {
        if (--remaining <= 0) bar = first;
      } else if (bar === to) {
        bar = from;
        chorus++;
      } else bar++;
    }
    if (bar !== -1 && (bar < from || bar > to)) {
      bar = from;
      beat = 1;
    }
    return { at, bar, beat, chorus, keys, bass, remaining };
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
    const q = 60 / tempoAt(last?.chorus ?? 1);
    const due = last ? last.at + q : now + 0.03;
    if (due - now > 0.085) return;
    // The final beat gets its full duration, even inside the lookahead window.
    if (
      last &&
      last.bar === limits()[1] &&
      last.beat >= settings.meter &&
      settings.choruses &&
      last.chorus >= settings.choruses
    ) {
      if (now >= due) {
        stop();
        onFinish();
      }
      return;
    }
    queued = nextFrame(Math.max(due, now + 0.012));
    arrange(queued, 60 / tempoAt(queued.chorus));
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
    buses.clear();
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
    // Choose the bank once per take. Late downloads must never change the
    // timbre, restart the band or cause an extra beat halfway through a tune.
    if (loadSamples) {
      let prepared;
      try {
        prepared = await loadSamples(audio);
      } catch {
        prepared = null;
      }
      if (token !== generation) return;
      sample = prepared;
    }
    chart = bars;
    startBar = Number.isInteger(first) ? first : 0;
    master = audio.createGain();
    master.gain.value = 0.78;
    master.connect(audio.destination);
    for (const id of channels) {
      const bus = audio.createGain();
      bus.gain.value = level(id);
      if (audio.createStereoPanner && id !== 'bass') {
        const pan = audio.createStereoPanner();
        pan.pan.value = id === 'piano' ? -0.18 : 0.12;
        bus.connect(pan);
        pan.connect(master);
      } else bus.connect(master);
      buses.set(id, bus);
    }
    timer = setInterval(pump, 15);
    pump();
  }

  function set(options) {
    const s = { ...settings, ...options };
    if (
      !Number.isFinite(s.bpm) ||
      s.bpm < 20 ||
      s.bpm > 400 ||
      ![0, 1, 2].includes(s.countIn) ||
      ![0, 1, -1, 2, -2, 5, 7].includes(s.stepKey) ||
      !Number.isInteger(s.choruses) ||
      s.choruses < 0 ||
      s.choruses > 32 ||
      !Number.isInteger(s.stepBpm) ||
      s.stepBpm < 0 ||
      s.stepBpm > 20 ||
      channels.some((id) => {
        const n = s[id + 'Level'];
        return typeof s[id] !== 'boolean' || !Number.isInteger(n) || n < 0 || n > 100;
      }) ||
      ![3, 4].includes(s.meter) ||
      !['swing', 'ballad', 'bossa'].includes(s.style) ||
      !Number.isInteger(s.shift) ||
      !Number.isInteger(s.from) ||
      s.from < 0 ||
      (s.to !== Infinity && !Number.isInteger(s.to)) ||
      s.to < s.from
    ) {
      throw RangeError('Check playback, mix and loop settings.');
    }
    const changes = Object.keys(options).filter((key) => s[key] !== settings[key]);
    if (!changes.length) return;
    if (timer !== null) pump();
    settings = s;
    if (timer === null) return;
    for (const [id, bus] of buses) bus.gain.setTargetAtTime(level(id), audio.currentTime, 0.01);
    if (changes.every((key) => key.endsWith('Level') || key === 'countIn')) return;
    // Keep the sounding beat intact. Rebuild the next one with the new controls.
    if (queued) {
      for (const { source, at } of voices) if (at >= queued.at) source.stop();
      queued = null;
    }
    pump();
  }
  return { prepare, start, set, stop, tempoAt, sampled: () => !!sample };
}
