/**
 * audio.js
 * Zero-asset Web Audio API synthesizer for Koshary cart sound effects.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.SoundFX = class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime, 0.01);
    }
    return this.muted;
  }

  _ready() {
    return !this.muted && this.ctx && this.master;
  }

  _tone({ type = "sine", f1 = 440, f2 = 440, dur = 0.14, gain = 0.28, delay = 0 }) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise({ dur = 0.12, freq = 1000, type = "bandpass", gain = 0.24, delay = 0 }) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const size = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  playBowlPlace() {
    this._tone({ type: "triangle", f1: 240, f2: 140, dur: 0.09, gain: 0.28 });
    this._tone({ type: "sine", f1: 520, f2: 640, dur: 0.07, gain: 0.15, delay: 0.02 });
  }

  playScoop() {
    this._noise({ dur: 0.09, freq: 900, type: "bandpass", gain: 0.22 });
    this._tone({ type: "triangle", f1: 310, f2: 470, dur: 0.1, gain: 0.24 });
  }

  playSprinkle() {
    this._noise({ dur: 0.11, freq: 2400, type: "highpass", gain: 0.2 });
    this._tone({ type: "sine", f1: 680, f2: 880, dur: 0.07, gain: 0.16, delay: 0.02 });
  }

  playPourSauce() {
    this._noise({ dur: 0.22, freq: 650, type: "lowpass", gain: 0.28 });
    this._tone({ type: "sine", f1: 290, f2: 430, dur: 0.18, gain: 0.18 });
  }

  playCashRegister() {
    // Classic bright "Cha-Ching!"
    this._tone({ type: "triangle", f1: 1175, f2: 1200, dur: 0.09, gain: 0.26 });
    this._tone({ type: "sine", f1: 1760, f2: 1780, dur: 0.24, gain: 0.28, delay: 0.08 });
    this._tone({ type: "sine", f1: 2349, f2: 2349, dur: 0.22, gain: 0.18, delay: 0.1 });
  }

  playImpatientBell() {
    // Brass counter ding-ding!
    this._tone({ type: "sine", f1: 1396, f2: 1396, dur: 0.14, gain: 0.25 });
    this._tone({ type: "sine", f1: 1396, f2: 1396, dur: 0.18, gain: 0.25, delay: 0.14 });
  }

  playWrongOrder() {
    this._tone({ type: "sawtooth", f1: 230, f2: 130, dur: 0.24, gain: 0.25 });
    this._tone({ type: "sawtooth", f1: 170, f2: 105, dur: 0.26, gain: 0.22, delay: 0.12 });
  }

  playTrash() {
    this._noise({ dur: 0.14, freq: 480, type: "lowpass", gain: 0.3 });
    this._tone({ type: "square", f1: 160, f2: 75, dur: 0.13, gain: 0.2 });
  }

  playUpgrade() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone({ type: "triangle", f1: f, f2: f * 1.03, dur: 0.15, gain: 0.24, delay: i * 0.065 });
    });
  }

  playDayComplete() {
    // Festive celebratory arpeggio
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone({ type: "triangle", f1: f, f2: f, dur: 0.2, gain: 0.26, delay: i * 0.085 });
    });
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 246.94];
    notes.forEach((f, i) => {
      this._tone({ type: "sawtooth", f1: f, f2: f * 0.94, dur: 0.24, gain: 0.2, delay: i * 0.16 });
    });
  }
};
