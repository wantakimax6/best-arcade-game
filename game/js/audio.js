// LANTERNFALL — audio.js
// All sound is synthesised with the Web Audio API: no audio files, no
// network, nothing to load. Every effect is a short oscillator/noise burst
// shaped by a gain envelope. The engine starts lazily on the first user
// gesture (browsers block audio before one) and never throws if audio is
// unavailable, so the game plays silently instead of crashing.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    try {
      const now = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      gain.gain.setValueAtTime(volume || 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Audio is decoration; a failed blip must never break the game.
    }
  }

  noise(duration, volume, lowpass) {
    if (!this.context || this.muted) return;
    try {
      const now = this.context.currentTime;
      const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = this.context.createBufferSource();
      src.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(volume || 0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
    } catch {
      // See tone(): never let audio break the game.
    }
  }

  shoot() { this.tone(880, 0.09, 'square', 0.10, 220); }
  hit() { this.noise(0.12, 0.2, 900); this.tone(180, 0.1, 'sawtooth', 0.12, 60); }
  explodeBig() { this.noise(0.45, 0.35, 500); this.tone(90, 0.4, 'sine', 0.25, 35); }
  emberCatch(combo) {
    const base = 520 + Math.min(combo, 12) * 40;
    this.tone(base, 0.12, 'sine', 0.16);
    this.tone(base * 1.5, 0.16, 'sine', 0.12);
  }
  powerUp() {
    this.tone(523, 0.12, 'triangle', 0.18);
    setTimeout(() => this.tone(659, 0.12, 'triangle', 0.18), 90);
    setTimeout(() => this.tone(784, 0.2, 'triangle', 0.18), 180);
  }
  lanternHit() {
    this.noise(0.5, 0.4, 350);
    this.tone(140, 0.5, 'sawtooth', 0.22, 40);
  }
  waveStart() {
    this.tone(392, 0.14, 'triangle', 0.16);
    setTimeout(() => this.tone(523, 0.14, 'triangle', 0.16), 130);
    setTimeout(() => this.tone(659, 0.22, 'triangle', 0.16), 260);
  }
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.15), i * 100));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.16), i * 220));
  }

  // A slow, quiet bass pulse under the action: two notes alternating.
  updateMusic(dt, playing) {
    if (!this.context || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.55;
    if (!playing) return;
    const notes = [55, 55, 65.4, 49];
    const freq = notes[this.musicStep % notes.length];
    this.musicStep++;
    this.tone(freq, 0.5, 'sine', 0.05);
  }
}
