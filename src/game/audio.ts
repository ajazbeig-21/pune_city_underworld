/**
 * All music and sound effects are synthesised in the browser with the Web Audio
 * API. No audio files, no external services, no copyrighted material.
 */

type SfxName =
  | 'click'
  | 'jump'
  | 'punch'
  | 'hit'
  | 'cash'
  | 'pickup'
  | 'mission'
  | 'fail'
  | 'hurt'
  | 'wasted'
  | 'victory'
  | 'crash'
  | 'victorySting';

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private leadBus: GainNode | null = null;

  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private nextNoteTime = 0;
  private step = 0;
  private muted = false;
  private musicStarted = false;

  get isReady() {
    return this.ctx !== null;
  }

  /** Must be called from a user gesture. */
  init() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.62;
    master.connect(ctx.destination);
    this.master = master;

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.3;
    musicBus.connect(master);
    this.musicBus = musicBus;

    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.7;
    sfxBus.connect(master);
    this.sfxBus = sfxBus;

    // Noise buffer used for drums, punches and crashes.
    const len = Math.floor(ctx.sampleRate * 1.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // A simple feedback delay for the music's pluck lead.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.3125;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(musicBus);
    const leadBus = ctx.createGain();
    leadBus.gain.value = 1;
    leadBus.connect(musicBus);
    leadBus.connect(delay);
    this.leadBus = leadBus;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.62, this.ctx.currentTime, 0.04);
  }

  /* ---------------------------- music ---------------------------- */

  startMusic() {
    this.init();
    if (!this.ctx || !this.musicBus) return;
    if (this.musicStarted) return;
    this.musicStarted = true;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    window.setInterval(() => this.scheduler(), 70);
  }

  private scheduler() {
    const ctx = this.ctx;
    if (!ctx) return;
    const stepDur = 60 / 96 / 4; // 96 BPM, 16th notes
    while (this.nextNoteTime < ctx.currentTime + 0.22) {
      this.scheduleStep(this.step, this.nextNoteTime, stepDur);
      this.step = (this.step + 1) % 64;
      this.nextNoteTime += stepDur;
    }
  }

  private scheduleStep(step: number, t: number, stepDur: number) {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4; // 4-bar phrase

    // Kick / dhol thump.
    const kickSteps = [0, 6, 8, 14];
    if (kickSteps.includes(s)) {
      const accent = s === 0 || s === 8 ? 1 : 0.62;
      this.kick(t, accent, bus);
      if (bar === 3 && s === 14) this.kick(t + stepDur * 0.5, 0.5, bus);
    }

    // Clap / snare.
    if (s === 4 || s === 12) {
      this.noiseHit(t, 0.16, 1400, 0.18, bus, 0.16);
    }

    // Closed hats on every other 16th, with a little swing.
    if (s % 2 === 0) {
      this.noiseHit(t + (s % 4 === 2 ? stepDur * 0.18 : 0), 0.035, 7200, 0.055, bus, 0.04);
    }

    // Bass riff in D Phrygian-ish minor.
    const bassA = [38, 38, 50, 38, 38, 41, 50, 45, 38, 38, 50, 38, 43, 41, 38, 36];
    const bassB = [38, 38, 50, 38, 38, 41, 50, 45, 38, 38, 53, 50, 48, 46, 45, 43];
    const bassC = [38, 38, 50, 38, 38, 41, 50, 45, 38, 38, 50, 38, 46, 45, 43, 38];
    const bass = bar === 1 ? bassB : bar === 3 ? bassC : bassA;
    if (s !== 3 && s !== 7 && s !== 11) {
      const note = bass[s];
      this.bassNote(t, midi(note), stepDur * 1.65, bus);
    }

    // Warm pad chords, one per bar.
    if (s === 0) {
      const chords = [
        [50, 53, 57],
        [46, 50, 53],
        [43, 46, 50],
        [45, 49, 52],
      ];
      this.padChord(chords[bar], t, stepDur * 16, bus);
    }

    // Pluck lead motif (sparse, sits behind the bass).
    const lead: (number | null)[] = [
      62, null, 65, null, 69, null, 68, 65,
      64, null, 62, null, 60, null, 62, null,
      62, null, 65, 69, 72, 70, 69, 65,
      67, null, 65, 62, 64, 65, 62, null,
    ];
    const leadStep = lead[step % 32];
    if (leadStep !== null && bar >= 1) {
      this.pluck(t, midi(leadStep + 12), 0.2, 0.055);
    }
  }

  private kick(t: number, accent: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(138, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.72 * accent, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  private noiseHit(t: number, dur: number, freq: number, gain: number, out: AudioNode, typeGain = 1) {
    const ctx = this.ctx!;
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * (typeGain > 0.05 ? 1 : 1), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t, Math.random() * 0.8);
    src.stop(t + dur + 0.02);
  }

  private bassNote(t: number, freq: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 0.5;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  private padChord(notes: number[], t: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + dur * 0.25);
    g.gain.setValueAtTime(0.055, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.0);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;
    filter.Q.value = 0.8;
    for (const n of notes) {
      for (const detune of [-6, 6]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = midi(n);
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(t);
        osc.stop(t + dur + 0.1);
      }
    }
    filter.connect(g);
    g.connect(out);
  }

  private pluck(t: number, freq: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const out = this.leadBus;
    if (!out) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2.003;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(out);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  /* ----------------------------- sfx ----------------------------- */

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    when = 0,
    slideTo?: number,
    bus: AudioNode | null = this.sfxBus,
  ) {
    const ctx = this.ctx;
    if (!ctx || !bus) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private sfxNoise(dur: number, gain: number, freq: number, type: BiquadFilterType, when = 0) {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || !this.noiseBuffer) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  }

  play(name: SfxName) {
    this.init();
    if (!this.ctx) return;
    switch (name) {
      case 'click':
        this.tone(540, 0.07, 'triangle', 0.16);
        break;
      case 'jump':
        this.tone(260, 0.14, 'triangle', 0.09, 0, 470);
        break;
      case 'punch':
        this.sfxNoise(0.09, 0.3, 700, 'bandpass');
        this.tone(150, 0.12, 'sine', 0.3, 0, 55);
        break;
      case 'hit':
        this.sfxNoise(0.12, 0.38, 900, 'lowpass');
        this.tone(130, 0.16, 'sine', 0.42, 0, 48);
        break;
      case 'cash':
        this.tone(1046, 0.12, 'triangle', 0.16, 0);
        this.tone(1568, 0.2, 'triangle', 0.14, 0.07);
        break;
      case 'pickup':
        this.tone(660, 0.1, 'triangle', 0.15, 0);
        this.tone(880, 0.1, 'triangle', 0.15, 0.07);
        this.tone(1100, 0.16, 'triangle', 0.13, 0.14);
        break;
      case 'mission':
        [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.16, i * 0.09));
        break;
      case 'fail':
        [330, 277, 220].forEach((f, i) => this.tone(f, 0.24, 'sawtooth', 0.1, i * 0.12));
        break;
      case 'hurt':
        this.sfxNoise(0.12, 0.25, 500, 'lowpass');
        this.tone(120, 0.14, 'sine', 0.3, 0, 70);
        break;
      case 'crash':
        this.sfxNoise(0.22, 0.4, 380, 'lowpass');
        this.tone(80, 0.22, 'sine', 0.35, 0, 36);
        break;
      case 'wasted':
        [220, 185, 147, 110].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.12, i * 0.18));
        this.sfxNoise(0.8, 0.25, 300, 'lowpass');
        break;
      case 'victory':
        [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) =>
          this.tone(f, 0.34, 'triangle', 0.15, i * 0.1),
        );
        break;
      case 'victorySting':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.6, 'sawtooth', 0.08, i * 0.05));
        break;
    }
  }

  /* ---------------------------- engine ---------------------------- */

  private ensureEngine() {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    if (this.engineGain) return;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'square';
    oscA.frequency.value = 52;
    oscB.frequency.value = 78;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 2.5;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    oscA.start();
    oscB.start();
    this.engineOscA = oscA;
    this.engineOscB = oscB;
    this.engineFilter = filter;
    this.engineGain = gain;
  }

  /** ratio 0..1 of top speed, throttle 0..1. Rate-limited by the caller. */
  setEngine(ratio: number, throttle: number) {
    if (!this.ctx) return;
    this.ensureEngine();
    if (!this.engineGain || !this.engineOscA || !this.engineOscB || !this.engineFilter) return;
    const t = this.ctx.currentTime;
    const r = Math.max(0, Math.min(1, ratio));
    this.engineOscA.frequency.setTargetAtTime(46 + r * 88 + throttle * 8, t, 0.08);
    this.engineOscB.frequency.setTargetAtTime(69 + r * 132 + throttle * 10, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(300 + r * 900 + throttle * 350, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.045 + r * 0.05 + throttle * 0.035, t, 0.08);
  }

  stopEngine() {
    if (!this.ctx || !this.engineGain) return;
    this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }
}

export const audio = new GameAudio();
