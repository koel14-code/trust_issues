/**
 * Original Web Audio API tactical investigation-thriller soundtrack & SFX engine
 * for TRUST ISSUES.
 *
 * Identity: High-stakes crime-investigation thriller (D harmonic minor / Phrygian).
 * - Tempo-synced 16-step rhythmic sequencer (no buzzing static drones, no sleepy spa music).
 * - Layers: plucked dark synth bass, tight cinematic percussion (tom/rim/tick),
 *   dark bowed string tension, staccato detective piano motifs, metallic evidence pings.
 * - Bold, clearly audible mix with smooth mastering compression (zero clipping).
 * - Sound remains OFF by default (`muted: true`); separate Music & Effects levels persisted.
 * - Strictly client-side (zero backend/DB/Realtime leaks, identical Role Reveal cue for all roles).
 */

export type SoundId =
  | 'ui-hover'
  | 'ui-click'
  | 'classified-open'
  | 'radio-scan'
  | 'type-tick'
  | 'access-granted'
  | 'player-join'
  | 'copy-confirm'
  | 'start-investigation'
  | 'leave-room'
  | 'phase-role-reveal'
  | 'phase-incident-reveal'
  | 'alibi-submit'
  | 'vote-pulse'
  | 'vote-pulse-urgent'
  | 'vote-submit'
  | 'final-reveal-riser'
  | 'final-reveal-impact'
  | 'outcome-caught'
  | 'outcome-escaped'
  | 'outcome-tie';

export type AmbienceId = 'none' | 'landing' | 'lobby' | 'investigation' | 'voting';

export interface AudioPreferences {
  muted: boolean;
  sfxVolume: number;
  /** Controls the background music / soundtrack level. */
  ambienceVolume: number;
}

export interface AudioSnapshot extends AudioPreferences {
  /** True when sound is unmuted and the Web AudioContext is actively running. */
  ready: boolean;
}

const STORAGE_KEY = 'trust_issues_audio_prefs_v1';

const DEFAULT_PREFS: AudioPreferences = {
  muted: true, // Sound MUST remain OFF by default for new users.
  sfxVolume: 0.78,
  ambienceVolume: 0.62,
};

const COOLDOWN_MS: Partial<Record<SoundId, number>> = {
  'ui-hover': 90,
  'ui-click': 55,
  'type-tick': 50,
  'copy-confirm': 180,
  'player-join': 460,
  'classified-open': 300,
  'radio-scan': 360,
  'access-granted': 350,
  'start-investigation': 500,
  'leave-room': 280,
  'phase-role-reveal': 650,
  'phase-incident-reveal': 580,
  'alibi-submit': 280,
  'vote-pulse': 450,
  'vote-pulse-urgent': 360,
  'vote-submit': 280,
  'final-reveal-riser': 900,
  'final-reveal-impact': 900,
  'outcome-caught': 1400,
  'outcome-escaped': 1400,
  'outcome-tie': 1400,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function loadPreferences(): AudioPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_PREFS.muted,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clamp01(parsed.sfxVolume)
          : DEFAULT_PREFS.sfxVolume,
      ambienceVolume:
        typeof parsed.ambienceVolume === 'number'
          ? clamp01(parsed.ambienceVolume)
          : DEFAULT_PREFS.ambienceVolume,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePreferences(prefs: AudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy-mode errors.
  }
}

interface ScoreScene {
  bpm: number;
  /** 4-bar chord progression (MIDI notes for dark string bed). */
  chords: number[][];
  /** 4-bar 16-step plucked bass ostinato (MIDI note or null). */
  bassPatterns: Array<Array<number | null>>;
  /** Low tom/taiko hits per 16-step bar. */
  kickSteps: number[];
  /** Crisp tactical rim/percussion hits per 16-step bar. */
  rimSteps: number[];
  /** Tight muted hat/tick hits per 16-step bar. */
  tickSteps: number[];
  /** Sparse suspenseful piano motifs (step -> MIDI note). */
  pianoMotifs: Array<Record<number, number>>;
  bassGain: number;
  stringGain: number;
  stringCutoff: number;
  percGain: number;
  pianoGain: number;
  pingChance: number;
}

/**
 * Cohesive D harmonic minor / Phrygian thriller score shared across scenes so
 * tension escalates naturally from Landing -> Lobby -> Investigation -> Voting.
 */
