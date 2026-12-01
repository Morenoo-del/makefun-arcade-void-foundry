// VOID FOUNDRY — synthesized sound.
// One clear job: every beep, boom and chime is built here with the
// WebAudio API. No audio files, no network, nothing to load.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // The context must be created (or resumed) from a user gesture, so the
  // game calls this on the first key or click.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freqFrom, freqTo, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(880, 220, 0.09, 'square', 0.12);
  }

  enemyDown() {
    this.noise(0.22, 0.3, 2400);
    this.tone(320, 60, 0.2, 'sawtooth', 0.18);
  }

  playerHit() {
    this.noise(0.4, 0.4, 900);
    this.tone(180, 40, 0.35, 'sawtooth', 0.25);
  }

  pickup() {
    this.tone(660, 660, 0.07, 'sine', 0.2);
    setTimeout(() => this.tone(990, 990, 0.1, 'sine', 0.2), 70);
  }

  waveClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, f, 0.14, 'triangle', 0.22), i * 90));
  }

  gameOver() {
    const notes = [392, 311, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, f * 0.94, 0.22, 'triangle', 0.22), i * 160));
  }
}
