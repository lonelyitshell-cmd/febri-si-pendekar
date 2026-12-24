// Procedural Web Audio synthesizer for Desa Wanayasa atmosphere, SFX, and adaptive combat tension music.
// Zero external audio files — everything is synthesized in code.

export class WanayasaAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private combatGain: GainNode | null = null;
  private muted = false;
  private started = false;
  private combatActive = false;
  private cricketTimer = 0;
  private fluteTimer = 0;
  private tensionTimer = 0;
  private tensionBeat = 0;

  // Sundanese pelog-inspired gentle night frequencies (D, Eb, F#, A, Bb)
  private readonly nightNotes = [293.66, 311.13, 369.99, 440.0, 466.16, 587.33];
  // Tense low battle ostinato (D, Eb, A, D, F, Eb)
  private readonly battleBass = [73.42, 73.42, 77.78, 73.42, 110.0, 77.78, 87.31, 73.42];
  private readonly battleAccent = [293.66, 311.13, 0, 293.66, 440.0, 0, 311.13, 277.18];

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.58;
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.30;
      this.ambienceGain.connect(this.masterGain);

      this.combatGain = this.ctx.createGain();
      this.combatGain.gain.value = 0.0001;
      this.combatGain.connect(this.masterGain);

      this.startNightWind();
      this.startAmbientLoops();
      this.startCombatTensionLoop();
      this.started = true;
    } catch {
      // Ignore audio failures on restricted browsers
    }
  }

  public setCombatMode(active: boolean): void {
    if (this.combatActive === active) return;
    this.combatActive = active;
    if (!this.ctx || !this.combatGain || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    this.combatGain.gain.setTargetAtTime(active ? 0.42 : 0.0001, t, active ? 0.25 : 0.65);
    this.ambienceGain.gain.setTargetAtTime(active ? 0.14 : 0.30, t, 0.35);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.58, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  public dispose(): void {
    window.clearInterval(this.cricketTimer);
    window.clearInterval(this.fluteTimer);
    window.clearInterval(this.tensionTimer);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }

  private startNightWind(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.4;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.16;

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    whiteNoise.start();
  }

  private startAmbientLoops(): void {
    // Distant night crickets
    this.cricketTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.ambienceGain || this.ctx.state !== 'running') return;
      if (Math.random() > 0.65) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150 + Math.random() * 350, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.018, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      g.gain.linearRampToValueAtTime(0.015, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }, 1700);

    // Sparse eerie bamboo suling note
    this.fluteTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || !this.ambienceGain || this.ctx.state !== 'running') return;
      if (this.combatActive || Math.random() > 0.55) return;
      const t = this.ctx.currentTime;
      const freq = this.nightNotes[Math.floor(Math.random() * this.nightNotes.length)];
      const osc = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 1.008, t + 1.2);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 0.5, t);

      filter.type = 'lowpass';
      filter.frequency.value = 950;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(g);
      g.connect(this.ambienceGain);
      osc.start(t);
      sub.start(t);
      osc.stop(t + 2.7);
      sub.stop(t + 2.7);
    }, 4500);
  }

  private startCombatTensionLoop(): void {
    // Rhythmic tense percussion (inspired by slow Sundanese kendang) & bowed drone
    this.tensionTimer = window.setInterval(() => {
      if (this.muted || !this.combatActive || !this.ctx || !this.combatGain || this.ctx.state !== 'running') {
        return;
      }
      const t = this.ctx.currentTime;
      const idx = this.tensionBeat % 8;
      this.tensionBeat++;

      // Low kendang drum thump on beats 0, 3, 4, 6
      if (idx === 0 || idx === 3 || idx === 4 || idx === 6) {
        const drum = this.ctx.createOscillator();
        const dg = this.ctx.createGain();
        drum.type = 'sine';
        const isHeavy = idx === 0 || idx === 4;
        drum.frequency.setValueAtTime(isHeavy ? 112 : 148, t);
        drum.frequency.exponentialRampToValueAtTime(isHeavy ? 44 : 68, t + 0.16);
        dg.gain.setValueAtTime(isHeavy ? 0.36 : 0.2, t);
        dg.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        drum.connect(dg);
        dg.connect(this.combatGain);
        drum.start(t);
        drum.stop(t + 0.21);
      }

      // Tense bowed bass pulse
      const bassFreq = this.battleBass[idx];
      const bass = this.ctx.createOscillator();
      const bf = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassFreq, t);
      bf.type = 'lowpass';
      bf.frequency.value = 340;
      bg.gain.setValueAtTime(0.14, t);
      bg.gain.exponentialRampToValueAtTime(0.005, t + 0.27);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.combatGain);
      bass.start(t);
      bass.stop(t + 0.28);

      // Sharp metallic pelog pluck accent
      const accent = this.battleAccent[idx];
      if (accent > 0) {
        const p = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        p.type = 'triangle';
        p.frequency.setValueAtTime(accent, t);
        pg.gain.setValueAtTime(0.08, t);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        p.connect(pg);
        pg.connect(this.combatGain);
        p.start(t);
        p.stop(t + 0.26);
      }
    }, 310);
  }

  public playFootstep(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.06);
    g.gain.setValueAtTime(0.065, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playDodge(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.14);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + 0.13);
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
  }

  public playSlash(comboStep: number): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(comboStep === 1 ? 1400 : 1900, t);
    filter.frequency.exponentialRampToValueAtTime(340, t + 0.15);
    filter.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(t);
  }

  public playJurus(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const baseT = this.ctx.currentTime;
    // Deep tenaga dalam pulse
    const pulse = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    pulse.type = 'triangle';
    pulse.frequency.setValueAtTime(160, baseT);
    pulse.frequency.exponentialRampToValueAtTime(52, baseT + 0.42);
    pg.gain.setValueAtTime(0.32, baseT);
    pg.gain.exponentialRampToValueAtTime(0.001, baseT + 0.45);
    pulse.connect(pg);
    pg.connect(this.masterGain);
    pulse.start(baseT);
    pulse.stop(baseT + 0.48);

    // Three sharp escalating metallic slashes
    [0, 0.13, 0.26].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = baseT + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620 + idx * 210, t);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.14);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + idx * 420, t);
      bp.Q.value = 2.0;
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playHitEnemy(heavy: boolean): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 185 : 220, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.14);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 920 : 750, t);

    g.gain.setValueAtTime(heavy ? 0.34 : 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);

    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(880 + Math.random() * 140, t);
    ring.frequency.exponentialRampToValueAtTime(620, t + 0.12);
    rg.gain.setValueAtTime(0.09, t);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    ring.connect(rg);
    rg.connect(this.masterGain);
    ring.start(t);
    ring.stop(t + 0.14);
  }

  public playPocongHop(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(78, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.11);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playPocongTelegraph(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, t);
    osc.frequency.exponentialRampToValueAtTime(590, t + 0.34);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  public playPlayerHurt(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.24);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playDialogChime(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, t);
    osc.frequency.setValueAtTime(659.25, t + 0.06);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public playPickup(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const notes = [440, 587.33, 739.99, 880];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + i * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playHeal(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const notes = [369.99, 440, 587.33];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + i * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playVictory(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const notes = [146.83, 293.66, 369.99, 440.0, 587.33];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime + i * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(i === 0 ? 0.28 : 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 0 ? 2.2 : 1.1));
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + (i === 0 ? 2.3 : 1.2));
    });
  }

  public playGameOver(): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 1.1);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.3);
  }
}
