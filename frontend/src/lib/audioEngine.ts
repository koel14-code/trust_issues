/**
 * Procedural Web Audio API sound-design engine for TRUST ISSUES.
 *
 * Identity: Hybrid Cinematic Noir + Psychological Thriller (dark D-minor palette).
 * - 100% original synthesized audio (zero CDN requests, zero copyrighted samples, zero deps).
 * - Sound is OFF by default (`muted: true`) for new users; persisted in localStorage.
 * - Never throws on unsupported browsers or autoplay blocks; never delays gameplay.
 * - Strictly client-side (never exposes roles/clues across Realtime or database).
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
  | 'clock-tick'
  | 'vote-tick'
  | 'vote-tick-urgent'
  | 'vote-submit'
  | 'final-reveal-impact'
  | 'outcome-caught'
  | 'outcome-escaped';

export type AmbienceId = 'none' | 'landing' | 'lobby' | 'investigation';

export interface AudioPreferences {
  muted: boolean;
  sfxVolume: number;
  ambienceVolume: number;
}

const STORAGE_KEY = 'trust_issues_audio_prefs_v1';

const DEFAULT_PREFS: AudioPreferences = {
  muted: true, // Sound MUST be OFF by default for new users.
  sfxVolume: 0.72,
  ambienceVolume: 0.22,
};

const COOLDOWN_MS: Partial<Record<SoundId, number>> = {
  'ui-hover': 95,
  'ui-click': 60,
  'type-tick': 65,
  'copy-confirm': 180,
  'player-join': 420,
  'classified-open': 280,
  'radio-scan': 380,
  'access-granted': 350,
  'start-investigation': 500,
  'leave-room': 260,
  'phase-role-reveal': 600,
  'phase-incident-reveal': 600,
  'alibi-submit': 300,
  'clock-tick': 450,
  'vote-tick': 450,
  'vote-tick-urgent': 380,
  'vote-submit': 320,
  'final-reveal-impact': 900,
  'outcome-caught': 1200,
  'outcome-escaped': 1200,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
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
    // Ignore quota / privacy-mode storage errors.
  }
}

interface ActiveAmbience {
  id: Exclude<AmbienceId, 'none'>;
  gain: GainNode;
  stop: () => void;
}

type PrefListener = (prefs: AudioPreferences) => void;

class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeAmbience: ActiveAmbience | null = null;
  private desiredAmbience: AmbienceId = 'none';
  private prefs: AudioPreferences = loadPreferences();
  private lastPlayedAt = new Map<SoundId, number>();
  private playedKeys = new Set<string>();
  private listeners = new Set<PrefListener>();
  private visibilityBound = false;
  private unlockBound = false;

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

  subscribe(listener: PrefListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getPreferences();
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
        if (this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (!this.prefs.muted && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore browser state errors.
    }
  };

  private bindFirstGestureUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlockOnce = () => {
      this.unbindFirstGestureUnlock();
      if (!this.prefs.muted) {
        void this.ensureUnlocked();
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true, once: true });
    window.addEventListener('keydown', unlockOnce, { passive: true, once: true });
    this.pendingUnlockCleanup = () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }

  private pendingUnlockCleanup: (() => void) | null = null;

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
      const sfxGain = ctx.createGain();
      const ambienceBus = ctx.createGain();
      const masterGain = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();

      // Gentle master limiter keeps dramatic impacts punchy without clipping.
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      sfxGain.gain.setValueAtTime(this.prefs.sfxVolume, ctx.currentTime);
      ambienceBus.gain.setValueAtTime(this.prefs.ambienceVolume, ctx.currentTime);
      masterGain.gain.setValueAtTime(this.prefs.muted ? 0 : 0.85, ctx.currentTime);

      // Subtle procedural dark chamber reverb tail (1.4s).
      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = this.buildChamberImpulse(ctx, 1.4, 2.8);
      const reverbSendGain = ctx.createGain();
      reverbSendGain.gain.setValueAtTime(0.28, ctx.currentTime);

      sfxGain.connect(masterGain);
      sfxGain.connect(reverbSendGain);
      reverbSendGain.connect(reverbNode);
      reverbNode.connect(masterGain);

      ambienceBus.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.sfxGain = sfxGain;
      this.ambienceBus = ambienceBus;
      this.masterGain = masterGain;
      this.compressor = compressor;
      this.reverbNode = reverbNode;
      this.reverbSendGain = reverbSendGain;
      this.noiseBuffer = this.buildNoiseBuffer(ctx, 2.0);
      return ctx;
    } catch {
      return null;
    }
  }

  private buildNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-ish weighted noise for natural paper/radio/air textures.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.15));
    }
    return buffer;
  }

  private buildChamberImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const raw = (Math.random() * 2 - 1) * env;
        // One-pole lowpass darkens the tail like concrete/wood walls.
        smooth = smooth * 0.58 + raw * 0.42;
        data[i] = smooth * 0.72;
      }
    }
    return buffer;
  }

  private async ensureUnlocked(): Promise<AudioContext | null> {
    if (this.prefs.muted) return null;
    const ctx = this.ensureGraph();
    if (!ctx) return null;

    if (ctx.state === 'suspended' && typeof document !== 'undefined' && !document.hidden) {
      try {
        await ctx.resume();
      } catch {
        return null;
      }
    }

    if (this.desiredAmbience !== 'none' && (!this.activeAmbience || this.activeAmbience.id !== this.desiredAmbience)) {
      this.startAmbienceInternal(this.desiredAmbience);
    }

    return ctx;
  }

  setMuted(muted: boolean): void {
    if (this.prefs.muted === muted) return;
    this.prefs = { ...this.prefs, muted };
    savePreferences(this.prefs);
    this.emit();

    if (muted) {
      this.unbindFirstGestureUnlock();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.045);
      }
      this.stopAmbienceSmooth();
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.85, now, 0.06);
    void this.ensureUnlocked().then((unlockedCtx) => {
      if (unlockedCtx && !this.prefs.muted) {
        this.play('ui-click');
        if (this.desiredAmbience !== 'none') {
          this.startAmbienceInternal(this.desiredAmbience);
        }
      }
    });
  }

  toggleMute(): void {
    this.setMuted(!this.prefs.muted);
  }

  setSfxVolume(volume: number): void {
    const next = clamp01(volume);
    this.prefs = { ...this.prefs, sfxVolume: next };
    savePreferences(this.prefs);
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(next, this.ctx.currentTime, 0.03);
    }
    this.emit();
  }

  setAmbienceVolume(volume: number): void {
    const next = clamp01(volume);
    this.prefs = { ...this.prefs, ambienceVolume: next };
    savePreferences(this.prefs);
    if (this.ctx && this.ambienceBus) {
      this.ambienceBus.gain.setTargetAtTime(next, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }

  setAmbience(id: AmbienceId): void {
    this.desiredAmbience = id;
    if (id === 'none') {
      this.stopAmbienceSmooth();
      return;
    }
    if (this.prefs.muted) return;
    if (!this.ctx || this.ctx.state !== 'running') {
      this.bindFirstGestureUnlock();
      return;
    }
    this.startAmbienceInternal(id);
  }

  private stopAmbienceSmooth(): void {
    const current = this.activeAmbience;
    if (!current) return;
    this.activeAmbience = null;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      try {
        current.gain.gain.cancelScheduledValues(now);
        current.gain.gain.setTargetAtTime(0.0001, now, 0.16);
      } catch {
        // Ignore teardown errors.
      }
      window.setTimeout(() => current.stop(), 650);
    } else {
      current.stop();
    }
  }

  private startAmbienceInternal(id: Exclude<AmbienceId, 'none'>): void {
    if (this.activeAmbience?.id === id) return;
    this.stopAmbienceSmooth();

    const ctx = this.ctx;
    const bus = this.ambienceBus;
    if (!ctx || !bus || this.prefs.muted) return;

    const now = ctx.currentTime;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(1, now + 0.9);
    env.connect(bus);

    const stopCallbacks: Array<() => void> = [];

    try {
      // Base filtered sub-drone tuned to D1/A1.
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const toneGain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      filter.type = 'lowpass';

      if (id === 'landing') {
        oscA.frequency.setValueAtTime(36.71, now); // D1
        oscB.frequency.setValueAtTime(55.0, now); // A1
        filter.frequency.setValueAtTime(145, now);
        filter.Q.setValueAtTime(1.1, now);
        lfo.frequency.setValueAtTime(0.08, now);
        lfoGain.gain.setValueAtTime(38, now);
        toneGain.gain.setValueAtTime(0.28, now);
      } else if (id === 'lobby') {
        oscA.frequency.setValueAtTime(36.71, now); // D1
        oscB.frequency.setValueAtTime(43.65, now); // F1
        filter.frequency.setValueAtTime(125, now);
        filter.Q.setValueAtTime(0.9, now);
        lfo.frequency.setValueAtTime(0.06, now);
        lfoGain.gain.setValueAtTime(24, now);
        toneGain.gain.setValueAtTime(0.24, now);
      } else {
        // Investigation: subtle beating minor-second tension (D1 + Eb1 quiet layer).
        oscA.frequency.setValueAtTime(36.71, now);
        oscB.frequency.setValueAtTime(38.89, now);
        filter.frequency.setValueAtTime(155, now);
        filter.Q.setValueAtTime(1.6, now);
        lfo.frequency.setValueAtTime(0.11, now);
        lfoGain.gain.setValueAtTime(46, now);
        toneGain.gain.setValueAtTime(0.22, now);
      }

      oscA.connect(filter);
      oscB.connect(filter);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      filter.connect(toneGain);
      toneGain.connect(env);

      oscA.start(now);
      oscB.start(now);
      lfo.start(now);
      stopCallbacks.push(() => {
        try {
          oscA.stop();
          oscB.stop();
          lfo.stop();
          oscA.disconnect();
          oscB.disconnect();
          lfo.disconnect();
          lfoGain.disconnect();
          filter.disconnect();
          toneGain.disconnect();
        } catch {
          // Ignore double-stop.
        }
      });

      // Soft analog room air bed from cached pink-ish noise buffer.
      if (this.noiseBuffer) {
        const air = ctx.createBufferSource();
        air.buffer = this.noiseBuffer;
        air.loop = true;

        const airFilter = ctx.createBiquadFilter();
        airFilter.type = 'bandpass';
        airFilter.frequency.setValueAtTime(id === 'investigation' ? 520 : 320, now);
        airFilter.Q.setValueAtTime(0.75, now);

        const airGain = ctx.createGain();
        airGain.gain.setValueAtTime(id === 'investigation' ? 0.085 : 0.055, now);

        air.connect(airFilter);
        airFilter.connect(airGain);
        airGain.connect(env);
        air.start(now);

        stopCallbacks.push(() => {
          try {
            air.stop();
            air.disconnect();
            airFilter.disconnect();
            airGain.disconnect();
          } catch {
            // Ignore double-stop.
          }
        });
      }
    } catch {
      env.disconnect();
      return;
    }

    this.activeAmbience = {
      id,
      gain: env,
      stop: () => {
        stopCallbacks.forEach((fn) => fn());
        try {
          env.disconnect();
        } catch {
          // Ignore disconnect errors.
        }
      },
    };
  }

  /**
   * Plays a sound effect once per unique key (e.g., round+phase or scene handoff).
   * Prevents duplicates from React StrictMode, polling + Realtime overlap, and redirects.
   */
  playOnce(key: string, id: SoundId): void {
    if (this.playedKeys.has(key)) return;
    this.playedKeys.add(key);
    // Keep memory bounded across long sessions.
    if (this.playedKeys.size > 160) {
      const oldest = this.playedKeys.values().next().value;
      if (typeof oldest === 'string') {
        this.playedKeys.delete(oldest);
      }
    }
    this.play(id);
  }

  /** Clears a previously fired once-key (e.g., when closing Create Room so reopening plays again). */
  clearKey(key: string): void {
    this.playedKeys.delete(key);
  }

  /** Fire-and-forget sound playback. Safe under mute, autoplay locks, and unsupported browsers. */
  play(id: SoundId): void {
    if (this.prefs.muted) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const nowMs = Date.now();
    const cooldown = COOLDOWN_MS[id] ?? 0;
    const last = this.lastPlayedAt.get(id) ?? 0;
    if (cooldown > 0 && nowMs - last < cooldown) return;
    this.lastPlayedAt.set(id, nowMs);

    const ctx = this.ensureGraph();
    const out = this.sfxGain;
    if (!ctx || !out) return;

    if (ctx.state === 'suspended') {
      // Attempt gentle resume inside gesture; never block caller.
      void ctx
        .resume()
        .then(() => {
          if (!this.prefs.muted && ctx.state === 'running') {
            this.synthesize(ctx, out, id);
          }
        })
        .catch(() => {});
      return;
    }

    this.synthesize(ctx, out, id);
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      type: OscillatorType;
      freq: number;
      endFreq?: number;
      gain: number;
      attack?: number;
      duration: number;
      delay?: number;
      filterFreq?: number;
      filterEndFreq?: number;
      filterType?: BiquadFilterType;
      Q?: number;
    },
  ): void {
    const start = ctx.currentTime + (opts.delay ?? 0);
    const attack = Math.max(0.002, opts.attack ?? 0.008);
    const end = start + Math.max(attack + 0.01, opts.duration);

    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(20, opts.freq), start);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), end);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.gain), start + attack);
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
          Math.max(30, opts.filterEndFreq),
          end,
        );
      }
      lastNode.connect(filter);
      lastNode = filter;
    }

    lastNode.connect(env);
    env.connect(dest);

    osc.onended = () => {
      try {
        osc.disconnect();
        filter?.disconnect();
        env.disconnect();
      } catch {
        // Ignore teardown races.
      }
    };
    osc.start(start);
    osc.stop(end + 0.02);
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
      offset?: number;
    },
  ): void {
    if (!this.noiseBuffer) return;
    const start = ctx.currentTime + (opts.delay ?? 0);
    const attack = Math.max(0.002, opts.attack ?? 0.006);
    const end = start + Math.max(attack + 0.01, opts.duration);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(opts.filterFreq, start);
    filter.Q.setValueAtTime(opts.Q ?? 1.2, start);
    if (opts.filterEndFreq) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.filterEndFreq),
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

    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Ignore teardown races.
      }
    };

    const offset = opts.offset ?? Math.random() * 0.8;
    src.start(start, offset);
    src.stop(end + 0.02);
  }

  private synthesize(ctx: AudioContext, out: AudioNode, id: SoundId): void {
    try {
      switch (id) {
        case 'ui-hover':
          this.playNoise(ctx, out, {
            gain: 0.06,
            duration: 0.038,
            filterType: 'bandpass',
            filterFreq: 1900,
            Q: 3.2,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 210,
            endFreq: 135,
            gain: 0.04,
            duration: 0.045,
          });
          break;

        case 'ui-click':
          this.playNoise(ctx, out, {
            gain: 0.14,
            duration: 0.035,
            filterType: 'bandpass',
            filterFreq: 1450,
            Q: 2.2,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 185,
            endFreq: 90,
            gain: 0.12,
            duration: 0.065,
          });
          break;

        case 'classified-open':
          // Soft heavy folder slide + damped metallic latch click.
          this.playNoise(ctx, out, {
            gain: 0.22,
            attack: 0.04,
            duration: 0.28,
            filterType: 'bandpass',
            filterFreq: 420,
            filterEndFreq: 1400,
            Q: 1.0,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 120,
            endFreq: 68,
            gain: 0.16,
            duration: 0.22,
            delay: 0.04,
            filterFreq: 460,
          });
          this.playNoise(ctx, out, {
            gain: 0.13,
            duration: 0.045,
            delay: 0.14,
            filterType: 'bandpass',
            filterFreq: 2100,
            Q: 2.8,
          });
          break;

        case 'radio-scan':
          // Analog radio-frequency tuning sweep with subtle carrier hum.
          this.playNoise(ctx, out, {
            gain: 0.16,
            attack: 0.03,
            duration: 0.34,
            filterType: 'bandpass',
            filterFreq: 280,
            filterEndFreq: 2600,
            Q: 3.4,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 620,
            endFreq: 310,
            gain: 0.045,
            attack: 0.04,
            duration: 0.28,
            delay: 0.03,
          });
          break;

        case 'type-tick': {
          const jitter = 0.96 + Math.random() * 0.08;
          this.playNoise(ctx, out, {
            gain: 0.09,
            duration: 0.026,
            filterType: 'bandpass',
            filterFreq: 1850 * jitter,
            Q: 3.0,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 165 * jitter,
            endFreq: 85 * jitter,
            gain: 0.055,
            duration: 0.03,
          });
          break;
        }

        case 'access-granted':
          // Restrained mechanical latch + crisp D4 -> A4 clearance tone.
          this.playNoise(ctx, out, {
            gain: 0.14,
            duration: 0.045,
            filterType: 'bandpass',
            filterFreq: 1700,
            Q: 2.4,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 293.66, // D4
            gain: 0.14,
            attack: 0.008,
            duration: 0.22,
            filterFreq: 1200,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 440.0, // A4
            gain: 0.12,
            attack: 0.01,
            duration: 0.34,
            delay: 0.08,
          });
          break;

        case 'player-join':
          // Soft warm low-mid arrival cue (F3 -> A3).
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 174.61, // F3
            gain: 0.13,
            attack: 0.015,
            duration: 0.24,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 220.0, // A3
            gain: 0.11,
            attack: 0.015,
            duration: 0.34,
            delay: 0.085,
          });
          break;

        case 'copy-confirm':
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 329.63,
            gain: 0.09,
            duration: 0.08,
            filterFreq: 1400,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 440.0,
            gain: 0.08,
            duration: 0.12,
            delay: 0.055,
            filterFreq: 1400,
          });
          break;

        case 'start-investigation':
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 92.5,
            endFreq: 41.2,
            gain: 0.34,
            attack: 0.015,
            duration: 0.65,
          });
          this.playTone(ctx, out, {
            type: 'sawtooth',
            freq: 73.42, // D2
            gain: 0.11,
            attack: 0.04,
            duration: 0.58,
            filterFreq: 260,
            filterEndFreq: 680,
          });
          this.playNoise(ctx, out, {
            gain: 0.14,
            attack: 0.02,
            duration: 0.26,
            filterType: 'lowpass',
            filterFreq: 750,
          });
          break;

        case 'leave-room':
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 220,
            endFreq: 130,
            gain: 0.12,
            duration: 0.24,
          });
          this.playNoise(ctx, out, {
            gain: 0.09,
            duration: 0.05,
            filterType: 'bandpass',
            filterFreq: 950,
            Q: 1.8,
          });
          break;

        case 'phase-role-reveal':
          // IDENTICAL across Culprit, Detective, and Innocent — zero private-role leak.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 108,
            endFreq: 36.71, // D1
            gain: 0.38,
            attack: 0.016,
            duration: 0.92,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 73.42, // D2
            gain: 0.16,
            attack: 0.02,
            duration: 0.72,
            filterFreq: 280,
            filterEndFreq: 95,
          });
          this.playNoise(ctx, out, {
            gain: 0.14,
            attack: 0.01,
            duration: 0.32,
            filterType: 'lowpass',
            filterFreq: 540,
            filterEndFreq: 140,
          });
          break;

        case 'phase-incident-reveal':
          // Heavy evidence dossier slap + crisp paper brush.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 135,
            endFreq: 52,
            gain: 0.28,
            attack: 0.005,
            duration: 0.22,
          });
          this.playNoise(ctx, out, {
            gain: 0.26,
            attack: 0.006,
            duration: 0.14,
            filterType: 'bandpass',
            filterFreq: 980,
            filterEndFreq: 420,
            Q: 0.9,
          });
          this.playNoise(ctx, out, {
            gain: 0.12,
            attack: 0.015,
            duration: 0.24,
            delay: 0.06,
            filterType: 'bandpass',
            filterFreq: 2200,
            filterEndFreq: 1100,
            Q: 1.4,
          });
          break;

        case 'alibi-submit':
          // Authoritative stamp/lock confirmation.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 155,
            endFreq: 76,
            gain: 0.22,
            duration: 0.15,
          });
          this.playNoise(ctx, out, {
            gain: 0.15,
            duration: 0.05,
            filterType: 'bandpass',
            filterFreq: 1650,
            Q: 2.0,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 349.23, // F4
            gain: 0.09,
            duration: 0.18,
            delay: 0.06,
            filterFreq: 1200,
          });
          break;

        case 'clock-tick':
          // Quiet restrained clockwork escapement tick.
          this.playNoise(ctx, out, {
            gain: 0.085,
            duration: 0.022,
            filterType: 'bandpass',
            filterFreq: 2500,
            Q: 4.5,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 520,
            endFreq: 310,
            gain: 0.028,
            duration: 0.028,
          });
          break;

        case 'vote-tick':
          // Tense muffled pulse.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 82,
            endFreq: 48,
            gain: 0.16,
            duration: 0.14,
          });
          this.playNoise(ctx, out, {
            gain: 0.075,
            duration: 0.025,
            filterType: 'bandpass',
            filterFreq: 2100,
            Q: 4.0,
          });
          break;

        case 'vote-tick-urgent':
          // Closer, tighter double-pulse near voting deadline.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 104,
            endFreq: 56,
            gain: 0.24,
            duration: 0.13,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 118,
            endFreq: 60,
            gain: 0.16,
            duration: 0.11,
            delay: 0.16,
          });
          this.playNoise(ctx, out, {
            gain: 0.11,
            duration: 0.028,
            filterType: 'bandpass',
            filterFreq: 2650,
            Q: 4.2,
          });
          break;

        case 'vote-submit':
          // Crisp mechanical chamber lock bolt.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 170,
            endFreq: 66,
            gain: 0.26,
            duration: 0.17,
          });
          this.playNoise(ctx, out, {
            gain: 0.2,
            duration: 0.04,
            filterType: 'bandpass',
            filterFreq: 1800,
            Q: 2.5,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 293.66, // D4
            gain: 0.11,
            duration: 0.16,
            delay: 0.055,
            filterFreq: 1000,
          });
          break;

        case 'final-reveal-impact':
          // Highest-priority prestige cinema braam + sub-bass drop.
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 120,
            endFreq: 34.65,
            gain: 0.44,
            attack: 0.012,
            duration: 1.45,
          });
          this.playTone(ctx, out, {
            type: 'sawtooth',
            freq: 73.42, // D2
            endFreq: 71.0,
            gain: 0.16,
            attack: 0.045,
            duration: 1.35,
            filterFreq: 190,
            filterEndFreq: 760,
            Q: 1.1,
          });
          this.playTone(ctx, out, {
            type: 'sawtooth',
            freq: 110.0, // A2 fifth layer
            gain: 0.11,
            attack: 0.06,
            duration: 1.25,
            filterFreq: 240,
            filterEndFreq: 620,
            Q: 0.9,
          });
          this.playNoise(ctx, out, {
            gain: 0.24,
            attack: 0.008,
            duration: 0.46,
            filterType: 'lowpass',
            filterFreq: 860,
            filterEndFreq: 160,
          });
          break;

        case 'outcome-caught':
          // Resolved, dignified noir-victory chord (D major Picardy swell).
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 146.83, // D3
            gain: 0.18,
            attack: 0.06,
            duration: 1.55,
            filterFreq: 900,
            filterEndFreq: 520,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 220.0, // A3
            gain: 0.15,
            attack: 0.09,
            duration: 1.5,
            delay: 0.08,
            filterFreq: 1150,
            filterEndFreq: 680,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 293.66, // D4
            gain: 0.14,
            attack: 0.1,
            duration: 1.6,
            delay: 0.16,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 369.99, // F#4 warm triumph resolution
            gain: 0.13,
            attack: 0.14,
            duration: 1.65,
            delay: 0.24,
          });
          break;

        case 'outcome-escaped':
          // Darker descending psychological-thriller sting (F3 -> E3 -> Eb3/D3).
          this.playTone(ctx, out, {
            type: 'sawtooth',
            freq: 174.61, // F3
            endFreq: 155.56, // Eb3
            gain: 0.11,
            attack: 0.07,
            duration: 1.15,
            filterFreq: 560,
            filterEndFreq: 210,
            Q: 1.4,
          });
          this.playTone(ctx, out, {
            type: 'triangle',
            freq: 116.54, // Bb2
            endFreq: 73.42, // D2
            gain: 0.16,
            attack: 0.09,
            duration: 1.5,
            delay: 0.18,
            filterFreq: 420,
            filterEndFreq: 140,
          });
          this.playTone(ctx, out, {
            type: 'sine',
            freq: 69.3, // C#2 sinister low tension
            endFreq: 36.71, // D1 sink
            gain: 0.26,
            attack: 0.05,
            duration: 1.75,
            delay: 0.1,
          });
          break;
      }
    } catch {
      // Never propagate audio synthesis errors into gameplay.
    }
  }

  dispose(): void {
    this.stopAmbienceSmooth();
    this.unbindFirstGestureUnlock();
    if (this.visibilityBound && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityBound = false;
    }
    if (this.ctx) {
      try {
        this.sfxGain?.disconnect();
        this.ambienceBus?.disconnect();
        this.reverbSendGain?.disconnect();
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
