import { BGM_MUTE_KEY, MUTE_KEY, SFX_MUTE_KEY, type TowerId } from './types.ts';

declare const __AVAILABLE_AUDIO_FILES__: string[] | undefined;

export type MusicMode = 'menu' | 'combat' | 'boss';

export const FALLBACK_BGM_URL = './assets/audio/sector_bgm.mp3';
export const MUSIC_BASE_VOLUME = 0.22;
export const MUSIC_PAUSE_DUCK_MUL = 0.4;
export const MUSIC_CROSSFADE_MS = 600;

export function getMusicTrackUrl(mode: MusicMode, trackVariant = 0): string {
  if (mode === 'menu') return './assets/audio/bgm_menu.mp3';
  if (mode === 'boss') return './assets/audio/bgm_boss.mp3';
  return Math.abs(Math.floor(trackVariant)) % 2 === 1
    ? './assets/audio/bgm_combat_2.mp3'
    : './assets/audio/bgm_combat_1.mp3';
}

export function resolveMusicTrackUrl(
  mode: MusicMode,
  trackVariant = 0,
  availableFiles: readonly string[] | null = typeof __AVAILABLE_AUDIO_FILES__ !== 'undefined'
    ? __AVAILABLE_AUDIO_FILES__
    : null,
  failedUrls?: ReadonlySet<string>
): string {
  const desired = getMusicTrackUrl(mode, trackVariant);
  if (failedUrls?.has(desired)) return FALLBACK_BGM_URL;
  if (availableFiles !== null) {
    const filename = desired.split('/').pop() ?? '';
    if (!availableFiles.includes(filename)) {
      return FALLBACK_BGM_URL;
    }
  }
  return desired;
}

export function computeTargetMusicVolume(
  paused: boolean,
  baseVolume = MUSIC_BASE_VOLUME
): number {
  return paused ? +(baseVolume * MUSIC_PAUSE_DUCK_MUL).toFixed(4) : baseVolume;
}

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export const SFX_MAX_VOICES = 20;
export const SFX_PITCH_JITTER = 0.065;
export const SFX_MASTER_GAIN = 0.9;

export const SFX_COOLDOWNS_MS: Readonly<Record<string, number>> = {
  'shot:gatling': 45,
  'shot:laser': 45,
  'shot:ion_beam': 45,
  'shot:flak_storm': 55,
  'shot:plasma': 55,
  'shot:cryo': 55,
  'shot:frost_shard': 55,
  'shot:acid_mist': 60,
  'shot:tesla_coil': 55,
  'shot:sam': 60,
  'shot:sky_shield': 65,
  'shot:gravity_well': 65,
  'shot:mortar': 85,
  'shot:napalm_siege': 90,
  'shot:railgun': 85,
  'shot:orbital_strike': 110,
  enemyDie: 80,
  enemyDieHeavy: 100,
  armorBreak: 95,
  shieldBreak: 90,
  dropPod: 120,
  debrisClear: 100,
  bossPhase2: 120,
  phaseShift: 120,
  bileCloud: 140,
  burrow: 160,
  chronoRewind: 180,
};

function getNowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function jitterPitch(spread = SFX_PITCH_JITTER): number {
  return 1 + (Math.random() * 2 - 1) * spread;
}

