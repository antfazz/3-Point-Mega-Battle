export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success' | 'error';
export type MusicStyle = 'arcade' | 'hiphop';
export type CommentaryGender = 'female' | 'male';

const MUSIC_STYLE_STORAGE_KEY = '3pmb_music_style_v1';
const VOICE_GENDER_STORAGE_KEY = '3pmb_voice_gender_v1';

const FEMALE_NATURAL_HINTS: { hint: string; bonus: number }[] = [
  { hint: 'natural', bonus: 140 },
  { hint: 'neural', bonus: 140 },
  { hint: 'enhanced', bonus: 120 },
  { hint: 'premium', bonus: 120 },
  { hint: 'siri', bonus: 110 },
  { hint: 'google us english', bonus: 110 },
  { hint: 'samantha', bonus: 105 },
  { hint: 'ava', bonus: 100 },
  { hint: 'allison', bonus: 95 },
  { hint: 'nicky', bonus: 95 },
  { hint: 'zoe', bonus: 90 },
  { hint: 'microsoft aria', bonus: 105 },
  { hint: 'microsoft jenny', bonus: 105 },
  { hint: 'microsoft zira', bonus: 95 },
  { hint: 'microsoft michelle', bonus: 95 },
  { hint: 'female', bonus: 60 },
];

const MALE_NATURAL_HINTS: { hint: string; bonus: number }[] = [
  { hint: 'natural', bonus: 140 },
  { hint: 'neural', bonus: 140 },
  { hint: 'enhanced', bonus: 120 },
  { hint: 'premium', bonus: 120 },
  { hint: 'siri', bonus: 110 },
  { hint: 'aaron', bonus: 105 },
  { hint: 'evan', bonus: 100 },
  { hint: 'nathan', bonus: 100 },
  { hint: 'alex', bonus: 95 },
  { hint: 'tom', bonus: 90 },
  { hint: 'microsoft andrew', bonus: 105 },
  { hint: 'microsoft brian', bonus: 105 },
  { hint: 'microsoft guy', bonus: 100 },
  { hint: 'microsoft mark', bonus: 98 },
  { hint: 'microsoft david', bonus: 95 },
  { hint: 'microsoft christopher', bonus: 95 },
  { hint: 'microsoft eric', bonus: 95 },
  { hint: 'microsoft roger', bonus: 95 },
  { hint: 'microsoft steffan', bonus: 95 },
  { hint: 'daniel', bonus: 75 },
  { hint: 'male', bonus: 60 },
];

