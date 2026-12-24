import { useCallback, useRef } from 'react';

export function useRestAudio(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (
      frequency: number,
      durationMs: number,
      volume = 0.18,
      wave: OscillatorType = 'sine',
      delayMs = 0
    ) => {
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
        const start = ctx.currentTime + delayMs / 1000;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + durationMs / 1000);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + durationMs / 1000);
      } catch {
        // Graceful fallback if audio is blocked or unsupported
      }
    },
    [enabled]
  );

  const playCountdownBeep = useCallback(() => {
    playTone(660, 120, 0.16, 'sine');
  }, [playTone]);

  const playFinishChime = useCallback(() => {
    playTone(880, 220, 0.22, 'triangle', 0);
    playTone(1174, 280, 0.22, 'triangle', 160);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([140, 70, 180]);
      }
    } catch {
      // Ignore vibration errors
    }
  }, [playTone]);

  const playSetHit = useCallback(() => {
    playTone(520, 90, 0.16, 'triangle', 0);
    playTone(780, 120, 0.14, 'sine', 65);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(35);
      }
    } catch {
      // Ignore vibration errors
    }
  }, [playTone]);

  const playPrCrit = useCallback(() => {
    playTone(587, 110, 0.18, 'triangle', 0);
    playTone(880, 120, 0.2, 'triangle', 95);
    playTone(1174, 240, 0.22, 'sine', 190);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([60, 40, 120]);
      }
    } catch {
      // Ignore vibration errors
    }
  }, [playTone]);

  const playQuestClaim = useCallback(() => {
    playTone(659, 100, 0.16, 'sine', 0);
    playTone(987, 160, 0.18, 'triangle', 90);
  }, [playTone]);

  return {
    playCountdownBeep,
    playFinishChime,
    playSetHit,
    playPrCrit,
    playQuestClaim,
  };
}
