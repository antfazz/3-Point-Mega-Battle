export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success' | 'error';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private isMuted = false;
  private musicEnabled = true;
  private hapticsEnabled = true;
  private voiceEnabled = true;

  private isMusicPlaying = false;
  private stepIndex = 0;
  private timerId: number | null = null;
  private intensity = 0; // 0 = chill, 1 = standard, 2 = hot, 3 = urgent midnight
  private victoryMode = false;
  private onFireBoost = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.22;
      this.sfxGain.gain.value = 0.58;
      this.masterGain.gain.value = this.isMuted ? 0 : 0.9;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  public getMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
  }

  public getHapticsEnabled(): boolean {
    return this.hapticsEnabled;
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public getVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public setIntensity(level: number): void {
    this.intensity = Math.max(0, Math.min(3, level));
  }

  public setOnFire(enabled: boolean): void {
    this.onFireBoost = enabled;
  }

  public setVictoryMode(enabled: boolean): void {
    this.victoryMode = enabled;
    if (enabled) {
      this.stepIndex = 0;
      this.playVictoryFanfare();
      if (this.musicEnabled && !this.isMusicPlaying) {
        this.startMusic();
      }
    }
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    // Triumphant 16-bit brass/square championship fanfare: C5-C5-C5-E5-G5-C6!
    const notes = [523.25, 523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.11, 0.22, 0.34, 0.48, 0.68, 0.82];
    const durs = [0.09, 0.09, 0.1, 0.12, 0.18, 0.12, 0.55];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      g.gain.setValueAtTime(0.18, now + times[i]);
      g.gain.exponentialRampToValueAtTime(0.001, now + times[i] + durs[i]);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + durs[i] + 0.02);
    });
  }

  public triggerHaptic(style: HapticStyle): void {
    if (!this.hapticsEnabled || typeof navigator === 'undefined' || !navigator.vibrate) {
      return;
    }
    try {
      switch (style) {
        case 'light':
          navigator.vibrate(12);
          break;
        case 'medium':
          navigator.vibrate(24);
          break;
        case 'heavy':
          navigator.vibrate(45);
          break;
        case 'success':
          navigator.vibrate([20, 30, 35]);
          break;
        case 'error':
          navigator.vibrate([40, 25, 40]);
          break;
      }
    } catch {
      // Ignore on unsupported browsers
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public startMusic(): void {
    if (!this.musicEnabled || this.isMusicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    const scheduleNext = () => {
      if (!this.isMusicPlaying || !this.musicEnabled) return;
      this.playMusicStep(this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 32;

      const bpmByIntensity = [110, 122, 134, 146];
      const baseBpm = bpmByIntensity[this.intensity] ?? 122;
      const bpm = this.victoryMode ? 128 : baseBpm + (this.onFireBoost ? 8 : 0);
      const sixteenthMs = (60 / bpm / 4) * 1000;
      this.timerId = window.setTimeout(scheduleNext, sixteenthMs);
    };
    scheduleNext();
  }

  public stopMusic(): void {
    this.isMusicPlaying = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private playMusicStep(step: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || this.isMuted) return;
    const now = ctx.currentTime;

    if (this.victoryMode) {
      this.playVictoryMusicStep(step, now);
      return;
    }

    // Cheesy 16-bit upbeat C-minor / F-major / G-major arcade streetball loop (32 16th-notes = 2 bars)
    const bassPattern = [
      36, 0, 36, 48, 36, 0, 39, 0,
      41, 0, 41, 53, 43, 0, 46, 43,
      36, 0, 36, 48, 36, 0, 39, 0,
      41, 41, 43, 0, 46, 0, 43, 48,
    ];

    const leadPattern = [
      72, 0, 75, 0, 79, 0, 75, 72,
      77, 0, 75, 72, 74, 0, 0, 0,
      72, 0, 75, 79, 84, 0, 82, 79,
      77, 0, 79, 0, 74, 0, 75, 0,
    ];

    const brassChords: Record<number, number[]> = {
      0: [60, 63, 67],
      8: [65, 68, 72],
      12: [67, 71, 74],
      16: [60, 63, 67],
      24: [65, 69, 72],
      28: [67, 71, 74],
    };

    const arpChords = [60, 63, 67, 72, 65, 68, 72, 77, 67, 71, 74, 79];

    // 1. Funky 16-bit synth bass
    const bassNote = bassPattern[step];
    if (bassNote > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.intensity >= 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(this.midiToFreq(bassNote), now);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // 2. Cheesy square lead melody
    const leadNote = leadPattern[step];
    if (leadNote > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(leadNote), now);
      // subtle vibrato-style pitch bend for 16-bit cheese
      osc.frequency.linearRampToValueAtTime(this.midiToFreq(leadNote) * 1.006, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    // 3. Cheesy brass chord stabs (intensity >= 1)
    if (this.intensity >= 1 && brassChords[step]) {
      for (const note of brassChords[step]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(this.midiToFreq(note), now);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.23);
      }
    }

    // 4. High-energy arcade arpeggio (intensity >= 2)
    if (this.intensity >= 2) {
      const arpIdx = (step + (this.intensity === 3 ? 4 : 0)) % arpChords.length;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(arpChords[arpIdx] + 12), now);
      gain.gain.setValueAtTime(this.intensity === 3 ? 0.075 : 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    // 5. Drum machine (kick on 0, 4, 8, 12... snare on 4, 12, hats)
    if (step % 4 === 0) {
      this.playDrumKick(now);
    }
    if (step % 8 === 4 && this.intensity >= 1) {
      this.playDrumSnare(now);
    }
    if (this.intensity >= 1 && (this.intensity >= 3 || step % 2 === 0)) {
      this.playDrumHat(now, this.intensity >= 3 ? 0.06 : 0.04);
    }
  }

  private playVictoryMusicStep(step: number, now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    // Bright C-Major / F-Major / G-Major 16-bit championship victory parade melody
    const bass = [
      48, 0, 48, 60, 48, 0, 52, 0,
      53, 0, 53, 65, 55, 0, 59, 55,
      48, 0, 52, 0, 55, 0, 60, 0,
      53, 53, 55, 0, 55, 0, 48, 60,
    ];
    const lead = [
      72, 0, 76, 79, 84, 0, 79, 76,
      77, 0, 81, 0, 79, 0, 74, 0,
      76, 0, 79, 84, 88, 0, 84, 81,
      79, 0, 83, 0, 84, 0, 84, 0,
    ];
    const arp = [72, 76, 79, 84, 77, 81, 84, 89, 79, 83, 86, 91];

    const b = bass[step];
    if (b > 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.midiToFreq(b), now);
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    const l = lead[step];
    if (l > 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(l), now);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    // Sparkling celebratory arpeggio
    const arpOsc = ctx.createOscillator();
    const arpGain = ctx.createGain();
    arpOsc.type = 'square';
    arpOsc.frequency.setValueAtTime(this.midiToFreq(arp[step % arp.length]), now);
    arpGain.gain.setValueAtTime(0.055, now);
    arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    arpOsc.connect(arpGain);
    arpGain.connect(this.musicGain);
    arpOsc.start(now);
    arpOsc.stop(now + 0.09);

    if (step % 4 === 0) this.playDrumKick(now);
    if (step % 8 === 4) this.playDrumSnare(now);
    if (step % 2 === 0) this.playDrumHat(now, 0.045);
  }

  private playDrumKick(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playDrumSnare(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = this.ctx.sampleRate * 0.09;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 900;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(now);
  }

  private playDrumHat(now: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = this.ctx.sampleRate * 0.035;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(now);
  }

  // --- GAMEPLAY SFX ---

  public playButtonClick(pitch = 620): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.35, now + 0.045);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playShoot(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;

    // 16-bit rising whoosh
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSwish(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;

    // Crisp net swish burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(4800, now + 0.18);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    // Bright 16-bit score chime
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      g.gain.setValueAtTime(0.12, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.15);
    });
  }

  public playScoreChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      g.gain.setValueAtTime(0.14, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.16);
    });
  }

  public playRimHit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;

    // Metallic rim clank
    [340, 515].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  public playBackboardHit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playBounce(strength = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.06, Math.min(0.35, 0.28 * strength));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playLevelClear(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.4, 0.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      g.gain.setValueAtTime(0.16, now + times[i]);
      g.gain.exponentialRampToValueAtTime(0.001, now + times[i] + (i === notes.length - 1 ? 0.35 : 0.12));
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.38);
    });
  }

  public playBuzzer(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    [95, 142].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.24, now);
      g.gain.setValueAtTime(0.24, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  public playCrowdCheer(big = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const dur = big ? 1.15 : 0.72;

    // 1. Rich crowd roar body (filtered noise swell)
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(Math.pow(t, 0.45) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, now);
    filter.frequency.linearRampToValueAtTime(big ? 1950 : 1450, now + dur * 0.4);
    filter.Q.value = 0.55;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.92 : 0.62, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);

    // 2. Rhythmic crowd claps burst
    const clapCount = big ? 5 : 3;
    for (let c = 0; c < clapCount; c++) {
      const clapStart = now + 0.05 + c * 0.11;
      const clapLen = Math.floor(ctx.sampleRate * 0.055);
      const cBuf = ctx.createBuffer(1, clapLen, ctx.sampleRate);
      const cData = cBuf.getChannelData(0);
      for (let j = 0; j < clapLen; j++) {
        cData[j] = (Math.random() * 2 - 1) * Math.exp(-j / (clapLen * 0.35));
      }
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = cBuf;
      const cFilt = ctx.createBiquadFilter();
      cFilt.type = 'highpass';
      cFilt.frequency.value = 1100;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(big ? 0.48 : 0.32, clapStart);
      cGain.gain.exponentialRampToValueAtTime(0.005, clapStart + 0.055);
      cSrc.connect(cFilt);
      cFilt.connect(cGain);
      cGain.connect(this.sfxGain);
      cSrc.start(clapStart);
    }

    // 3. Stadium hype cheer chord swell on big makes
    if (big) {
      [523.25, 659.25, 783.99].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.96, now + 0.04);
        osc.frequency.linearRampToValueAtTime(freq, now + 0.18);
        g.gain.setValueAtTime(0.11, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now + 0.04);
        osc.stop(now + 0.46);
      });
    }
  }

  public playCrowdGasp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const dur = 0.48;

    // Audible crowd "AAAAWWWH!" breathy groan
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    filter.Q.value = 1.2;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.58, now);
    nGain.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);

    [310, 232].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.38);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  }

  public playTurnSwap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      g.gain.setValueAtTime(0.18, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.15);
    });
  }

  public speakCommentary(text: string): void {
    if (this.isMuted || !this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.15;
      utter.pitch = 1.05;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted platforms
    }
  }

  public playClockTick(urgent = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(urgent ? 980 : 720, now);
    gain.gain.setValueAtTime(urgent ? 0.1 : 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playGustWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    [540, 720].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.14, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.08);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.09);
    });
  }

  public playOnFireIgnite(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.14, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.19);
    });
  }
}

export const soundEngine = new SoundEngine();
