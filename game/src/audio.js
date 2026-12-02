// Lumen Tide — every sound, synthesized live with WebAudio.
// One job: no audio files, no network; a tiny synth that turns game events
// into bleeps, booms and one soft ambient pad. Silent until the first user
// gesture creates the AudioContext (browsers demand that).
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  /** Call from any user gesture; safe to call repeatedly. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.padNodes) this.padNodes.gain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch {
      // See _tone.
    }
  }

  /** Catch blip: pitch climbs with the combo, so a streak sounds like one. */
  catch(combo) {
    const step = Math.min(combo, 24);
    this._tone(540 + step * 22, 0.12, 'sine', 0.16);
    this._tone(1080 + step * 44, 0.09, 'triangle', 0.07);
  }

  golden() {
    this._tone(880, 0.14, 'sine', 0.16);
    this._tone(1318, 0.2, 'sine', 0.12);
  }

  nova() {
    this._noise(0.5, 0.3, 2400);
    this._tone(220, 0.5, 'sine', 0.22, 55);
    this._tone(660, 0.3, 'triangle', 0.1, 990);
  }

  hurt() {
    this._tone(170, 0.35, 'sawtooth', 0.2, 55);
    this._noise(0.18, 0.18, 900);
  }

  waveStart() {
    this._tone(523, 0.12, 'triangle', 0.12);
    setTimeout(() => this._tone(659, 0.12, 'triangle', 0.12), 90);
    setTimeout(() => this._tone(784, 0.2, 'triangle', 0.14), 180);
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this._tone(f, 0.34, 'triangle', 0.14), i * 170));
  }

  /** A soft two-oscillator pad under play; started once, kept quiet. */
  startPad() {
    if (!this.ctx || this.padNodes || this.muted) return;
    try {
      const gain = this.ctx.createGain();
      gain.gain.value = 0.05;
      const a = this.ctx.createOscillator();
      a.type = 'sine';
      a.frequency.value = 110;
      const b = this.ctx.createOscillator();
      b.type = 'sine';
      b.frequency.value = 164.8;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain).connect(gain.gain);
      a.connect(gain);
      b.connect(gain);
      gain.connect(this.ctx.destination);
      a.start();
      b.start();
      lfo.start();
      this.padNodes = { gain, oscs: [a, b, lfo] };
    } catch {
      this.padNodes = null;
    }
  }
}
