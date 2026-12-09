let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delaySec = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationMs / 1000 + 0.02);
}

export function playControlBeep(muted: boolean, up = true) {
  if (muted) return;
  playTone(up ? 540 : 420, 65, 'triangle', 0.045);
}

export function playStallAlert(muted: boolean) {
  if (muted) return;
  playTone(340, 120, 'sawtooth', 0.04, 0);
  playTone(280, 140, 'sawtooth', 0.04, 0.14);
}

export function playLandingOutcome(muted: boolean, smooth: boolean) {
  if (muted) return;
  if (smooth) {
    playTone(523.25, 140, 'sine', 0.07, 0);
    playTone(659.25, 140, 'sine', 0.07, 0.12);
    playTone(783.99, 260, 'sine', 0.08, 0.24);
  } else {
    playTone(170, 200, 'triangle', 0.08, 0);
    playTone(125, 260, 'sawtooth', 0.06, 0.12);
  }
}
