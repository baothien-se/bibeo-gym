import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ActiveWorkoutView } from './ActiveWorkoutView';
import { SEED_EXERCISES } from '../../data/seed';
import type { ActiveWorkout } from '../../domain/types';

describe('ActiveWorkoutView', () => {
  it('ticks a completed set, starts rest timer, and triggers finish callback', () => {
    const active: ActiveWorkout = {
      id: 'current',
      name: 'Push Day Test',
      startedAt: new Date(Date.now() - 120000).toISOString(),
      updatedAt: new Date().toISOString(),
      exercises: [
        {
          id: 'we-1',
          exerciseId: 'ex-barbell-bench-press',
          restSeconds: 90,
          sets: [
            { id: 's-1', type: 'N', weightKg: 80, reps: 8, completed: false },
          ],
        },
      ],
    };

    const onUpdateActive = vi.fn();
    const onStartRestTimer = vi.fn();
    const onFinishWorkout = vi.fn();

    render(
      <ActiveWorkoutView
        activeWorkout={active}
        exercises={SEED_EXERCISES}
        workoutsHistory={[]}
        unit="kg"
        soundEnabled
        wakeLockPreferred={false}
        restRemainingSeconds={0}
        restTotalSeconds={90}
        onUpdateActive={onUpdateActive}
        onFinishWorkout={onFinishWorkout}
        onDiscardWorkout={() => {}}
        onStartRestTimer={onStartRestTimer}
        onAdjustRestTimer={() => {}}
        onSkipRestTimer={() => {}}
        onToggleSound={() => {}}
        onOpenPlatesWithWeight={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Hoàn thành set 1' }));
    expect(onUpdateActive).toHaveBeenCalledTimes(1);
    expect(onUpdateActive.mock.calls[0][0].exercises[0].sets[0].completed).toBe(true);
    expect(onStartRestTimer).toHaveBeenCalledWith(90);

    fireEvent.click(screen.getByRole('button', { name: /Hoàn thành buổi tập/i }));
    expect(onFinishWorkout).toHaveBeenCalledTimes(1);
  });
});
