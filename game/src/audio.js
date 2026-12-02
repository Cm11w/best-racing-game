// audio.js — procedural WebAudio: engine, skid, boost, start beeps, jingle.
// No audio files ship with the game; everything is synthesised after the
// first user interaction, and M mutes it.
window.MR = window.MR || {};

MR.audio = {
  ctx: null,
  muted: false,
  engineOsc: null,
  engineOsc2: null,
  engineGain: null,
  skidGain: null,
  started: false,

  unlock: function unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.started = true;
      const ctx = this.ctx;

      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 70;
      this.engineOsc2 = ctx.createOscillator();
      this.engineOsc2.type = 'square';
      this.engineOsc2.frequency.value = 35;
      const g2 = ctx.createGain();
      g2.gain.value = 0.5;
      this.engineOsc.connect(filter);
      this.engineOsc2.connect(g2);
      g2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
      this.engineOsc2.start();

      // Skid: looped noise through a bandpass, gain follows drifting.
      const len = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1400;
      band.Q.value = 1.2;
      this.skidGain = ctx.createGain();
      this.skidGain.gain.value = 0;
      noise.connect(band);
      band.connect(this.skidGain);
      this.skidGain.connect(ctx.destination);
      noise.start();
      this.noiseBuffer = buffer;
    } catch (e) {
      this.ctx = null;
    }
  },

  update: function update(G) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const speedPercent = G.player.speed / (MR.MAX_SPEED * G.car.topSpeed);
    const racing = G.state === 'race' || G.state === 'countdown';
    const freq = 62 + speedPercent * 240 + (G.boostTime > 0 ? 40 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(freq / 2, t, 0.05);
    this.engineGain.gain.setTargetAtTime(racing ? 0.05 + speedPercent * 0.05 : 0, t, 0.08);
    this.skidGain.gain.setTargetAtTime(G.drifting && racing ? 0.11 : 0, t, 0.05);
  },

  beep: function beep(freq, dur, gain) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.16, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  },

  scrape: function scrape() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + 0.18);
  },

  boostWhoosh: function boostWhoosh() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(500, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + 0.55);
  },

  jingle: function jingle() {
    if (!this.ctx || this.muted) return;
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) {
      const self = this;
      setTimeout(function () { self.beep(notes[i], 0.34, 0.15); }, i * 130);
    }
  },

  toggleMute: function toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.ctx) {
      this.engineGain.gain.value = 0;
      this.skidGain.gain.value = 0;
    }
    return this.muted;
  },
};
