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

  const audioState: {
    ctx: AudioContext | null;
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

  function ensureCtx(): AudioContext | null {
    try {
      if (!audioState.ctx) {
        const Ctx = window.AudioContext || (window as AudioWindow).webkitAudioContext;
        if (!Ctx) return null;
        audioState.ctx = new Ctx();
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

  function playTone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.05,
    slideFreq?: number
  ): void {
    if (audioState.sfxMuted || audioState.adMuted) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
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
      setTimeout(() => playTone(320, 0.06, 'triangle', 0.025, 220), 40);
    },
    sfxSell(): void {
      playTone(587, 0.07, 'triangle', 0.05, 784);
      setTimeout(() => playTone(880, 0.11, 'sine', 0.055, 1175), 55);
    },
    sfxEmp(): void {
      playTone(680, 0.24, 'sawtooth', 0.07, 90);
      setTimeout(() => playTone(240, 0.28, 'sine', 0.06, 55), 80);
    },
    sfxOverclock(): void {
      playTone(320, 0.12, 'sawtooth', 0.055, 640);
      setTimeout(() => playTone(520, 0.16, 'triangle', 0.055, 920), 65);
    },
    sfxSupplyDrop(): void {
      playTone(460, 0.09, 'triangle', 0.05, 220);
      setTimeout(() => playTone(698, 0.08, 'sine', 0.05, 880), 85);
      setTimeout(() => playTone(1046, 0.14, 'sine', 0.05, 1318), 150);
    },
    sfxAegis(): void {
      playTone(220, 0.22, 'sine', 0.06, 440);
      setTimeout(() => playTone(330, 0.28, 'triangle', 0.05, 554), 70);
    },
    sfxBossPhase2(): void {
      playTone(135, 0.34, 'sawtooth', 0.075, 58);
      setTimeout(() => playTone(480, 0.18, 'square', 0.045, 140), 90);
      setTimeout(() => playTone(98, 0.32, 'sawtooth', 0.06, 48), 210);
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
      setTimeout(() => playTone(587, 0.12, 'triangle', 0.055, 784), 60);
    },
    sfxFuse(): void {
      playTone(340, 0.12, 'sawtooth', 0.05, 560);
      setTimeout(() => playTone(560, 0.16, 'triangle', 0.06, 840), 75);
      setTimeout(() => playTone(880, 0.14, 'sine', 0.04, 1175), 145);
    },
    sfxWaveStart(air: boolean, boss: boolean): void {
      if (boss) {
        playTone(110, 0.42, 'sawtooth', 0.065, 82);
        setTimeout(() => playTone(138, 0.36, 'sawtooth', 0.05, 98), 180);
      } else if (air) {
        playTone(540, 0.14, 'sawtooth', 0.045, 760);
        setTimeout(() => playTone(760, 0.14, 'sawtooth', 0.045, 540), 150);
        setTimeout(() => playTone(540, 0.16, 'sawtooth', 0.045, 780), 310);
      } else {
        playTone(220, 0.14, 'triangle', 0.05, 330);
        setTimeout(() => playTone(330, 0.16, 'triangle', 0.05, 440), 90);
      }
    },
    sfxEnemyDie(heavy: boolean): void {
      const base = heavy ? 140 : 280;
      playTone(base * (0.9 + Math.random() * 0.2), heavy ? 0.12 : 0.06, 'sawtooth', 0.022, 65);
    },
    sfxLifeLost(): void {
      playTone(165, 0.18, 'sawtooth', 0.06, 82);
    },
    sfxWaveClear(): void {
      playTone(440, 0.12, 'triangle', 0.06, 587);
      setTimeout(() => playTone(587, 0.18, 'triangle', 0.06, 880), 90);
    },
    sfxVictory(): void {
      playTone(392, 0.14, 'triangle', 0.06, 440);
      setTimeout(() => playTone(523, 0.16, 'triangle', 0.065, 587), 120);
      setTimeout(() => playTone(659, 0.28, 'triangle', 0.07, 784), 250);
    },
    sfxDefeat(): void {
      playTone(260, 0.22, 'sawtooth', 0.055, 196);
      setTimeout(() => playTone(196, 0.26, 'sawtooth', 0.055, 130), 190);
      setTimeout(() => playTone(130, 0.36, 'sawtooth', 0.05, 75), 390);
    },
    sfxShot(element: TowerId): void {
      const base =
        element === 'laser' || element === 'ion_beam'
          ? 780
          : element === 'frost_shard'
          ? 920
          : element === 'sam' || element === 'sky_shield'
          ? 520
          : element === 'orbital_strike'
          ? 160
          : element === 'plasma' || element === 'napalm_siege'
          ? 280
          : element === 'gatling' || element === 'tesla_coil' || element === 'railgun'
          ? 640
          : element === 'cryo' || element === 'acid_mist'
          ? 480
          : 190;
      const jitter = 0.92 + Math.random() * 0.16;
      const waveType: OscillatorType =
        element === 'laser' || element === 'ion_beam' || element === 'frost_shard'
          ? 'sine'
          : 'sawtooth';
      playTone(base * jitter, 0.055, waveType, 0.019, base * 0.52);
    },
  };
}

export type AudioController = ReturnType<typeof createAudioController>;