const ROBOTIC_NOVELTY_VOICES = [
  'fred',
  'reed',
  'rocko',
  'eddy',
  'sandy',
  'shelley',
  'grandpa',
  'grandma',
  'albert',
  'ralph',
  'junior',
  'bruce',
  'kathy',
  'agnes',
  'princess',
  'vicki',
  'deranged',
  'hysterical',
  'zarvox',
  'trinoids',
  'boing',
  'bubbles',
  'bells',
  'cellos',
  'bad news',
  'good news',
  'organ',
  'whisper',
  'wobble',
  'superstar',
  'jester',
  'bahh',
  'eloquence',
  'espeak',
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;

  private isMuted = false;
  private isPaused = false;
  private musicEnabled = true;
  private hapticsEnabled = true;
  private voiceEnabled = true;
  private voiceGender: CommentaryGender = 'female';
  private musicStyle: MusicStyle = 'arcade';

  private isMusicPlaying = false;
  private isBackgrounded = false;
  private resumeMusicOnReturn = false;
  private resumeMusicOnUnpause = false;
  private stepIndex = 0;
  private timerId: number | null = null;
  private intensity = 0; // 0 = chill, 1 = standard, 2 = hot, 3 = urgent midnight
  private victoryMode = false;
  private onFireBoost = false;
  private cachedVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedStyle = localStorage.getItem(MUSIC_STYLE_STORAGE_KEY);
        if (savedStyle === 'arcade' || savedStyle === 'hiphop') {
          this.musicStyle = savedStyle;
        }
        const savedGender = localStorage.getItem(VOICE_GENDER_STORAGE_KEY);
        if (savedGender === 'female' || savedGender === 'male') {
          this.voiceGender = savedGender;
        }
      } catch {
        // ignore storage errors
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') {
            this.handleBackgroundPause();
          } else if (document.visibilityState === 'visible') {
            this.handleForegroundResume();
          }
        });
      }

      window.addEventListener('pagehide', () => this.handleBackgroundPause());
      window.addEventListener('freeze', () => this.handleBackgroundPause());
      window.addEventListener('beforeunload', () => this.handleBackgroundPause());
      window.addEventListener('pageshow', () => this.handleForegroundResume());

      if ('speechSynthesis' in window) {
        this.refreshVoiceSelection();
        try {
          window.speechSynthesis.addEventListener?.('voiceschanged', () => {
            this.refreshVoiceSelection();
          });
        } catch {
          // ignore if voiceschanged listener unsupported
        }
      }
    }
  }

  private refreshVoiceSelection(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return;

      const cleanEnglishVoices = voices.filter((v) => {
        const lang = (v.lang || '').toLowerCase().replace('_', '-');
        const name = (v.name || '').toLowerCase();
        if (!lang.startsWith('en')) return false;
        return !ROBOTIC_NOVELTY_VOICES.some((bad) => name.includes(bad));
      });

      const usVoices = cleanEnglishVoices.filter((v) => {
        const lang = (v.lang || '').toLowerCase().replace('_', '-');
        return lang === 'en-us' || lang.startsWith('en-us-');
      });

      const wantMale = this.voiceGender === 'male';
      const preferredHints = wantMale ? MALE_NATURAL_HINTS : FEMALE_NATURAL_HINTS;
      const oppositeHints = wantMale ? FEMALE_NATURAL_HINTS : MALE_NATURAL_HINTS;

      // For Male: prefer clean en-US male if available, else clean English male so toggle always works
      const usMatchesGender = usVoices.some((v) =>
        preferredHints.some(
          ({ hint, bonus }) => bonus < 110 && (v.name || '').toLowerCase().includes(hint)
        )
      );
      const pool =
        wantMale && !usMatchesGender && cleanEnglishVoices.length > 0
          ? cleanEnglishVoices
          : usVoices.length > 0
          ? usVoices
          : cleanEnglishVoices;

      let bestVoice: SpeechSynthesisVoice | null = null;
      let bestScore = -9999;

      for (const v of pool) {
        const lang = (v.lang || '').toLowerCase().replace('_', '-');
        const name = (v.name || '').toLowerCase();
        let score = 0;

        if (lang === 'en-us' || lang.startsWith('en-us-')) {
          score += 55;
        }
        for (const { hint, bonus } of preferredHints) {
          if (name.includes(hint)) {
            score += bonus;
          }
        }
        for (const { hint, bonus } of oppositeHints) {
          if (bonus < 110 && name.includes(hint)) {
            score -= 120;
          }
        }
        if (v.default) {
          score += 10;
        }

        if (score > bestScore) {
          bestScore = score;
          bestVoice = v;
        }
      }

      this.cachedVoice = bestVoice;
    } catch {
      // ignore voice enumeration errors
    }
  }

  private handleBackgroundPause(): void {
    this.isBackgrounded = true;
    this.resumeMusicOnReturn = this.isMusicPlaying || this.resumeMusicOnReturn;
    this.stopMusic();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private isEffectivelyMuted(): boolean {
    return this.isMuted || this.isPaused;
  }

  private handleForegroundResume(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.isBackgrounded = false;
    if (this.ctx && this.ctx.state === 'suspended' && !this.isEffectivelyMuted()) {
      this.ctx.resume().catch(() => {});
    }
    if (this.resumeMusicOnReturn && this.musicEnabled && !this.isEffectivelyMuted()) {
      this.resumeMusicOnReturn = false;
      this.startMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.crowdGain = this.ctx.createGain();

      // Balanced mix so music stays crisp alongside SFX & concurrent commentary
      this.musicGain.gain.value = 0.36;
      this.sfxGain.gain.value = 0.56;
      this.crowdGain.gain.value = 1.05;
      this.masterGain.gain.value = this.isEffectivelyMuted() ? 0 : 0.9;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.crowdGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && !this.isBackgrounded && !this.isPaused) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setPaused(paused: boolean): void {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isEffectivelyMuted() ? 0 : 0.9,
        this.ctx.currentTime,
        0.02
      );
    }
    if (paused) {
      this.resumeMusicOnUnpause = this.isMusicPlaying || this.resumeMusicOnUnpause;
      this.stopMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended' && !this.isBackgrounded && !this.isMuted) {
        this.ctx.resume().catch(() => {});
      }
      if (
        this.resumeMusicOnUnpause &&
        this.musicEnabled &&
        !this.isMuted &&
        !this.isBackgrounded
      ) {
        this.resumeMusicOnUnpause = false;
        this.startMusic();
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isEffectivelyMuted() ? 0 : 0.9,
        this.ctx.currentTime,
        0.02
      );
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
      this.resumeMusicOnReturn = false;
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  public getMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicStyle(style: MusicStyle): void {
    if (this.musicStyle === style) return;
    this.musicStyle = style;
    this.stepIndex = 0;
    try {
      localStorage.setItem(MUSIC_STYLE_STORAGE_KEY, style);
    } catch {
      // ignore storage errors
    }
    if (this.isMusicPlaying) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public getMusicStyle(): MusicStyle {
    return this.musicStyle;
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

  public setVoiceGender(gender: CommentaryGender): void {
    if (this.voiceGender === gender) return;
    this.voiceGender = gender;
    this.cachedVoice = null;
    try {
      localStorage.setItem(VOICE_GENDER_STORAGE_KEY, gender);
    } catch {
      // ignore
    }
    this.refreshVoiceSelection();
  }

  public getVoiceGender(): CommentaryGender {
    return this.voiceGender;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;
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
    if (!this.musicEnabled || this.isMusicPlaying || this.isBackgrounded || this.isPaused) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    const scheduleNext = () => {
      if (!this.isMusicPlaying || !this.musicEnabled || this.isBackgrounded || this.isPaused) {
        return;
      }
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        this.handleBackgroundPause();
        return;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const currentStep = this.stepIndex;
      this.playMusicStep(currentStep);
      this.stepIndex = (this.stepIndex + 1) % 32;

      let bpm: number;
      if (this.victoryMode) {
        bpm = 128;
      } else if (this.musicStyle === 'hiphop') {
        const hipHopBpm = [90, 94, 98, 104];
        bpm = (hipHopBpm[this.intensity] ?? 94) + (this.onFireBoost ? 6 : 0);
      } else {
        const arcadeBpm = [110, 122, 134, 146];
        bpm = (arcadeBpm[this.intensity] ?? 122) + (this.onFireBoost ? 8 : 0);
      }

      const baseSixteenthMs = (60 / bpm / 4) * 1000;
      // Subtle boom-bap swing on 16th notes in hip-hop mode
      const swingMs =
        this.musicStyle === 'hiphop' && !this.victoryMode
          ? currentStep % 2 === 0
            ? baseSixteenthMs * 1.14
            : baseSixteenthMs * 0.86
          : baseSixteenthMs;

      this.timerId = window.setTimeout(scheduleNext, swingMs);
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
    if (!ctx || !this.musicGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;

    if (this.victoryMode) {
      this.playVictoryMusicStep(step, now);
      return;
    }

    if (this.musicStyle === 'hiphop') {
      this.playHipHopStep(step, now);
      return;
    }

    this.playArcadeStep(step, now);
  }

  private playArcadeStep(step: number, now: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;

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

    // 2. Square lead melody
    const leadNote = leadPattern[step];
    if (leadNote > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(leadNote), now);
      osc.frequency.linearRampToValueAtTime(this.midiToFreq(leadNote) * 1.006, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    // 3. Brass chord stabs (intensity >= 1)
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

    // 5. Drum machine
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

  private playHipHopStep(step: number, now: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;

    // 90s Streetball Boom-Bap in F Minor (32 16th-note groove = 2 bars)
    const subBassPattern = [
      29, 0, 0, 41, 0, 0, 29, 0,
      0, 0, 32, 0, 34, 0, 36, 0,
      29, 0, 0, 41, 0, 0, 32, 0,
      34, 0, 36, 0, 39, 0, 36, 34,
    ];

    const rhodesChords: Record<number, number[]> = {
      0: [53, 56, 60, 63], // Fm7
      6: [53, 56, 60, 63],
      12: [49, 53, 56, 60], // Dbmaj7
      16: [53, 56, 60, 63], // Fm7
      22: [58, 61, 65, 68], // Bbm7
      28: [60, 64, 67, 70], // C7
    };

    const gFunkPluck = [
      77, 0, 0, 75, 0, 72, 0, 0,
      75, 0, 77, 0, 80, 0, 0, 0,
      77, 0, 0, 75, 0, 72, 75, 0,
      72, 0, 70, 0, 68, 0, 72, 0,
    ];

    // 1. Deep 808 / Moog Sub-Bass
    const bassNote = subBassPattern[step];
    if (bassNote > 0) {
      const subOsc = ctx.createOscillator();
      const gritOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(this.midiToFreq(bassNote), now);
      gritOsc.type = 'sawtooth';
      gritOsc.frequency.setValueAtTime(this.midiToFreq(bassNote + 12), now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.Q.value = 2.2;

      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      subOsc.connect(gain);
      gritOsc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      subOsc.start(now);
      gritOsc.start(now);
      subOsc.stop(now + 0.3);
      gritOsc.stop(now + 0.3);
    }

    // 2. Soulful Electric Rhodes Chords
    const chord = rhodesChords[step];
    if (chord) {
      const dur = step === 12 || step === 28 ? 0.34 : 0.22;
      for (const note of chord) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(this.midiToFreq(note), now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1250, now);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    }

    // 3. West-Coast / Streetball Synth Whistle Lead (when intensity >= 1)
    const pluck = gFunkPluck[step];
    if (pluck > 0 && (this.intensity >= 1 || step % 4 === 0)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.midiToFreq(pluck) * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(this.midiToFreq(pluck), now + 0.04);
      gain.gain.setValueAtTime(this.intensity >= 2 ? 0.11 : 0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    // 4. Boom-Bap Drum Pattern (syncopated kicks, crisp backbeat snare/clap, swung hats)
    const kickSteps =
      this.intensity >= 2 ? [0, 6, 10, 14, 16, 22, 26, 30] : [0, 6, 10, 16, 22, 26];
    if (kickSteps.includes(step)) {
      this.playBoomBapKick(now);
    }

    if (step === 4 || step === 12 || step === 20 || step === 28) {
      this.playBoomBapSnare(now);
    }

    if (step === 14 || step === 30) {
      this.playOpenHat(now);
    } else if (step % 2 === 0 || (this.intensity >= 2 && (step === 11 || step === 27))) {
      this.playDrumHat(now, step % 4 === 0 ? 0.05 : 0.032);
    }
  }

  private playBoomBapKick(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.13);
    gain.gain.setValueAtTime(0.46, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  private playBoomBapSnare(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.14);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.85;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(now);

    // Body punch
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.06);
    oGain.gain.setValueAtTime(0.18, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(oGain);
    oGain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playOpenHat(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.11);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(now);
  }

  private playVictoryMusicStep(step: number, now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;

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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;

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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;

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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.4, 0.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + times[i]);
      g.gain.setValueAtTime(0.16, now + times[i]);
      g.gain.exponentialRampToValueAtTime(
        0.001,
        now + times[i] + (i === notes.length - 1 ? 0.35 : 0.12)
      );
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + times[i]);
      osc.stop(now + times[i] + 0.38);
    });
  }

  public playBuzzer(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    const out = this.crowdGain ?? this.sfxGain;
    if (!ctx || !out || this.isEffectivelyMuted()) return;
    // Slight delay (+75ms) so net swish lands first and the stadium crowd erupts right after
    const startAt = ctx.currentTime + 0.075;
    const dur = big ? 1.65 : 0.95;

    // 1. Multi-formant stadium crowd roar ("YEEEAAAHHH!")
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const attack = Math.min(1, t * 7);
      const decay = Math.pow(Math.max(0, 1 - t), 0.72);
      const ripple = 0.85 + 0.15 * Math.sin(t * Math.PI * 14);
      data[i] = (Math.random() * 2 - 1) * attack * decay * ripple;
    }

    const formants = [
      { freq: 480, endFreq: big ? 680 : 540, q: 1.1, vol: big ? 0.52 : 0.34 },
      { freq: 1080, endFreq: big ? 1650 : 1280, q: 0.9, vol: big ? 0.68 : 0.42 },
      { freq: 2150, endFreq: big ? 2800 : 2300, q: 1.2, vol: big ? 0.42 : 0.24 },
    ];

    for (const f of formants) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f.freq, startAt);
      bp.frequency.linearRampToValueAtTime(f.endFreq, startAt + dur * 0.42);
      bp.Q.value = f.q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(f.vol, startAt);
      g.gain.exponentialRampToValueAtTime(0.01, startAt + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(startAt);
    }

    // 2. Staggered organic crowd applause / hand-claps
    const clapCount = big ? 13 : 6;
    for (let c = 0; c < clapCount; c++) {
      const jitter = ((c * 37) % 10) * 0.004;
      const clapStart = startAt + 0.03 + c * (big ? 0.095 : 0.11) + jitter;
      const clapLen = Math.floor(ctx.sampleRate * 0.06);
      const cBuf = ctx.createBuffer(1, clapLen, ctx.sampleRate);
      const cData = cBuf.getChannelData(0);
      for (let j = 0; j < clapLen; j++) {
        cData[j] = (Math.random() * 2 - 1) * Math.exp(-j / (clapLen * 0.32));
      }
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = cBuf;
      const cFilt = ctx.createBiquadFilter();
      cFilt.type = 'bandpass';
      cFilt.frequency.value = 1550 + (c % 4) * 320;
      cFilt.Q.value = 0.85;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(big ? 0.54 : 0.34, clapStart);
      cGain.gain.exponentialRampToValueAtTime(0.005, clapStart + 0.06);
      cSrc.connect(cFilt);
      cFilt.connect(cGain);
      cGain.connect(out);
      cSrc.start(clapStart);
    }

    // 3. Crowd "WOOO!" cheer whoop on impressive shots
    if (big) {
      [587.33, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t0 = startAt + idx * 0.05;
        osc.frequency.setValueAtTime(freq * 0.82, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t0 + 0.18);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t0 + 0.42);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.14, t0 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
        osc.connect(g);
        g.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.47);
      });
    }
  }

  public playCrowdGasp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
    const now = ctx.currentTime;
    const dur = 0.48;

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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (this.isEffectivelyMuted() || !this.voiceEnabled || this.isBackgrounded) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (!this.cachedVoice) {
        this.refreshVoiceSelection();
      }
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      if (this.cachedVoice) {
        utter.voice = this.cachedVoice;
      }
      // Natural pitch & rate prevent robotic/garbled formant distortion on iPad and desktop
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 0.62;

      const keepAudioRunning = () => {
        if (this.ctx && this.ctx.state === 'suspended' && !this.isBackgrounded) {
          this.ctx.resume().catch(() => {});
        }
      };

      utter.onstart = keepAudioRunning;
      utter.onend = keepAudioRunning;

      window.speechSynthesis.speak(utter);
      keepAudioRunning();
      window.setTimeout(keepAudioRunning, 80);
    } catch {
      // Ignore speech synthesis errors on restricted platforms
    }
  }

  public playClockTick(urgent = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
    if (!ctx || !this.sfxGain || this.isEffectivelyMuted()) return;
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
