import { useCallback, useRef } from 'react';

export function useRestAudio(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (frequency: number, durationMs: number, volume = 0.18) => {
      if (!enabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!ctxRef.current) {
          ctxRef.current = new AudioCtx();
        }
        const ctx = ctxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationMs / 1000);
      } catch {
        // Graceful fallback if audio is blocked or unsupported
      }
    },
    [enabled]
  );

  const playCountdownBeep = useCallback(() => {
    playTone(660, 120, 0.16);
  }, [playTone]);

  const playFinishChime = useCallback(() => {
    playTone(880, 260, 0.22);
    setTimeout(() => playTone(1100, 280, 0.2), 180);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([140, 70, 180]);
      }
    } catch {
      // Ignore vibration errors
    }
  }, [playTone]);

  return { playCountdownBeep, playFinishChime };
}
