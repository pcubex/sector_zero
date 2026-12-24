import { BGM_MUTE_KEY, MUTE_KEY, SFX_MUTE_KEY, type TowerId } from './types.ts';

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

  const bgm = new Audio('./assets/audio/sector_bgm.mp3');
  bgm.loop = true;
  bgm.volume = 0.22;

  const audioState: {
    ctx: AudioContext | null;
    bgmMuted: boolean;
    sfxMuted: boolean;
    adMuted: boolean;
  } = {
    ctx: null,
    bgmMuted,
    sfxMuted,
    adMuted: false,
  };

  const syncBgm = (): void => {
    if (audioState.bgmMuted || audioState.adMuted) {
      bgm.pause();
    } else if (bgm.paused) {
      bgm.play().catch(() => {});
    }
  };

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
    unlock(): void {
      ensureCtx();
    },
    setAdMuted(muted: boolean): void {
      audioState.adMuted = muted;
      if (muted) {
        bgm.pause();
        if (audioState.ctx && audioState.ctx.state === 'running') {
          audioState.ctx.suspend().catch(() => {});
        }
      } else {
        if (audioState.ctx && audioState.ctx.state === 'suspended') {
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
