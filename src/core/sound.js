// All sound is synthesised here; there are no audio files. M mutes.
export function engineTone(speed) {
  const v = Math.abs(speed);
  // Pitch climbs within each of the imagined gears, then drops at the change.
  const gear = Math.min(3, Math.floor(v / 9));
  return { pitch: 48 + gear * 9 + (v - gear * 9) * 5.5, gain: 0.05 + Math.min(1, v / 30) * 0.05 };
}

export function createSound() {
  let ctx = null, master, engine, engineGain, engineFilter, tyreGain, noise;
  let muted = false, paused = true, stride = 0;

  const loop = (type, frequency, q) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return gain;
  };

  function start() {
    if (ctx) return ctx.resume();
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(engineFilter).connect(engineGain).connect(master);
    engine.start();
    tyreGain = loop('bandpass', 1400, 1.5);
    loop('lowpass', 260, 0.5).gain.value = 0.05; // distant city hum
    applyVolume();
  }

  function applyVolume() {
    if (ctx) master.gain.setTargetAtTime(muted || paused ? 0 : 0.8, ctx.currentTime, 0.05);
  }

  // A short burst with a fast fade, used for footsteps and chimes.
  function blip(source, level, length, delay = 0) {
    const at = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(gain).connect(master);
    source.start(at);
    source.stop(at + length);
  }

  function step() {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    source.connect(filter);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    filter.connect(gain).connect(master);
    source.start(0, Math.random());
    source.stop(ctx.currentTime + 0.1);
  }

  function note(frequency, delay) {
    const tone = ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    blip(tone, 0.18, 0.28, delay);
  }

  addEventListener('pointerdown', start);
  addEventListener('keydown', (e) => {
    start();
    if (e.code === 'KeyM' && !e.repeat) { muted = !muted; applyVolume(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (ctx) (document.hidden ? ctx.suspend() : ctx.resume());
  });

  return {
    setPaused(value) {
      if (value === paused) return;
      paused = value;
      applyVolume();
    },
    update(dt, { driving, speed, braking, steer, walkSpeed, grounded }) {
      if (!ctx) return;
      const now = ctx.currentTime;
      const tone = engineTone(speed);
      engine.frequency.setTargetAtTime(tone.pitch, now, 0.06);
      engineFilter.frequency.setTargetAtTime(220 + tone.pitch * 5, now, 0.06);
      engineGain.gain.setTargetAtTime(driving ? tone.gain : 0, now, 0.08);
      const skid = driving && Math.abs(speed) > 9 && (braking || Math.abs(steer) > 0);
      tyreGain.gain.setTargetAtTime(skid ? (braking ? 0.12 : 0.04) : 0, now, 0.08);
      if (!driving && grounded && walkSpeed > 0.5) {
        stride += dt * walkSpeed;
        if (stride > 1.7) { stride = 0; step(); }
      }
    },
    shot(kind) {
      if (!ctx) return;
      const tone = ctx.createOscillator();
      tone.type = 'square';
      const from = { pistol: 620, rifle: 420, drone: 900 }[kind];
      tone.frequency.setValueAtTime(from, ctx.currentTime);
      tone.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.12);
      blip(tone, kind === 'drone' ? 0.06 : 0.14, 0.14);
    },
    chime(event) {
      if (!ctx || !event) return;
      const notes = { picked: [660, 880], delivered: [660, 880, 1320], failed: [330, 220] }[event];
      notes.forEach((f, i) => note(f, i * 0.11));
    },
  };
}
