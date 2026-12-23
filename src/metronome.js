// The audio clock sets the tempo. The timer only queues a click ahead of time
// and updates the display once the audio clock has reached that beat.
export function createMetronome(onBeat) {
  let audio,
    timer = null,
    generation = 0;
  let bpm = 100,
    meter = 4,
    backbeat = false;
  let beat = 1,
    lastAt = null,
    nextAt,
    pending = null;
  const voices = new Set();

  function tone(at, hz, level, length) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.frequency.setValueAtTime(hz, at);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + 0.001);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(envelope);
    envelope.connect(audio.destination);
    voices.add(oscillator);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(at);
    oscillator.stop(at + length);
    return oscillator;
  }

  function click(at, number) {
    if (backbeat && meter === 4 && number % 2 === 1) return [];
    // A short, inharmonic overtone gives the block its attack.
    const pitch = number === 1 ? 1175 : 784;
    return [tone(at, pitch, 0.31, 0.075), tone(at, pitch * 1.61, 0.14, 0.025)];
  }

  function pump() {
    if (timer === null || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (pending && now >= nextAt) {
      pending = null;
      lastAt = nextAt;
      nextAt += 60 / bpm;
      const played = beat;
      beat = (beat % meter) + 1;
      onBeat(played);
    }
    if (timer !== null && !pending && nextAt - now < 0.08) {
      // After a stalled tab, resume on a single beat instead of playing catch-up.
      nextAt = Math.max(nextAt, now + 0.01);
      pending = click(nextAt, beat);
    }
  }

  async function start() {
    if (timer !== null) return;
    const id = ++generation;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) throw new Error('This browser does not support Web Audio.');
    if (!audio || audio.state === 'closed') audio = new Audio();
    if (audio.state !== 'running') await audio.resume();
    if (id !== generation) return; // Stopped while the browser unlocked audio.
    if (audio.state !== 'running') throw new Error('Could not start audio.');
    beat = 1;
    lastAt = null;
    nextAt = audio.currentTime + 0.02;
    timer = setInterval(pump, 15);
    pump();
  }

  function stop() {
    ++generation;
    clearInterval(timer);
    timer = pending = null;
    for (const voice of voices) voice.stop();
    voices.clear();
    onBeat(0);
  }

  function set(newBpm, newMeter, newBackbeat) {
    if (!Number.isFinite(newBpm) || newBpm <= 0 || ![3, 4].includes(newMeter)) {
      throw new RangeError('Choose a positive tempo and a meter of 3 or 4.');
    }
    if (bpm === newBpm && meter === newMeter && backbeat === newBackbeat) return;
    if (timer !== null) pump();
    if (meter !== newMeter) beat = 1;
    bpm = newBpm;
    meter = newMeter;
    backbeat = newBackbeat;
    if (timer === null) return;
    // Re-time only the upcoming beat, leaving any sounding click to decay.
    if (pending) for (const voice of pending) voice.stop();
    pending = null;
    if (lastAt !== null) nextAt = lastAt + 60 / bpm;
    pump();
  }

  return { start, stop, set };
}
