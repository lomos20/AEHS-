/**
 * Moteur audio procédural AEHS (Web Audio API pure — zéro fichier MP3, zéro réseau).
 * Se débloque au premier geste utilisateur et persiste le choix Muet / Son en localStorage.
 */

const SOUND_MUTE_STORAGE_KEY = 'aehs_game_sound_muted_v1';

const PENTATONIC_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];

let audioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

function readInitialMuted(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isGameSoundMuted(): boolean {
  if (cachedMuted === null) {
    cachedMuted = readInitialMuted();
  }
  return cachedMuted;
}

export function setGameSoundMuted(muted: boolean): void {
  cachedMuted = Boolean(muted);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_MUTE_STORAGE_KEY, cachedMuted ? '1' : '0');
    } catch {
      // Ignore quota / privacy mode failures
    }
  }
}

export function toggleGameSoundMuted(): boolean {
  const next = !isGameSoundMuted();
  setGameSoundMuted(next);
  if (!next) {
    unlockGameAudio();
    playTick(false);
  }
  return next;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (isGameSoundMuted()) return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockGameAudio(): void {
  if (isGameSoundMuted()) return;
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sine',
  delaySec = 0
): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Graceful no-op
  }
}

function playNoiseBurst(durationSec: number, filterFreq: number, volume: number): void {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + durationSec + 0.02);
  } catch {
    // Graceful no-op
  }
}

export function playOrbPickup(combo = 1): void {
  const idx = Math.max(0, Math.min(PENTATONIC_RATIOS.length - 1, Math.floor(combo) - 1));
  const base = 392 * PENTATONIC_RATIOS[idx];
  playTone(base, base * 1.12, 0.14, 0.08, 'triangle');
  playTone(base * 1.5, base * 1.5, 0.1, 0.03, 'sine', 0.03);
}

export function playDashWhoosh(): void {
  playNoiseBurst(0.16, 1100, 0.09);
  playTone(260, 120, 0.14, 0.05, 'sine');
}

export function playPulseWave(): void {
  playTone(140, 560, 0.28, 0.1, 'triangle');
  playTone(280, 90, 0.42, 0.08, 'sine', 0.05);
  playNoiseBurst(0.22, 650, 0.06);
}

export function playTelegraph(): void {
  playTone(540, 480, 0.08, 0.035, 'square');
}

export function playGateSuccess(): void {
  playTone(523.25, 523.25, 0.12, 0.08, 'triangle', 0);
  playTone(659.25, 659.25, 0.14, 0.08, 'triangle', 0.07);
  playTone(783.99, 783.99, 0.22, 0.09, 'triangle', 0.14);
}

export function playGateError(): void {
  playTone(240, 175, 0.18, 0.09, 'sawtooth', 0);
  playTone(175, 130, 0.22, 0.08, 'sawtooth', 0.09);
}

export function playStageUpFanfare(): void {
  const notes = [392, 523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => {
    playTone(n, n, i === notes.length - 1 ? 0.36 : 0.14, 0.08, 'triangle', i * 0.07);
  });
}

export function playBuzzer(): void {
  playTone(620, 740, 0.11, 0.09, 'square', 0);
  playTone(880, 880, 0.16, 0.08, 'triangle', 0.06);
}

export function playTick(urgent = false): void {
  if (urgent) {
    playTone(960, 840, 0.07, 0.065, 'triangle');
  } else {
    playTone(520, 520, 0.045, 0.035, 'sine');
  }
}

export function playHitShieldBreak(): void {
  playNoiseBurst(0.24, 420, 0.11);
  playTone(190, 68, 0.26, 0.1, 'sawtooth');
}
