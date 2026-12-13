// All sound is synthesised with WebAudio: no audio files, no network. The context is created
// lazily on the first user gesture (browsers forbid sound before one), and every effect is a
// short envelope over an oscillator or filtered noise.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 1, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, filterFreq, vol = 1, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    cast() { noise(0.25, 900, 0.5); tone(320, 0.18, 'sine', 0.25, 90); },
    splash() { noise(0.35, 1400, 0.9); },
    nibble() { tone(660, 0.09, 'sine', 0.5); },
    bite() { tone(880, 0.12, 'square', 0.35); tone(1174, 0.16, 'square', 0.35, null, 0.12); },
    hook() { tone(520, 0.1, 'triangle', 0.6, 780); },
    reelTick() { tone(1400 + Math.random() * 300, 0.03, 'square', 0.12); },
    jump() { noise(0.3, 1800, 0.7); tone(500, 0.25, 'sine', 0.3, 900); },
    snap() { noise(0.4, 500, 1.0); tone(180, 0.3, 'sawtooth', 0.4, 60); },
    escape() { tone(400, 0.4, 'sine', 0.4, 140); },
    catch() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.5, null, i * 0.09));
    },
    buy() { tone(1320, 0.08, 'square', 0.3); tone(1760, 0.14, 'square', 0.3, null, 0.08); },
    dayEnd() { [392, 523, 659].forEach((f, i) => tone(f, 0.3, 'triangle', 0.4, null, i * 0.14)); },
  };
}