export function createAudioController() {
  let bgmMuted = false;
  let sfxMuted = false;
  try {
    const legacy = localStorage.getItem(MUTE_KEY);
    const savedBgm = localStorage.getItem(BGM_MUTE_KEY);
    const savedSfx = localStorage.getItem(SFX_MUTE_KEY);
    bgmMuted = savedBgm !== null ? savedBgm === '1' : legacy === '1';
    sfxMuted = savedSfx !== null ? savedSfx === '1' : legacy === '1';
  } catch (_err) {
    bgmMuted = false;
    sfxMuted = false;
  }

  const availableFiles: readonly string[] | null =
    typeof __AVAILABLE_AUDIO_FILES__ !== 'undefined' ? __AVAILABLE_AUDIO_FILES__ : null;
  const tracks = new Map<string, HTMLAudioElement>();
  const failedUrls = new Set<string>();
  const fadingOut = new Map<HTMLAudioElement, number>();
  const lastEventAt = new Map<string, number>();

  const audioState: {
    ctx: AudioContext | null;
    sfxBus: AudioNode | null;
    noiseBuffer: AudioBuffer | null;
    activeVoices: number;
    bgmMuted: boolean;
    sfxMuted: boolean;
    adMuted: boolean;
    unlocked: boolean;
    musicMode: MusicMode;
    musicVariant: number;
    musicPaused: boolean;
    activeUrl: string | null;
    activeTrack: HTMLAudioElement | null;
    fadeRafId: number | null;
    fadeIntervalId: ReturnType<typeof setInterval> | null;
  } = {
    ctx: null,
    sfxBus: null,
    noiseBuffer: null,
    activeVoices: 0,
    bgmMuted,
    sfxMuted,
    adMuted: false,
    unlocked: false,
    musicMode: 'menu',
    musicVariant: 0,
    musicPaused: false,
    activeUrl: null,
    activeTrack: null,
    fadeRafId: null,
    fadeIntervalId: null,
  };

  function cancelFade(): void {
    if (audioState.fadeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(audioState.fadeRafId);
      audioState.fadeRafId = null;
    }
    if (audioState.fadeIntervalId !== null) {
      clearInterval(audioState.fadeIntervalId);
      audioState.fadeIntervalId = null;
    }
  }

  function pauseFadingTracks(): void {
    for (const el of fadingOut.keys()) {
      el.pause();
      el.volume = 0;
    }
    fadingOut.clear();
  }

  function getOrCreateTrack(url: string): HTMLAudioElement {
    const cached = tracks.get(url);
    if (cached) return cached;
    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.volume = 0;
    el.addEventListener('error', () => {
      failedUrls.add(url);
      if (url !== FALLBACK_BGM_URL && audioState.activeUrl === url) {
        el.pause();
        el.volume = 0;
        const fallbackEl = getOrCreateTrack(FALLBACK_BGM_URL);
        audioState.activeUrl = FALLBACK_BGM_URL;
        audioState.activeTrack = fallbackEl;
        if (audioState.unlocked && !audioState.bgmMuted && !audioState.adMuted) {
          fallbackEl.volume = computeTargetMusicVolume(audioState.musicPaused);
          fallbackEl.play().catch(() => {});
        }
      }
    });
    el.src = url;
    tracks.set(url, el);
    return el;
  }

  function runCrossfade(targetTrack: HTMLAudioElement, targetVol: number): void {
    cancelFade();
    const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const startInVol = Math.max(0, Math.min(1, targetTrack.volume));

    const tick = (): boolean => {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const t = Math.min(1, Math.max(0, (nowMs - startMs) / MUSIC_CROSSFADE_MS));
      targetTrack.volume = Math.max(0, Math.min(1, startInVol + (targetVol - startInVol) * t));
      for (const [el, fromVol] of fadingOut.entries()) {
        el.volume = Math.max(0, Math.min(1, fromVol * (1 - t)));
        if (t >= 1) {
          el.pause();
          el.volume = 0;
          fadingOut.delete(el);
        }
      }
      return t >= 1;
    };

    if (typeof requestAnimationFrame === 'function') {
      const step = (): void => {
        if (tick()) {
          audioState.fadeRafId = null;
          return;
        }
        audioState.fadeRafId = requestAnimationFrame(step);
      };
      audioState.fadeRafId = requestAnimationFrame(step);
    } else {
      audioState.fadeIntervalId = setInterval(() => {
        if (tick()) cancelFade();
      }, 30);
    }
  }

  function applyMusicState(crossfade: boolean): void {
    if (typeof Audio === 'undefined') return;
    const nextUrl = resolveMusicTrackUrl(
      audioState.musicMode,
      audioState.musicVariant,
      availableFiles,
      failedUrls
    );
    const targetVol = computeTargetMusicVolume(audioState.musicPaused);

    if (audioState.activeUrl !== nextUrl) {
      const prevTrack = audioState.activeTrack;
      const nextTrack = getOrCreateTrack(nextUrl);
      audioState.activeUrl = nextUrl;
      audioState.activeTrack = nextTrack;

      if (!audioState.unlocked || audioState.bgmMuted || audioState.adMuted) {
        cancelFade();
        pauseFadingTracks();
        if (prevTrack && prevTrack !== nextTrack) {
          prevTrack.pause();
          prevTrack.volume = 0;
        }
        nextTrack.pause();
        nextTrack.volume = 0;
        return;
      }

      if (prevTrack && prevTrack !== nextTrack) {
        if (crossfade && !prevTrack.paused) {
          fadingOut.set(prevTrack, prevTrack.volume);
        } else {
          prevTrack.pause();
          prevTrack.volume = 0;
        }
      }
      fadingOut.delete(nextTrack);
      nextTrack.volume = crossfade && prevTrack && prevTrack !== nextTrack ? 0 : targetVol;
      nextTrack.play().catch(() => {});
      if (crossfade && prevTrack && prevTrack !== nextTrack) {
        runCrossfade(nextTrack, targetVol);
      } else {
        cancelFade();
        pauseFadingTracks();
      }
      return;
    }

    const active = audioState.activeTrack;
    if (!active) return;

    if (audioState.bgmMuted || audioState.adMuted) {
      cancelFade();
      pauseFadingTracks();
      active.pause();
      return;
    }

    if (!audioState.unlocked) return;

    if (active.paused) {
      active.volume = targetVol;
      active.play().catch(() => {});
    } else if (Math.abs(active.volume - targetVol) > 0.005) {
      runCrossfade(active, targetVol);
    }
  }

  function syncBgm(): void {
    applyMusicState(false);
  }

  function ensureSfxBus(ctx: AudioContext): AudioNode {
    if (audioState.sfxBus) return audioState.sfxBus;
    try {
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(SFX_MASTER_GAIN, ctx.currentTime);
      if (typeof ctx.createDynamicsCompressor === 'function') {
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-12, ctx.currentTime);
        limiter.knee.setValueAtTime(18, ctx.currentTime);
        limiter.ratio.setValueAtTime(12, ctx.currentTime);
        limiter.attack.setValueAtTime(0.003, ctx.currentTime);
        limiter.release.setValueAtTime(0.15, ctx.currentTime);
        masterGain.connect(limiter);
        limiter.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }
      audioState.sfxBus = masterGain;
      return masterGain;
    } catch (_err) {
      return ctx.destination;
    }
  }

  function ensureNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (audioState.noiseBuffer) return audioState.noiseBuffer;
    if (typeof ctx.createBuffer !== 'function') return null;
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * 0.5));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      audioState.noiseBuffer = buffer;
      return buffer;
    } catch (_err) {
      return null;
    }
  }

  function ensureCtx(): AudioContext | null {
    try {
      if (!audioState.ctx) {
        if (typeof window === 'undefined') return null;
        const Ctx = window.AudioContext || (window as AudioWindow).webkitAudioContext;
        if (!Ctx) return null;
        audioState.ctx = new Ctx();
        audioState.sfxBus = null;
        audioState.noiseBuffer = null;
      }
      if (audioState.ctx.state === 'suspended' && !audioState.adMuted) {
        audioState.ctx.resume().catch(() => {});
      }
      syncBgm();
      return audioState.ctx;
    } catch (_err) {
      return null;
    }
  }

  function allowEvent(eventKey: string, cooldownMs?: number): boolean {
    const cd = cooldownMs ?? SFX_COOLDOWNS_MS[eventKey];
    if (!cd || cd <= 0) return true;
    const nowMs = getNowMs();
    const prev = lastEventAt.get(eventKey);
    if (prev !== undefined && nowMs - prev < cd) return false;
    lastEventAt.set(eventKey, nowMs);
    return true;
  }

  function acquireVoice(source: AudioScheduledSourceNode, durSec: number): void {
    audioState.activeVoices += 1;
    let released = false;
    const release = (): void => {
      if (released) return;
      released = true;
      audioState.activeVoices = Math.max(0, audioState.activeVoices - 1);
    };
    try {
      source.onended = release;
    } catch (_err) {
      // Ignore mock nodes without onended
    }
    setTimeout(release, Math.max(30, Math.ceil((durSec + 0.04) * 1000)));
  }

  function playTone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.05,
    slideFreq?: number,
    delaySec = 0
  ): void {
    if (audioState.sfxMuted || audioState.adMuted) return;
    if (audioState.activeVoices >= SFX_MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const startAt = ctx.currentTime + Math.max(0, delaySec);
      const bus = ensureSfxBus(ctx);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), startAt);
      if (slideFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), startAt + dur);
      }
      gain.gain.setValueAtTime(Math.max(0.0001, gainVal), startAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      osc.connect(gain);
      gain.connect(bus);
      acquireVoice(osc, delaySec + dur);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.01);
    } catch (_err) {
      // Ignore
    }
  }

  function playNoise(
    dur: number,
    gainVal: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    filterEndFreq?: number,
    q = 1.0,
    delaySec = 0
  ): void {
    if (audioState.sfxMuted || audioState.adMuted) return;
    if (audioState.activeVoices >= SFX_MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const buffer = ensureNoiseBuffer(ctx);
    if (!buffer || typeof ctx.createBufferSource !== 'function') return;
    try {
      const startAt = ctx.currentTime + Math.max(0, delaySec);
      const bus = ensureSfxBus(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.0001, gainVal), startAt);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(Math.max(40, filterFreq), startAt);
        if (filterEndFreq !== undefined) {
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(40, filterEndFreq),
            startAt + dur
          );
        }
        filter.Q.setValueAtTime(q, startAt);
        src.connect(filter);
        filter.connect(gain);
      } else {
        src.connect(gain);
      }
      gain.connect(bus);
      acquireVoice(src, delaySec + dur);
      src.start(startAt);
      src.stop(startAt + dur + 0.01);
    } catch (_err) {
      // Ignore
    }
  }

  function persistAudio(): void {
    try {
      localStorage.setItem(BGM_MUTE_KEY, audioState.bgmMuted ? '1' : '0');
      localStorage.setItem(SFX_MUTE_KEY, audioState.sfxMuted ? '1' : '0');
      localStorage.setItem(MUTE_KEY, audioState.bgmMuted && audioState.sfxMuted ? '1' : '0');
    } catch (_err) {
      // Ignore
    }
  }

  return {
    get bgmMuted(): boolean {
      return audioState.bgmMuted;
    },
    get sfxMuted(): boolean {
      return audioState.sfxMuted;
    },
    get muted(): boolean {
      return audioState.bgmMuted && audioState.sfxMuted;
    },
    get adMuted(): boolean {
      return audioState.adMuted;
    },
    get musicMode(): MusicMode {
      return audioState.musicMode;
    },
    get currentTrackUrl(): string {
      return (
        audioState.activeUrl ??
        resolveMusicTrackUrl(
          audioState.musicMode,
          audioState.musicVariant,
          availableFiles,
          failedUrls
        )
      );
    },
    get musicPaused(): boolean {
      return audioState.musicPaused;
    },
    unlock(): void {
      audioState.unlocked = true;
      ensureCtx();
    },
    setMusicMode(mode: MusicMode, trackVariant = 0): void {
      if (audioState.musicMode === mode && audioState.musicVariant === trackVariant) {
        return;
      }
      audioState.musicMode = mode;
      audioState.musicVariant = trackVariant;
      applyMusicState(true);
    },
    setMusicPaused(paused: boolean): void {
      if (audioState.musicPaused === paused) return;
      audioState.musicPaused = paused;
      applyMusicState(true);
    },
    setAdMuted(muted: boolean): void {
      if (audioState.adMuted === muted) return;
      audioState.adMuted = muted;
      if (muted) {
        cancelFade();
        pauseFadingTracks();
        for (const el of tracks.values()) {
          el.pause();
        }
        if (audioState.ctx && audioState.ctx.state === 'running') {
          audioState.ctx.suspend().catch(() => {});
        }
      } else {
        if (!audioState.sfxMuted && audioState.ctx && audioState.ctx.state === 'suspended') {
          audioState.ctx.resume().catch(() => {});
        }
        syncBgm();
      }
    },
    toggleBgm(): boolean {
      audioState.bgmMuted = !audioState.bgmMuted;
      persistAudio();
      syncBgm();
      return audioState.bgmMuted;
    },
    toggleSfx(): boolean {
      audioState.sfxMuted = !audioState.sfxMuted;
      persistAudio();
      return audioState.sfxMuted;
    },
    toggleMute(): boolean {
      const next = !(audioState.bgmMuted && audioState.sfxMuted);
      audioState.bgmMuted = next;
      audioState.sfxMuted = next;
      persistAudio();
      syncBgm();
      return next;
    },
    sfxPlace(): void {
      playTone(250, 0.08, 'square', 0.04, 165);
    },
    sfxSalvage(): void {
      playTone(190, 0.09, 'sawtooth', 0.04, 110);
      playTone(320, 0.06, 'triangle', 0.025, 220, 0.04);
    },
    sfxSell(): void {
      playTone(587, 0.07, 'triangle', 0.05, 784);
      playTone(880, 0.11, 'sine', 0.055, 1175, 0.055);
    },
    sfxEmp(): void {
      playTone(680, 0.24, 'sawtooth', 0.07, 90);
      playTone(240, 0.28, 'sine', 0.06, 55, 0.08);
    },
    sfxOverclock(): void {
      playTone(320, 0.12, 'sawtooth', 0.055, 640);
      playTone(520, 0.16, 'triangle', 0.055, 920, 0.065);
    },
    sfxSupplyDrop(): void {
      playTone(460, 0.09, 'triangle', 0.05, 220);
      playTone(698, 0.08, 'sine', 0.05, 880, 0.085);
      playTone(1046, 0.14, 'sine', 0.05, 1318, 0.15);
    },
    sfxAegis(): void {
      playTone(220, 0.22, 'sine', 0.06, 440);
      playTone(330, 0.28, 'triangle', 0.05, 554, 0.07);
    },
    sfxBossPhase2(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('bossPhase2')) return;
      playTone(135, 0.34, 'sawtooth', 0.075, 58);
      playTone(480, 0.18, 'square', 0.045, 140, 0.09);
      playTone(98, 0.32, 'sawtooth', 0.06, 48, 0.21);
      playNoise(0.26, 0.035, 'lowpass', 520, 140, 0.9, 0.02);
    },
    sfxPhaseShift(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('phaseShift')) return;
      const j = jitterPitch(0.06);
      playTone(520 * j, 0.16, 'sine', 0.045, 1280 * j);
      playTone(980 * j, 0.18, 'triangle', 0.03, 360 * j, 0.04);
      playNoise(0.18, 0.028, 'bandpass', 2200 * j, 3400 * j, 2.4);
    },
    sfxBileCloud(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('bileCloud')) return;
      const j = jitterPitch(0.065);
      playTone(185 * j, 0.16, 'sawtooth', 0.032, 92 * j);
      playTone(260 * j, 0.11, 'sine', 0.026, 140 * j, 0.05);
      playNoise(0.26, 0.036, 'bandpass', 900 * j, 420 * j, 1.3);
    },
    sfxBurrow(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('burrow')) return;
      const j = jitterPitch(0.055);
      playTone(112 * j, 0.32, 'sine', 0.065, 36 * j);
      playTone(160 * j, 0.22, 'sawtooth', 0.032, 54 * j, 0.03);
      playNoise(0.32, 0.05, 'lowpass', 480 * j, 110 * j, 0.85);
    },
    sfxChronoRewind(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('chronoRewind')) return;
      const j = jitterPitch(0.05);
      playTone(280 * j, 0.18, 'triangle', 0.042, 840 * j);
      playTone(440 * j, 0.22, 'sine', 0.036, 1174 * j, 0.06);
      playTone(660 * j, 0.2, 'sine', 0.03, 990 * j, 0.14);
      playNoise(0.18, 0.022, 'highpass', 1900 * j, 3200 * j, 2.0, 0.04);
    },
    sfxArmorBreak(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('armorBreak')) return;
      const j = jitterPitch(0.07);
      playTone(620 * j, 0.09, 'square', 0.032, 290 * j);
      playTone(1180 * j, 0.14, 'triangle', 0.028, 760 * j, 0.015);
      playNoise(0.085, 0.03, 'highpass', 1800 * j, 900 * j, 1.4);
    },
    sfxShieldBreak(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('shieldBreak')) return;
      const j = jitterPitch(0.07);
      playTone(1480 * j, 0.11, 'sine', 0.034, 420 * j);
      playTone(980 * j, 0.14, 'triangle', 0.024, 310 * j, 0.025);
      playNoise(0.11, 0.028, 'bandpass', 2600 * j, 750 * j, 2.2);
    },
    sfxDropPod(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('dropPod')) return;
      const j = jitterPitch(0.055);
      playTone(580 * j, 0.08, 'square', 0.03, 860 * j);
      playTone(430 * j, 0.11, 'square', 0.028, 280 * j, 0.09);
      playTone(140 * j, 0.18, 'sine', 0.042, 54 * j, 0.04);
      playNoise(0.14, 0.026, 'lowpass', 720 * j, 180 * j, 1.0, 0.04);
    },
    sfxDebrisClear(): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent('debrisClear')) return;
      const j = jitterPitch(0.06);
      playTone(125 * j, 0.22, 'sine', 0.055, 42 * j);
      playTone(210 * j, 0.11, 'sawtooth', 0.03, 78 * j, 0.02);
      playNoise(0.24, 0.042, 'lowpass', 640 * j, 150 * j, 0.9);
    },
    sfxClick(): void {
      playTone(520, 0.04, 'triangle', 0.035, 620);
    },
    sfxError(): void {
      playTone(150, 0.14, 'sawtooth', 0.05, 95);
    },
    sfxKeep(): void {
      playTone(420, 0.11, 'triangle', 0.06, 660);
    },
    sfxUpgrade(): void {
      playTone(392, 0.08, 'triangle', 0.05, 523);
      playTone(587, 0.12, 'triangle', 0.055, 784, 0.06);
    },
    sfxFuse(): void {
      playTone(340, 0.12, 'sawtooth', 0.05, 560);
      playTone(560, 0.16, 'triangle', 0.06, 840, 0.075);
      playTone(880, 0.14, 'sine', 0.04, 1175, 0.145);
    },
    sfxWaveStart(air: boolean, boss: boolean): void {
      if (boss) {
        playTone(110, 0.42, 'sawtooth', 0.065, 82);
        playTone(138, 0.36, 'sawtooth', 0.05, 98, 0.18);
      } else if (air) {
        playTone(540, 0.14, 'sawtooth', 0.045, 760);
        playTone(760, 0.14, 'sawtooth', 0.045, 540, 0.15);
        playTone(540, 0.16, 'sawtooth', 0.045, 780, 0.31);
      } else {
        playTone(220, 0.14, 'triangle', 0.05, 330);
        playTone(330, 0.16, 'triangle', 0.05, 440, 0.09);
      }
    },
    sfxEnemyDie(heavy: boolean): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent(heavy ? 'enemyDieHeavy' : 'enemyDie')) return;
      const j = jitterPitch(0.08);
      const base = heavy ? 140 : 280;
      playTone(base * j, heavy ? 0.13 : 0.065, 'sawtooth', heavy ? 0.028 : 0.022, 62 * j);
      if (heavy) {
        playNoise(0.14, 0.024, 'lowpass', 580 * j, 160 * j, 0.8);
      }
    },
    sfxLifeLost(): void {
      playTone(165, 0.18, 'sawtooth', 0.06, 82);
    },
    sfxWaveClear(): void {
      playTone(440, 0.12, 'triangle', 0.06, 587);
      playTone(587, 0.18, 'triangle', 0.06, 880, 0.09);
    },
    sfxVictory(): void {
      playTone(392, 0.14, 'triangle', 0.06, 440);
      playTone(523, 0.16, 'triangle', 0.065, 587, 0.12);
      playTone(659, 0.28, 'triangle', 0.07, 784, 0.25);
    },
    sfxDefeat(): void {
      playTone(260, 0.22, 'sawtooth', 0.055, 196);
      playTone(196, 0.26, 'sawtooth', 0.055, 130, 0.19);
      playTone(130, 0.36, 'sawtooth', 0.05, 75, 0.39);
    },
    sfxShot(element: TowerId): void {
      if (audioState.sfxMuted || audioState.adMuted) return;
      if (!allowEvent(`shot:${element}`)) return;
      const j = jitterPitch(0.065);
      switch (element) {
        // Kinetics / Bursts
        case 'gatling':
          playTone(290 * j, 0.032, 'triangle', 0.018, 120 * j);
          playNoise(0.026, 0.018, 'bandpass', 1900 * j, 1100 * j, 1.8);
          break;
        case 'flak_storm':
          playTone(230 * j, 0.05, 'sawtooth', 0.016, 105 * j);
          playNoise(0.05, 0.02, 'bandpass', 1350 * j, 520 * j, 1.2);
          playTone(260 * j, 0.048, 'sawtooth', 0.015, 112 * j, 0.04);
          playNoise(0.05, 0.019, 'bandpass', 1550 * j, 620 * j, 1.2, 0.04);
          break;
        case 'sam':
          playNoise(0.11, 0.02, 'bandpass', 1200 * j, 2600 * j, 2.4);
          playTone(195 * j, 0.09, 'sine', 0.022, 72 * j, 0.045);
          break;

        // Energy / Beams
        case 'laser':
          playTone(880 * j, 0.055, 'sine', 0.018, 520 * j);
          playTone(1760 * j, 0.032, 'sine', 0.008, 1120 * j);
          break;
        case 'ion_beam':
          playTone(620 * j, 0.08, 'sine', 0.02, 410 * j);
          playTone(930 * j, 0.065, 'triangle', 0.011, 610 * j);
          break;
        case 'plasma':
          playTone(340 * j, 0.075, 'sawtooth', 0.02, 165 * j);
          playTone(510 * j, 0.055, 'triangle', 0.014, 240 * j);
          break;
        case 'railgun':
          playTone(1120 * j, 0.042, 'sine', 0.018, 1680 * j);
          playTone(460 * j, 0.11, 'sawtooth', 0.024, 92 * j, 0.022);
          playNoise(0.06, 0.024, 'highpass', 2200 * j, 800 * j, 1.5, 0.022);
          break;
        case 'tesla_coil':
          playTone(760 * j, 0.045, 'square', 0.014, 290 * j);
          playNoise(0.055, 0.022, 'highpass', 2800 * j, 1200 * j, 2.2);
          break;

        // Artillery / AoE
        case 'mortar':
          playTone(132 * j, 0.14, 'sine', 0.03, 44 * j);
          playNoise(0.11, 0.022, 'lowpass', 520 * j, 140 * j, 0.9);
          break;
        case 'napalm_siege':
          playTone(124 * j, 0.15, 'sine', 0.028, 42 * j);
          playNoise(0.15, 0.022, 'bandpass', 950 * j, 340 * j, 1.1, 0.02);
          break;
        case 'acid_mist':
          playNoise(0.13, 0.022, 'bandpass', 1800 * j, 850 * j, 1.6);
          playTone(260 * j, 0.08, 'sine', 0.012, 190 * j);
          break;
        case 'orbital_strike':
          playTone(105 * j, 0.22, 'sine', 0.038, 34 * j);
          playTone(210 * j, 0.14, 'sawtooth', 0.018, 52 * j);
          playNoise(0.2, 0.032, 'lowpass', 480 * j, 110 * j, 0.85, 0.015);
          break;

        // Control / Support
        case 'cryo':
          playTone(1160 * j, 0.07, 'sine', 0.016, 1420 * j);
          playNoise(0.04, 0.01, 'highpass', 3600 * j, 2400 * j, 2.0);
          break;
        case 'frost_shard':
          playTone(1420 * j, 0.075, 'sine', 0.017, 980 * j);
          playTone(2130 * j, 0.06, 'triangle', 0.011, 1520 * j, 0.018);
          break;
        case 'gravity_well':
          playTone(118 * j, 0.16, 'sine', 0.026, 78 * j);
          playTone(158 * j, 0.14, 'triangle', 0.014, 96 * j, 0.035);
          break;
        case 'sky_shield':
          playTone(392 * j, 0.12, 'sine', 0.018, 494 * j);
          playTone(587 * j, 0.11, 'triangle', 0.012, 740 * j, 0.025);
          break;
      }
    },
  };
}

export type AudioController = ReturnType<typeof createAudioController>;