const SCORE_SCENES: Record<Exclude<AmbienceId, 'none'>, ScoreScene> = {
  // 92 BPM — Dark investigative intrigue ("Something is wrong...")
  landing: {
    bpm: 92,
    chords: [
      [50, 57, 62, 65], // Dm
      [46, 53, 57, 62], // Bbmaj7
      [43, 50, 55, 58], // Gm
      [45, 52, 55, 61], // A7
    ],
    bassPatterns: [
      [38, null, 38, null, null, null, 41, null, 38, null, null, null, 38, null, 40, null],
      [34, null, 34, null, null, null, 38, null, 34, null, null, null, 34, null, 36, null],
      [31, null, 31, null, null, null, 34, null, 31, null, null, null, 33, null, 31, null],
      [33, null, null, null, 37, null, null, null, 40, null, 37, null, 33, null, 34, null],
    ],
    kickSteps: [0, 8, 14],
    rimSteps: [4, 12],
    tickSteps: [2, 6, 10, 14],
    pianoMotifs: [
      { 0: 74, 6: 73, 12: 69 }, // D5 - C#5 - A4
      { 2: 65, 10: 64 }, // F4 - E4
      { 0: 70, 6: 69, 12: 67 }, // Bb4 - A4 - G4
      { 4: 64, 8: 61, 14: 69 }, // E4 - C#4 - A4
    ],
    bassGain: 0.28,
    stringGain: 0.125,
    stringCutoff: 880,
    percGain: 0.22,
    pianoGain: 0.16,
    pingChance: 0.55,
  },

  // 98 BPM — Tactical squad gathering before the case opens
  lobby: {
    bpm: 98,
    chords: [
      [50, 57, 62, 64], // Dm(add9)
      [48, 55, 60, 64], // C/E color
      [46, 53, 57, 62], // Bbmaj7
      [45, 52, 57, 61], // A7
    ],
    bassPatterns: [
      [38, null, 38, null, 41, null, 38, null, 38, null, 45, null, 38, null, 40, null],
      [36, null, 36, null, 40, null, 36, null, 36, null, 43, null, 36, null, 38, null],
      [34, null, 34, null, 38, null, 34, null, 34, null, 41, null, 34, null, 36, null],
      [33, null, 33, null, 37, null, 33, null, 40, null, 37, null, 33, null, 37, null],
    ],
    kickSteps: [0, 6, 10],
    rimSteps: [4, 12, 15],
    tickSteps: [2, 6, 8, 10, 14],
    pianoMotifs: [
      { 0: 69, 6: 74 },
      { 2: 72, 10: 67 },
      { 0: 70, 6: 69, 12: 65 },
      { 4: 69, 8: 73 },
    ],
    bassGain: 0.3,
    stringGain: 0.115,
    stringCutoff: 960,
    percGain: 0.25,
    pianoGain: 0.15,
    pingChance: 0.45,
  },

  // 108 BPM — Peak mystery-solving drive ("Find the lie before time runs out!")
  investigation: {
    bpm: 108,
    chords: [
      [50, 57, 60, 65], // Dm7
      [51, 55, 58, 62], // Eb maj7 (Phrygian tension)
      [43, 50, 55, 58], // Gm
      [45, 52, 55, 61], // A7
    ],
    bassPatterns: [
      [38, 38, null, 38, 41, null, 38, null, 38, 38, null, 43, 41, null, 40, null],
      [39, 39, null, 39, 43, null, 39, null, 39, null, 38, null, 39, null, 38, null],
      [31, 31, null, 31, 34, null, 31, null, 31, 31, null, 38, 34, null, 33, null],
      [33, 33, null, 37, 40, null, 37, null, 33, null, 37, null, 40, null, 34, null],
    ],
    kickSteps: [0, 3, 8, 10],
    rimSteps: [4, 12, 14],
    tickSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    pianoMotifs: [
      { 0: 74, 3: 75, 6: 74, 12: 69 }, // D5 - Eb5 - D5 - A4
      { 2: 70, 6: 69, 10: 67, 14: 65 },
      { 0: 74, 4: 70, 8: 69, 12: 67 },
      { 0: 69, 4: 67, 8: 65, 12: 61 }, // Unresolved falling to C#4
    ],
    bassGain: 0.34,
    stringGain: 0.14,
    stringCutoff: 1120,
    percGain: 0.3,
    pianoGain: 0.18,
    pingChance: 0.72,
  },

  // 118 BPM — High-stakes voting countdown (escalates with `musicTension`)
  voting: {
    bpm: 118,
    chords: [
      [50, 53, 57, 62], // Dm
      [43, 46, 50, 55], // Gm/D
      [46, 50, 53, 58], // Bb
      [45, 52, 55, 61], // A7b9 pull
    ],
    bassPatterns: [
      [38, null, 38, 38, 41, null, 38, 38, 43, null, 41, null, 38, null, 40, null],
      [31, null, 31, 31, 34, null, 31, 31, 38, null, 34, null, 31, null, 33, null],
      [34, null, 34, 34, 38, null, 34, 34, 41, null, 38, null, 34, null, 36, null],
      [33, 33, 37, null, 40, 37, 33, null, 33, 37, 40, null, 41, null, 40, null],
    ],
    kickSteps: [0, 4, 8, 12, 14],
    rimSteps: [2, 6, 10, 14],
    tickSteps: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14],
    pianoMotifs: [
      { 0: 74, 4: 74, 8: 77, 12: 73 },
      { 0: 70, 4: 70, 8: 74, 12: 69 },
      { 0: 74, 4: 73, 8: 70, 12: 69 },
      { 0: 73, 4: 74, 8: 76, 12: 77 },
    ],
    bassGain: 0.36,
    stringGain: 0.16,
    stringCutoff: 1320,
    percGain: 0.34,
    pianoGain: 0.19,
    pingChance: 0.5,
  },
};

