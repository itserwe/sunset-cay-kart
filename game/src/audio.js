// Procedural WebAudio: engine hum that tracks speed, countdown beeps,
// pickup chimes, boost whoosh, spin wobble and a finish fanfare. No files.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Two detuned saws through a lowpass make a puttering kart engine.
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    this.oscA = this.ctx.createOscillator(); this.oscA.type = 'sawtooth';
    this.oscB = this.ctx.createOscillator(); this.oscB.type = 'square';
    this.oscA.connect(filter); this.oscB.connect(filter);
    filter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.oscA.start(); this.oscB.start();
    this.engine = true;
  }

  setEngine(speedRatio, racing) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    const hz = 55 + speedRatio * 165;
    this.oscA.frequency.setTargetAtTime(hz, t, 0.05);
    this.oscB.frequency.setTargetAtTime(hz * 0.5 + 2, t, 0.05);
    this.engineGain.gain.setTargetAtTime(this.muted || !racing ? 0 : 0.05 + speedRatio * 0.05, t, 0.1);
  }

  tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.18, freq = 1200) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start();
  }

  beep(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.16); }
  pickup() { this.tone(784, 0.12, 'sine', 0.2); this.tone(1175, 0.2, 'sine', 0.2, null, 0.09); }
  boost() { this.noise(0.7, 0.22, 700); this.tone(220, 0.6, 'sawtooth', 0.1, 660); }
  drift() { this.noise(0.25, 0.07, 2400); }
  bump() { this.tone(120, 0.2, 'triangle', 0.3, 60); this.noise(0.15, 0.14, 400); }
  spin() { this.tone(700, 0.7, 'sine', 0.2, 160); }
  shieldPop() { this.tone(520, 0.25, 'sine', 0.22, 1040); }
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.24, null, i * 0.16));
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
