let ctx = null;
let enabled = true;
let noiseBuffer = null;

function ensureContext() {
  if (!enabled || typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(audioCtx) {
  if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(audioCtx.sampleRate * 0.35);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playTone(freq, duration, startOffset = 0, type = 'sine', volume = 0.12, endFreq = null, attack = 0.012) {
  const audioCtx = ensureContext();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + startOffset;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  const safeStart = Math.max(20, freq);
  osc.frequency.setValueAtTime(safeStart, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(attack, duration * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playFilteredWhoosh(duration = 0.24, volume = 0.08) {
  const audioCtx = ensureContext();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = getNoiseBuffer(audioCtx);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.6, now);
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + duration * 0.55);
  filter.frequency.exponentialRampToValueAtTime(900, now + duration);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + duration * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
  src.stop(now + duration + 0.03);
}

const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export const audio = {
  isEnabled() {
    return enabled;
  },

  setEnabled(bool) {
    enabled = Boolean(bool);
    if (enabled) {
      playTone(659.25, 0.14, 0, 'triangle', 0.1, 783.99);
    }
  },

  playThrow() {
    playFilteredWhoosh(0.22, 0.065);
    playTone(360, 0.16, 0.01, 'sine', 0.065, 860);
    playTone(720, 0.14, 0.03, 'triangle', 0.035, 1180);
  },

  playMatch(streak = 1) {
    const idx = Math.min(Math.max(0, Math.floor(streak) - 1), PENTATONIC_SCALE.length - 1);
    const root = PENTATONIC_SCALE[idx];
    playTone(root, 0.22, 0, 'triangle', 0.13);
    playTone(root * 1.25, 0.26, 0.055, 'sine', 0.11);
    playTone(root * 1.5, 0.32, 0.105, 'triangle', 0.095);
    if (streak >= 4) {
      playTone(root * 2, 0.34, 0.15, 'sine', 0.075);
    }
  },

  playBoop() {
    playTone(390, 0.11, 0, 'sine', 0.11, 560, 0.008);
    playTone(540, 0.14, 0.045, 'triangle', 0.07, 620, 0.008);
  },

  playWild() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      playTone(freq, 0.34, i * 0.048, 'triangle', 0.11);
      playTone(freq * 2, 0.2, i * 0.048 + 0.015, 'sine', 0.04);
    });
  },

  playHexSpawn() {
    playTone(460, 0.09, 0, 'sine', 0.08, 620);
    playTone(560, 0.09, 0.08, 'sine', 0.08, 410);
    playTone(520, 0.12, 0.16, 'triangle', 0.075, 690);
  },

  playBossHit() {
    playTone(880, 0.24, 0, 'triangle', 0.13, 932.33);
    playTone(1318.51, 0.34, 0.025, 'sine', 0.1);
    playTone(1760, 0.28, 0.055, 'sine', 0.06);
  },

  playBossBurst() {
    playTone(140, 0.32, 0, 'sine', 0.16, 58);
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    chord.forEach((freq, i) => {
      playTone(freq, 0.48, 0.03 + i * 0.045, 'triangle', 0.11);
    });
  },

  playMoonlight() {
    const swell = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    swell.forEach((freq, i) => {
      playTone(freq, 0.56, i * 0.065, 'sine', 0.095, freq * 1.01, 0.04);
    });
  },

  playPip() {
    playTone(280, 0.09, 0, 'sine', 0.11, 560, 0.008);
    playTone(360, 0.1, 0.07, 'sine', 0.11, 740, 0.008);
    playTone(480, 0.14, 0.14, 'triangle', 0.1, 980, 0.01);
  },

  playClover() {
    playTone(220, 0.12, 0, 'triangle', 0.065, 250, 0.02);
    playTone(255, 0.14, 0.09, 'triangle', 0.06, 235, 0.02);
    playTone(1396.91, 0.22, 0.05, 'sine', 0.09);
    playTone(1760.0, 0.26, 0.11, 'sine', 0.075);
  },

  playSelect() {
    playTone(540, 0.09, 0, 'triangle', 0.085, 680, 0.006);
  },

  playUnlock() {
    const notes = [659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      playTone(freq, 0.28, i * 0.07, 'triangle', 0.11);
    });
  },

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    const times = [0, 0.095, 0.19, 0.3, 0.46, 0.56, 0.68];
    notes.forEach((freq, i) => {
      const dur = i >= notes.length - 1 ? 0.62 : 0.22;
      playTone(freq, dur, times[i], 'triangle', 0.125);
    });
  },

  playBounce() {
    playTone(320, 0.14, 0, 'triangle', 0.12, 175, 0.008);
    playTone(190, 0.09, 0.055, 'sine', 0.09, 135, 0.005);
    playTone(260, 0.11, 0.1, 'triangle', 0.06, 200, 0.006);
  },

  playShieldCrack() {
    playTone(1046.5, 0.16, 0, 'triangle', 0.13, 1318.5, 0.005);
    playTone(1567.98, 0.24, 0.03, 'sine', 0.11, 2093.0, 0.005);
    playFilteredWhoosh(0.14, 0.055);
  },

  playDodge() {
    playFilteredWhoosh(0.18, 0.07);
    playTone(440, 0.12, 0.01, 'sine', 0.08, 920, 0.008);
    playTone(680, 0.11, 0.07, 'triangle', 0.055, 1140, 0.008);
  },

  playHexWarn() {
    playTone(740, 0.09, 0, 'triangle', 0.075, 700, 0.006);
    playTone(784, 0.11, 0.12, 'triangle', 0.08, 720, 0.006);
  },

  playHexZap() {
    playTone(580, 0.28, 0, 'sawtooth', 0.055, 130, 0.01);
    playTone(420, 0.32, 0.02, 'triangle', 0.12, 110, 0.01);
    playFilteredWhoosh(0.28, 0.08);
  },

  playRecipeStep(step = 1) {
    if (step >= 3) {
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
      notes.forEach((freq, i) => {
        playTone(freq, 0.38, i * 0.055, 'triangle', 0.115);
      });
      return;
    }
    const base = step === 2 ? 783.99 : 659.25;
    playTone(base, 0.18, 0, 'triangle', 0.11);
    playTone(base * 1.25, 0.22, 0.06, 'sine', 0.09);
  },

  playSlowMo() {
    const notes = [1046.5, 880.0, 783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
      playTone(freq, 0.45, i * 0.06, 'sine', 0.095, freq * 0.96, 0.03);
    });
  },

  playEmptySpool() {
    playTone(210, 0.08, 0, 'sine', 0.09, 165, 0.005);
  },

  playGameOver() {
    const notes = [523.25, 493.88, 440.0, 392.0, 329.63];
    notes.forEach((freq, i) => {
      playTone(freq, i === notes.length - 1 ? 0.58 : 0.24, i * 0.14, 'triangle', 0.11);
    });
  }
};