type StateListener = (snapshot: AudioSnapshot) => void;

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private sfxReverbSend: GainNode | null = null;
  private musicReverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private currentMusicScene: Exclude<AmbienceId, 'none'> | null = null;
  private desiredAmbience: AmbienceId = 'none';
  private musicEnvGain: GainNode | null = null;
  private stepIndex = 0;
  private barIndex = 0;
  private musicTension = 0;
  private seqTimer: number | null = null;
  private fadeTimers = new Set<number>();
  private activeVoices = new Set<() => void>();

  private prefs: AudioPreferences = loadPreferences();
  private lastPlayedAt = new Map<SoundId, number>();
  private playedKeys = new Set<string>();
  private listeners = new Set<StateListener>();
  private visibilityBound = false;
  private unlockBound = false;
  private pendingUnlockCleanup: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindVisibility();
      if (!this.prefs.muted) {
        this.bindFirstGestureUnlock();
      }
    }
  }

  getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  getSnapshot(): AudioSnapshot {
    return {
      ...this.prefs,
      ready: !this.prefs.muted && this.ctx?.state === 'running',
    };
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleVisibilityChange = (): void => {
    if (!this.ctx) return;
    try {
      if (document.hidden) {
        this.stopSequencer();
        if (this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (!this.prefs.muted && this.ctx.state === 'suspended') {
        void this.ctx
          .resume()
          .then(() => {
            if (!this.prefs.muted && this.desiredAmbience !== 'none') {
              this.startMusicScene(this.desiredAmbience);
            }
          })
          .catch(() => {});
      }
    } catch {
      // Ignore browser state transitions.
    }
  };

  private bindFirstGestureUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlockOnce = () => {
      this.unbindFirstGestureUnlock();
      if (!this.prefs.muted) {
        const ctx = this.ensureGraph();
        if (ctx && ctx.state === 'suspended' && !document.hidden) {
          void ctx
            .resume()
            .then(() => {
              this.emit();
              if (!this.prefs.muted && this.desiredAmbience !== 'none') {
                this.startMusicScene(this.desiredAmbience);
              }
            })
            .catch(() => {});
        } else if (ctx && ctx.state === 'running' && this.desiredAmbience !== 'none') {
          this.startMusicScene(this.desiredAmbience);
        }
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true, once: true });
    window.addEventListener('keydown', unlockOnce, { passive: true, once: true });
    this.pendingUnlockCleanup = () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }

  private unbindFirstGestureUnlock(): void {
    if (this.pendingUnlockCleanup) {
      this.pendingUnlockCleanup();
      this.pendingUnlockCleanup = null;
    }
    this.unlockBound = false;
  }

  private getAudioContextCtor(): typeof AudioContext | null {
    if (typeof window === 'undefined') return null;
    const w = window as Window & { webkitAudioContext?: typeof AudioContext };
    return window.AudioContext ?? w.webkitAudioContext ?? null;
  }

  private ensureGraph(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = this.getAudioContextCtor();
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const now = ctx.currentTime;

      // SFX bus: crisp, bold, punchy with gentle sub-mud & harshness control.
      const sfxGain = ctx.createGain();
      const sfxHp = ctx.createBiquadFilter();
      sfxHp.type = 'highpass';
      sfxHp.frequency.setValueAtTime(38, now);
      const sfxLp = ctx.createBiquadFilter();
      sfxLp.type = 'lowpass';
      sfxLp.frequency.setValueAtTime(6400, now);

      // Music bus: clear, punchy thriller presence without harsh hiss or mud.
      const musicBus = ctx.createGain();
      const musicDuckGain = ctx.createGain();
      const musicHp = ctx.createBiquadFilter();
      musicHp.type = 'highpass';
      musicHp.frequency.setValueAtTime(44, now);
      const musicLp = ctx.createBiquadFilter();
      musicLp.type = 'lowpass';
      musicLp.frequency.setValueAtTime(3800, now);

      // Bold, well-leveled master chain.
      const masterGain = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, now);
      compressor.knee.setValueAtTime(16, now);
      compressor.ratio.setValueAtTime(3.2, now);
      compressor.attack.setValueAtTime(0.006, now);
      compressor.release.setValueAtTime(0.16, now);

      sfxGain.gain.setValueAtTime(this.prefs.sfxVolume, now);
      musicBus.gain.setValueAtTime(this.prefs.ambienceVolume * 0.95, now);
      musicDuckGain.gain.setValueAtTime(1, now);
      masterGain.gain.setValueAtTime(this.prefs.muted ? 0 : 0.88, now);

      // Tight cinematic scoring stage reverb (1.65s controlled tail, zero washiness).
      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = this.buildScoringReverb(ctx, 1.65, 2.7);

      const sfxReverbSend = ctx.createGain();
      sfxReverbSend.gain.setValueAtTime(0.22, now);

      const musicReverbSend = ctx.createGain();
      musicReverbSend.gain.setValueAtTime(0.3, now);

      sfxGain.connect(sfxHp);
      sfxHp.connect(sfxLp);
      sfxLp.connect(masterGain);
      sfxLp.connect(sfxReverbSend);
      sfxReverbSend.connect(reverbNode);

      musicBus.connect(musicDuckGain);
      musicDuckGain.connect(musicHp);
      musicHp.connect(musicLp);
      musicLp.connect(masterGain);
      musicLp.connect(musicReverbSend);
      musicReverbSend.connect(reverbNode);

      reverbNode.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.sfxGain = sfxGain;
      this.musicBus = musicBus;
      this.musicDuckGain = musicDuckGain;
      this.masterGain = masterGain;
      this.compressor = compressor;
      this.reverbNode = reverbNode;
      this.sfxReverbSend = sfxReverbSend;
      this.musicReverbSend = musicReverbSend;
      this.noiseBuffer = this.buildPercussionNoiseBuffer(ctx, 0.8);

      ctx.onstatechange = () => {
        this.emit();
      };
      return ctx;
    } catch {
      return null;
    }
  }

  /** Clean crisp noise buffer strictly for short percussive transients & foley (never looped). */
  private buildPercussionNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      smooth = smooth * 0.42 + white * 0.58;
      data[i] = Math.max(-1, Math.min(1, smooth));
    }
    return buffer;
  }

  /** Controlled scoring-stage impulse for cinematic depth without muddying the rhythm. */
  private buildScoringReverb(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      let lp = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const env = Math.min(1, t * 40) * Math.pow(1 - t, decay);
        const raw = (Math.random() * 2 - 1) * env;
        lp = lp * 0.52 + raw * 0.48;
        data[i] = lp * 0.72;
      }
    }
    return buffer;
  }

  private stopSequencer(): void {
    if (this.seqTimer !== null) {
      window.clearTimeout(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private clearFadeTimers(): void {
    this.fadeTimers.forEach((id) => window.clearTimeout(id));
    this.fadeTimers.clear();
  }

  private stopAllVoices(): void {
    const stoppers = Array.from(this.activeVoices);
    this.activeVoices.clear();
    stoppers.forEach((stop) => stop());
  }

  setMuted(muted: boolean): void {
    if (this.prefs.muted === muted) return;
    this.prefs = { ...this.prefs, muted };
    savePreferences(this.prefs);

    if (muted) {
      this.unbindFirstGestureUnlock();
      this.stopSequencer();
      this.clearFadeTimers();
      this.stopMusicImmediate();
      this.stopAllVoices();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        try {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(0, now);
          if (this.ctx.state === 'running') {
            void this.ctx.suspend().catch(() => {});
          }
        } catch {
          // Ignore teardown errors.
        }
      }
      this.emit();
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) {
      this.emit();
      return;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.88, now);
    this.musicDuckGain?.gain.cancelScheduledValues(now);
    this.musicDuckGain?.gain.setValueAtTime(1, now);

    // Call resume() synchronously inside the user gesture for reliable Safari/Chrome unlock.
    const finalizeUnlock = () => {
      if (this.prefs.muted) return;
      this.emit();
      if (ctx.state === 'running') {
        this.play('ui-click');
        if (this.desiredAmbience !== 'none') {
          this.startMusicScene(this.desiredAmbience);
        }
      } else {
        this.bindFirstGestureUnlock();
      }
    };

    if (ctx.state === 'running') {
      finalizeUnlock();
    } else if (typeof document === 'undefined' || !document.hidden) {
      this.emit();
      void ctx
        .resume()
        .then(finalizeUnlock)
        .catch(() => {
          this.bindFirstGestureUnlock();
          this.emit();
        });
    } else {
      this.emit();
    }
  }

  toggleMute(): void {
    this.setMuted(!this.prefs.muted);
  }

  setSfxVolume(volume: number): void {
    const next = clamp01(volume);
    this.prefs = { ...this.prefs, sfxVolume: next };
    savePreferences(this.prefs);
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(next, this.ctx.currentTime, 0.025);
    }
    this.emit();
  }

  setAmbienceVolume(volume: number): void {
    const next = clamp01(volume);
    this.prefs = { ...this.prefs, ambienceVolume: next };
    savePreferences(this.prefs);
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(next * 0.95, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }

  /** Smoothly escalates rhythmic/harmonic intensity during Voting (0 = calm, 1 = final seconds). */
  setTension(level: number): void {
    this.musicTension = clamp01(level);
  }

  /** Ducks or cuts background music cleanly (e.g., dramatic silence before Final Reveal). */
  duckMusic(scale: number, durationMs = 140): void {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const target = Math.max(0.0001, Math.min(1, scale));
    const tau = Math.max(0.015, durationMs / 1000 / 3);
    try {
      this.musicDuckGain.gain.cancelScheduledValues(now);
      this.musicDuckGain.gain.setTargetAtTime(target, now, tau);
    } catch {
      // Ignore scheduling errors.
    }
  }

  setAmbience(id: AmbienceId): void {
    this.desiredAmbience = id;
    if (id === 'none') {
      this.stopSequencer();
      this.stopMusicSmooth();
      return;
    }
    if (this.prefs.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') {
      this.bindFirstGestureUnlock();
      return;
    }
    this.startMusicScene(id);
  }

  private stopMusicImmediate(): void {
    this.currentMusicScene = null;
    const env = this.musicEnvGain;
    this.musicEnvGain = null;
    if (env) {
      try {
        env.gain.cancelScheduledValues(0);
        env.gain.value = 0;
        env.disconnect();
      } catch {
        // Ignore teardown errors.
      }
    }
  }

  private stopMusicSmooth(): void {
    this.currentMusicScene = null;
    const env = this.musicEnvGain;
    this.musicEnvGain = null;
    if (!env) return;

    if (this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      try {
        env.gain.cancelScheduledValues(now);
        env.gain.setTargetAtTime(0.0001, now, 0.22);
      } catch {
        // Ignore teardown errors.
      }
      const timerId = window.setTimeout(() => {
        this.fadeTimers.delete(timerId);
        try {
          env.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      }, 950);
      this.fadeTimers.add(timerId);
    } else {
      try {
        env.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    }
  }

  private startMusicScene(scene: Exclude<AmbienceId, 'none'>): void {
    if (this.currentMusicScene === scene && this.musicEnvGain && this.seqTimer !== null) {
      return;
    }
    this.stopSequencer();
    this.stopMusicSmooth();

    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.prefs.muted || ctx.state !== 'running') return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const now = ctx.currentTime;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(1, now + 0.35);
    env.connect(bus);

    this.musicDuckGain?.gain.cancelScheduledValues(now);
    this.musicDuckGain?.gain.setTargetAtTime(1, now, 0.12);

    this.musicEnvGain = env;
    this.currentMusicScene = scene;
    // Keep bar phase continuous across scenes so transitions feel like one evolving film score.
    this.stepIndex = 0;

    const tickStep = () => {
      if (this.currentMusicScene !== scene || this.prefs.muted || !this.ctx || !this.musicEnvGain) {
        return;
      }
      if (this.ctx.state !== 'running' || (typeof document !== 'undefined' && document.hidden)) {
        return;
      }

      const cfg = SCORE_SCENES[scene];
      const bar = this.barIndex % cfg.chords.length;
      const step = this.stepIndex;
      const effectiveBpm = scene === 'voting' ? cfg.bpm + this.musicTension * 12 : cfg.bpm;
      const stepSec = 60 / effectiveBpm / 4; // 16th note duration
      const dest = this.musicEnvGain;
      const tensionBoost = scene === 'voting' ? this.musicTension * 0.32 : 0;

      // 1. Dark bowed string chord swell on beat 1 of each bar
      if (step === 0) {
        this.playDarkStrings(
          this.ctx,
          dest,
          cfg.chords[bar],
          stepSec * 16.5,
          cfg.stringGain * (1 + tensionBoost * 0.4),
          cfg.stringCutoff + tensionBoost * 420,
        );
      }

      // 2. Plucked dark cinematic synth bass ostinato
      const bassMidi = cfg.bassPatterns[bar][step];
      if (bassMidi !== null) {
        const accent = step % 4 === 0 ? 1.15 : 0.85;
        this.playSynthBassPluck(
          this.ctx,
          dest,
          midiToHz(bassMidi),
          cfg.bassGain * accent * (1 + tensionBoost * 0.25),
          stepSec * 2.1,
        );
      }

      // 3. Tight low cinematic percussion (taiko/tom hit + rimshot + tactical tick)
      if (cfg.kickSteps.includes(step) || (scene === 'voting' && this.musicTension > 0.6 && step === 6)) {
        this.playCinematicTom(
          this.ctx,
          dest,
          cfg.percGain * (step === 0 ? 1.1 : 0.85),
        );
      }
      if (cfg.rimSteps.includes(step)) {
        this.playTacticalRim(
          this.ctx,
          dest,
          cfg.percGain * 0.55,
        );
      }
      if (
        cfg.tickSteps.includes(step) ||
        (scene === 'voting' && this.musicTension > 0.45 && step % 2 === 1)
      ) {
        this.playTacticalTick(
          this.ctx,
          dest,
          cfg.percGain * (step % 4 === 2 ? 0.34 : 0.2),
        );
      }

      // 4. Short, suspenseful detective piano motif
      const pianoMidi = cfg.pianoMotifs[bar][step];
      if (pianoMidi !== undefined) {
        this.playThrillerPiano(
          this.ctx,
          dest,
          midiToHz(pianoMidi),
          cfg.pianoGain,
          1.35,
        );
        // Subtle tense octave stab during Voting final seconds
        if (scene === 'voting' && this.musicTension > 0.55 && step % 4 === 0) {
          this.playThrillerPiano(
            this.ctx,
            dest,
            midiToHz(pianoMidi - 12),
            cfg.pianoGain * 0.65,
            0.9,
          );
        }
      }

      // 5. Occasional metallic evidence-discovery glint on bar boundary
      if (step === 10 && Math.random() < cfg.pingChance) {
        this.playEvidencePing(
          this.ctx,
          dest,
          midiToHz(bar === 3 ? 85 : 81), // C#6 tension on A7, A5 otherwise
          0.06,
          1.6,
        );
      }

      this.stepIndex += 1;
      if (this.stepIndex >= 16) {
        this.stepIndex = 0;
        this.barIndex += 1;
      }

      this.seqTimer = window.setTimeout(tickStep, Math.max(85, Math.round(stepSec * 1000)));
    };

    tickStep();
  }

  // -------------------------------------------------------------------------
  // Original Thriller Instrument Synthesis (punchy, rhythmic, non-buzzy)
  // -------------------------------------------------------------------------

  /** Plucked dark cinematic synth bass — crisp filter snap, tight tail, ZERO continuous buzz. */
  private playSynthBassPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    gain: number,
    durationSec: number,
  ): void {
    // Tight punchy body
    this.playTone(ctx, dest, {
      type: 'sawtooth',
      freq,
      gain: gain * 0.55,
      attack: 0.006,
      duration: Math.max(0.14, durationSec),
      filterFreq: 860,
      filterEndFreq: 130,
      Q: 1.8,
    });
    // Clean rounded fundamental punch
    this.playTone(ctx, dest, {
      type: 'triangle',
      freq,
      gain: gain * 0.72,
      attack: 0.005,
      duration: Math.max(0.13, durationSec * 0.88),
      filterFreq: 340,
      filterEndFreq: 110,
    });
  }

  /** Dark bowed orchestral string ensemble pad with dynamic filter expression. */
  private playDarkStrings(
    ctx: AudioContext,
    dest: AudioNode,
    midiNotes: number[],
    durationSec: number,
    gain: number,
    cutoffHz: number,
  ): void {
    const attack = Math.min(0.9, durationSec * 0.24);
    const release = Math.min(1.4, durationSec * 0.32);
    const perNote = gain / Math.max(1, midiNotes.length);

    midiNotes.forEach((midi, idx) => {
      const freq = midiToHz(midi);
      const detune = (idx % 2 === 0 ? -1 : 1) * (5.5 + idx * 1.1);
      this.playTone(ctx, dest, {
        type: 'sawtooth',
        freq,
        detune,
        gain: perNote * 0.78,
        attack,
        release,
        duration: durationSec,
        filterFreq: Math.max(280, cutoffHz * 0.52),
        filterEndFreq: cutoffHz,
        Q: 0.8,
      });
      this.playTone(ctx, dest, {
        type: 'triangle',
        freq,
        detune: -detune * 0.65,
        gain: perNote * 0.5,
        attack: attack * 1.1,
        release,
        duration: durationSec,
        filterFreq: cutoffHz,
        Q: 0.5,
      });
    });
  }

  /** Tight low cinematic taiko / tactical tom hit. */
  private playCinematicTom(ctx: AudioContext, dest: AudioNode, gain: number): void {
    this.playTone(ctx, dest, {
      type: 'sine',
      freq: 138,
      endFreq: 48,
      gain,
      attack: 0.004,
      duration: 0.28,
    });
    this.playNoise(ctx, dest, {
      gain: gain * 0.32,
      attack: 0.003,
      duration: 0.065,
      filterType: 'lowpass',
      filterFreq: 520,
      filterEndFreq: 160,
    });
  }

  /** Crisp dark tactical rimshot / percussion hit. */
  private playTacticalRim(ctx: AudioContext, dest: AudioNode, gain: number): void {
    this.playNoise(ctx, dest, {
      gain: gain * 0.8,
      attack: 0.003,
      duration: 0.048,
      filterType: 'bandpass',
      filterFreq: 1180,
      filterEndFreq: 680,
      Q: 1.5,
    });
    this.playTone(ctx, dest, {
      type: 'triangle',
      freq: 310,
      endFreq: 160,
      gain: gain * 0.45,
      attack: 0.003,
      duration: 0.055,
    });
  }

  /** Tight restrained tactical 8th/16th shaker tick. */
  private playTacticalTick(ctx: AudioContext, dest: AudioNode, gain: number): void {
    this.playNoise(ctx, dest, {
      gain,
      attack: 0.002,
      duration: 0.026,
      filterType: 'bandpass',
      filterFreq: 3100,
      Q: 1.6,
    });
  }

  /** Sharp, dramatic thriller piano note (clear attack, dark harmonic ring). */
  private playThrillerPiano(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    gain: number,
    durationSec: number,
    delaySec = 0,
  ): void {
    this.playTone(ctx, dest, {
      type: 'triangle',
      freq,
      gain,
      attack: 0.007,
      duration: durationSec,
      delay: delaySec,
      filterFreq: Math.min(3600, freq * 4.5),
      filterEndFreq: Math.max(420, freq * 1.25),
    });
    this.playTone(ctx, dest, {
      type: 'sine',
      freq: freq * 2,
      gain: gain * 0.28,
      attack: 0.005,
      duration: durationSec * 0.42,
      delay: delaySec,
    });
  }

  /** Metallic evidence-discovery glint / clue ping. */
  private playEvidencePing(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    gain: number,
    durationSec: number,
    delaySec = 0,
  ): void {
    this.playTone(ctx, dest, {
      type: 'sine',
      freq,
      gain,
      attack: 0.005,
      duration: durationSec,
      delay: delaySec,
    });
    this.playTone(ctx, dest, {
      type: 'sine',
      freq: freq * 2.76, // Subtle metallic harmonic ratio
      gain: gain * 0.26,
      attack: 0.004,
      duration: durationSec * 0.45,
      delay: delaySec,
    });
  }

  /** Plays a sound effect once per unique key (never poisons keys when muted). */
  playOnce(key: string, id: SoundId): boolean {
    if (this.playedKeys.has(key)) return false;
    const played = this.play(id);
    if (!played) return false;
    this.playedKeys.add(key);
    if (this.playedKeys.size > 160) {
      const oldest = this.playedKeys.values().next().value;
      if (typeof oldest === 'string') {
        this.playedKeys.delete(oldest);
      }
    }
    return true;
  }

  clearKey(key: string): void {
    this.playedKeys.delete(key);
  }

  /** Fire-and-forget tactical sound effect. Safe under mute, autoplay locks, and SSR. */
  play(id: SoundId): boolean {
    if (this.prefs.muted) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    const nowMs = Date.now();
    const cooldown = COOLDOWN_MS[id] ?? 0;
    const last = this.lastPlayedAt.get(id) ?? 0;
    if (cooldown > 0 && nowMs - last < cooldown) return false;

    const ctx = this.ensureGraph();
    const out = this.sfxGain;
    if (!ctx || !out) return false;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (!this.prefs.muted && ctx.state === 'running') {
            this.lastPlayedAt.set(id, Date.now());
            this.synthesize(ctx, out, id);
          }
        })
        .catch(() => {});
      return false;
    }

    this.lastPlayedAt.set(id, nowMs);
    this.synthesize(ctx, out, id);
    return true;
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      type: OscillatorType;
      freq: number;
      endFreq?: number;
      detune?: number;
      gain: number;
      attack?: number;
      release?: number;
      duration: number;
      delay?: number;
      filterFreq?: number;
      filterEndFreq?: number;
      filterType?: BiquadFilterType;
      Q?: number;
    },
  ): void {
    const start = ctx.currentTime + (opts.delay ?? 0);
    const attack = Math.max(0.003, opts.attack ?? 0.008);
    const duration = Math.max(attack + 0.015, opts.duration);
    const end = start + duration;
    const releaseStart = opts.release
      ? Math.max(start + attack, end - opts.release)
      : start + attack;

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(24, opts.freq), start);
    if (opts.detune) {
      osc.detune.setValueAtTime(opts.detune, start);
    }
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.endFreq), end);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), start + attack);
    if (releaseStart > start + attack) {
      env.gain.setValueAtTime(Math.max(0.0002, opts.gain * 0.9), releaseStart);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    let lastNode: AudioNode = osc;
    let filter: BiquadFilterNode | null = null;
    if (opts.filterFreq) {
      filter = ctx.createBiquadFilter();
      filter.type = opts.filterType ?? 'lowpass';
      filter.frequency.setValueAtTime(opts.filterFreq, start);
      filter.Q.setValueAtTime(opts.Q ?? 0.8, start);
      if (opts.filterEndFreq) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(40, opts.filterEndFreq),
          end,
        );
      }
      lastNode.connect(filter);
      lastNode = filter;
    }

    lastNode.connect(env);
    env.connect(dest);

    const cleanup = () => {
      this.activeVoices.delete(stopVoice);
      try {
        osc.disconnect();
        filter?.disconnect();
        env.disconnect();
      } catch {
        // Ignore teardown races.
      }
    };

    const stopVoice = () => {
      try {
        osc.stop();
      } catch {
        // Ignore already-stopped oscillator.
      }
      cleanup();
    };

    this.activeVoices.add(stopVoice);
    osc.onended = cleanup;
    osc.start(start);
    osc.stop(end + 0.03);
  }

  private playNoise(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      gain: number;
      attack?: number;
      duration: number;
      delay?: number;
      filterType?: BiquadFilterType;
      filterFreq: number;
      filterEndFreq?: number;
      Q?: number;
    },
  ): void {
    if (!this.noiseBuffer) return;
    const start = ctx.currentTime + (opts.delay ?? 0);
    const attack = Math.max(0.002, opts.attack ?? 0.005);
    const end = start + Math.max(attack + 0.01, opts.duration);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType ?? 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq, start);
    filter.Q.setValueAtTime(opts.Q ?? 1.0, start);
    if (opts.filterEndFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(60, opts.filterEndFreq),
        end,
      );
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(env);
    env.connect(dest);

    const cleanup = () => {
      this.activeVoices.delete(stopVoice);
      try {
        src.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Ignore teardown races.
      }
    };

    const stopVoice = () => {
      try {
        src.stop();
      } catch {
        // Ignore already-stopped source.
      }
      cleanup();
    };

    this.activeVoices.add(stopVoice);
    src.onended = cleanup;
    src.start(start, Math.random() * 0.45);
    src.stop(end + 0.025);
  }

  private synthesize(ctx: AudioContext, out: AudioNode, id: SoundId): void {
    try {
      switch (id) {
        case 'ui-hover':
          // Crisp short tactical mechanical hover tick.
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 420,
            endFreq: 210,
            gain: 0.095,
            attack: 0.003,
            duration: 0.04,
          });
          this.playNoise(ctx, out, {
            gain: 0.06,
            attack: 0.002,
            duration: 0.02,
            filterType: 'bandpass',
            filterFreq: 1850,
            Q: 1.8,
          });
          break;

        case 'ui-click':
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 260,
            endFreq: 110,
            gain: 0.18,
            attack: 0.003,
            duration: 0.06,
          });
          this.playNoise(ctx, out, {
            gain: 0.11,
            attack: 0.002,
            duration: 0.026,
            filterType: 'bandpass',
            filterFreq: 1500,
            Q: 1.4,
          });
          break;

        case 'classified-open':
          // Noticeable heavy classified dossier slide + brass clasp slam + dark D3 chord.
          this.playNoise(ctx, out, {
            gain: 0.3,
            attack: 0.035,
            duration: 0.3,
            filterType: 'lowpass',
            filterFreq: 380,
            filterEndFreq: 1250,
            Q: 0.9,
          });
          this.playCinematicTom(ctx, out, 0.28);
          this.playDarkStrings(ctx, out, [50, 57, 62], 0.95, 0.13, 920);
          this.playEvidencePing(ctx, out, midiToHz(74), 0.085, 0.9, 0.08);
          break;

        case 'radio-scan':
          // Tactical radio activation click + comm frequency sweep.
          this.playNoise(ctx, out, {
            gain: 0.18,
            attack: 0.003,
            duration: 0.032,
            filterType: 'bandpass',
            filterFreq: 2100,
            Q: 2.2,
          });
          this.playNoise(ctx, out, {
            gain: 0.17,
            attack: 0.025,
            duration: 0.34,
            delay: 0.025,
            filterType: 'bandpass',
            filterFreq: 420,
            filterEndFreq: 2150,
            Q: 2.0,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 659.25, // E5
            endFreq: 440.0, // A4 comm lock
            gain: 0.085,
            attack: 0.03,
            duration: 0.28,
            delay: 0.05,
            filterFreq: 1800,
          });
          break;

        case 'type-tick': {
          // Bold, crisp, satisfying mechanical keyboard keycap click + thock.
          const jitter = 0.92 + Math.random() * 0.16;
          const volJitter = 0.86 + Math.random() * 0.28;
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 245 * jitter,
            endFreq: 96 * jitter,
            gain: 0.22 * volJitter,
            attack: 0.003,
            duration: 0.034,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 1120 * jitter,
            endFreq: 520 * jitter,
            gain: 0.085 * volJitter,
            attack: 0.002,
            duration: 0.014,
          });
          this.playNoise(ctx, out, {
            gain: 0.145 * volJitter,
            attack: 0.002,
            duration: 0.02,
            filterType: 'bandpass',
            filterFreq: 1680 * jitter,
            Q: 1.3,
          });
          break;
        }

        case 'access-granted':
          // Confident tactical lock + sharp D4 -> A4 clearance chord.
          this.playCinematicTom(ctx, out, 0.22);
          this.playThrillerPiano(ctx, out, midiToHz(62), 0.2, 0.65, 0.02);
          this.playThrillerPiano(ctx, out, midiToHz(69), 0.2, 0.85, 0.095);
          this.playEvidencePing(ctx, out, midiToHz(74), 0.09, 0.95, 0.14);
          break;

        case 'player-join':
          // Crisp, warm tactical arrival cue (F4 -> A4).
          this.playThrillerPiano(ctx, out, midiToHz(65), 0.18, 0.52);
          this.playEvidencePing(ctx, out, midiToHz(69), 0.11, 0.8, 0.085);
          break;

        case 'copy-confirm':
          // Crisp double lock tap.
          this.playThrillerPiano(ctx, out, midiToHz(64), 0.14, 0.22);
          this.playThrillerPiano(ctx, out, midiToHz(69), 0.14, 0.34, 0.06);
          break;

        case 'start-investigation':
          // Bold thriller launch hit (taiko + dark brassy fifth swell + metallic ring).
          this.playCinematicTom(ctx, out, 0.42);
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 110,
            endFreq: 46,
            gain: 0.36,
            attack: 0.012,
            duration: 0.95,
          });
          this.playDarkStrings(ctx, out, [50, 57, 62, 65], 1.4, 0.22, 1280);
          this.playEvidencePing(ctx, out, midiToHz(74), 0.12, 1.35, 0.08);
          break;

        case 'leave-room':
          this.playThrillerPiano(ctx, out, midiToHz(57), 0.15, 0.35);
          this.playThrillerPiano(ctx, out, midiToHz(50), 0.15, 0.5, 0.09);
          break;

        case 'phase-role-reveal':
          // IDENTICAL for Culprit, Detective, and Innocent — zero private-role leak!
          // Deep dramatic boom + dark string sting + unresolved suspense tail.
          this.playCinematicTom(ctx, out, 0.44);
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 122,
            endFreq: 44,
            gain: 0.4,
            attack: 0.014,
            duration: 1.15,
          });
          this.playDarkStrings(ctx, out, [50, 53, 57, 64], 1.85, 0.2, 1080);
          this.playEvidencePing(ctx, out, midiToHz(69), 0.1, 1.5, 0.08);
          break;

        case 'phase-incident-reveal':
          // Dramatic evidence-discovery slam + orchestral accent + metallic ping.
          this.playCinematicTom(ctx, out, 0.36);
          this.playNoise(ctx, out, {
            gain: 0.28,
            attack: 0.006,
            duration: 0.2,
            filterType: 'lowpass',
            filterFreq: 1350,
            filterEndFreq: 380,
          });
          this.playDarkStrings(ctx, out, [50, 57, 63], 1.15, 0.18, 1240);
          this.playEvidencePing(ctx, out, midiToHz(81), 0.11, 1.2, 0.05);
          break;

        case 'alibi-submit':
          // Authoritative case stamp confirmation.
          this.playCinematicTom(ctx, out, 0.22);
          this.playThrillerPiano(ctx, out, midiToHz(65), 0.16, 0.42, 0.03);
          this.playThrillerPiano(ctx, out, midiToHz(69), 0.15, 0.6, 0.095);
          break;

        case 'vote-pulse':
          // Punchy rhythmic suspense accent (no buzzing heartbeat).
          this.playCinematicTom(ctx, out, 0.2);
          this.playTacticalRim(ctx, out, 0.11);
          break;

        case 'vote-pulse-urgent':
          // High-urgency deadline accent (stronger final-seconds hit + sharp octave piano).
          this.playCinematicTom(ctx, out, 0.3);
          this.playThrillerPiano(ctx, out, midiToHz(74), 0.14, 0.32, 0.008);
          this.playTacticalRim(ctx, out, 0.17);
          break;

        case 'vote-submit':
          // Decisive precision lock + low confirm tone.
          this.playCinematicTom(ctx, out, 0.3);
          this.playNoise(ctx, out, {
            gain: 0.18,
            attack: 0.003,
            duration: 0.04,
            filterType: 'bandpass',
            filterFreq: 1550,
            Q: 1.5,
          });
          this.playThrillerPiano(ctx, out, midiToHz(62), 0.18, 0.55, 0.045);
          break;

        case 'final-reveal-riser':
          // Cinematic thriller tension riser sweeping into the reveal impact.
          this.playTone(ctx, out, {
            type: 'sawtooth',
            freq: 73.42, // D2
            endFreq: 293.66, // D4
            gain: 0.22,
            attack: 0.48,
            duration: 0.62,
            filterFreq: 220,
            filterEndFreq: 2400,
            Q: 1.4,
          });
          this.playNoise(ctx, out, {
            gain: 0.24,
            attack: 0.44,
            duration: 0.58,
            filterType: 'bandpass',
            filterFreq: 320,
            filterEndFreq: 3200,
            Q: 1.2,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 220,
            endFreq: 440,
            gain: 0.12,
            attack: 0.46,
            duration: 0.6,
          });
          break;

        case 'final-reveal-impact':
          // Powerful prestige-thriller climax boom + orchestral slam + metallic shock.
          this.playCinematicTom(ctx, out, 0.52);
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 132,
            endFreq: 38,
            gain: 0.48,
            attack: 0.012,
            duration: 1.6,
          });
          this.playDarkStrings(ctx, out, [50, 57, 62, 69], 2.1, 0.28, 1520);
          this.playNoise(ctx, out, {
            gain: 0.28,
            attack: 0.008,
            duration: 0.58,
            filterType: 'lowpass',
            filterFreq: 1450,
            filterEndFreq: 180,
          });
          this.playEvidencePing(ctx, out, midiToHz(74), 0.14, 1.85, 0.04);
          break;

        case 'outcome-caught':
          // Strong heroic-noir victory resolution (culprit caught!).
          this.playCinematicTom(ctx, out, 0.36);
          this.playDarkStrings(ctx, out, [50, 57, 62, 66, 74], 2.8, 0.24, 1680);
          this.playThrillerPiano(ctx, out, midiToHz(62), 0.24, 1.4, 0.02); // D4
          this.playThrillerPiano(ctx, out, midiToHz(66), 0.22, 1.5, 0.16); // F#4
          this.playThrillerPiano(ctx, out, midiToHz(69), 0.24, 1.6, 0.3); // A4
          this.playThrillerPiano(ctx, out, midiToHz(74), 0.26, 2.1, 0.44); // D5
          this.playEvidencePing(ctx, out, midiToHz(86), 0.11, 2.2, 0.48);
          break;

        case 'outcome-escaped':
          // Dark unresolved thriller ending (culprit wins — mystery continues!).
          this.playCinematicTom(ctx, out, 0.32);
          this.playDarkStrings(ctx, out, [46, 53, 56, 61], 3.0, 0.22, 820);
          this.playThrillerPiano(ctx, out, midiToHz(65), 0.22, 1.1, 0.04); // F4
          this.playThrillerPiano(ctx, out, midiToHz(64), 0.22, 1.1, 0.32); // E4
          this.playThrillerPiano(ctx, out, midiToHz(61), 0.24, 2.2, 0.62); // C#4 unresolved
          this.playSynthBassPluck(ctx, out, midiToHz(38), 0.34, 1.5); // Deep ominous D2
          break;

        case 'outcome-tie':
          // Dramatic unresolved standoff sting (tied vote).
          this.playCinematicTom(ctx, out, 0.38);
          this.playDarkStrings(ctx, out, [50, 57, 63], 2.7, 0.23, 1140); // D + A + Eb tritone
          this.playThrillerPiano(ctx, out, midiToHz(67), 0.21, 1.35, 0.06); // G4
          this.playEvidencePing(ctx, out, midiToHz(75), 0.14, 2.2, 0.24); // Eb5
          this.playThrillerPiano(ctx, out, midiToHz(62), 0.19, 1.9, 0.56); // D4 hanging
          break;
      }
    } catch {
      // Never propagate audio synthesis errors into gameplay.
    }
  }

  dispose(): void {
    this.stopSequencer();
    this.clearFadeTimers();
    this.stopMusicImmediate();
    this.stopAllVoices();
    this.unbindFirstGestureUnlock();
    if (this.visibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = false;
    }
    if (this.ctx) {
      this.ctx.onstatechange = null;
      try {
        this.sfxGain?.disconnect();
        this.musicBus?.disconnect();
        this.musicDuckGain?.disconnect();
        this.sfxReverbSend?.disconnect();
        this.musicReverbSend?.disconnect();
        this.reverbNode?.disconnect();
        this.masterGain?.disconnect();
        this.compressor?.disconnect();
        void this.ctx.close().catch(() => {});
      } catch {
        // Ignore teardown errors.
      }
      this.ctx = null;
    }
  }
}

export const audioEngine = new NoirAudioEngine();
