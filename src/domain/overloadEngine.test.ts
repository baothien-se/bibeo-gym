import { describe, it, expect } from 'vitest';
import { computeOverloadSuggestion, detectDeloadNeed } from './overloadEngine';
import type { Exercise, Workout } from './types';

const bench: Exercise = {
  id: 'ex-bench',
  nameVi: 'Đẩy ngực ngang',
  nameEn: 'Barbell Bench Press',
  primaryMuscle: 'chest',
  secondaryMuscles: ['triceps'],
  equipment: 'barbell',
  isCompound: true,
  instructions: [],
  isCustom: false,
  updatedAt: '2026-12-20T00:00:00Z',
};

const makeWorkout = (id: string, completedAt: string, weightKg: number, reps: number, rpe: number, totalVolumeKg = 5000): Workout => ({
  id,
  name: 'Push',
  startedAt: completedAt,
  completedAt,
  durationSeconds: 3000,
  totalVolumeKg,
  xpEarned: 150,
  prCount: 0,
  updatedAt: completedAt,
  exercises: [
    {
      id: `we-${id}`,
      exerciseId: 'ex-bench',
      restSeconds: 90,
      sets: [
        { id: 's1', type: 'N', weightKg, reps, rpe, completed: true },
        { id: 's2', type: 'N', weightKg, reps, rpe, completed: true },
        { id: 's3', type: 'N', weightKg, reps, rpe, completed: true },
      ],
    },
  ],
});

describe('overloadEngine', () => {
  it('recommends increasing weight when hitting repRangeMax at manageable RPE', () => {
    const history = [makeWorkout('w1', '2026-12-22T10:00:00Z', 60, 12, 8)];
    const suggestion = computeOverloadSuggestion(bench, history, 8, 12);
    expect(suggestion).not.toBeNull();
    expect(suggestion!.action).toBe('increase_weight');
    expect(suggestion!.targetWeightKg).toBe(62.5);
    expect(suggestion!.targetReps).toBe(8);
  });

  it('recommends adding +1 rep when below repRangeMax at manageable RPE', () => {
    const history = [makeWorkout('w1', '2026-12-22T10:00:00Z', 60, 9, 8)];
    const suggestion = computeOverloadSuggestion(bench, history, 8, 12);
    expect(suggestion!.action).toBe('increase_reps');
    expect(suggestion!.targetWeightKg).toBe(60);
    expect(suggestion!.targetReps).toBe(10);
  });

  it('recommends holding when RPE is near failure (>= 9.5)', () => {
    const history = [makeWorkout('w1', '2026-12-22T10:00:00Z', 80, 8, 9.5)];
    const suggestion = computeOverloadSuggestion(bench, history, 8, 12);
    expect(suggestion!.action).toBe('hold');
    expect(suggestion!.targetWeightKg).toBe(80);
    expect(suggestion!.targetReps).toBe(8);
  });

  it('flags plateau after 3 consecutive stagnant sessions at high RPE', () => {
    const history = [
      makeWorkout('w1', '2026-12-10T10:00:00Z', 80, 8, 9.5),
      makeWorkout('w2', '2026-12-15T10:00:00Z', 80, 8, 9.5),
      makeWorkout('w3', '2026-12-20T10:00:00Z', 80, 8, 9.5),
    ];
    const suggestion = computeOverloadSuggestion(bench, history, 8, 12);
    expect(suggestion!.plateauDetected).toBe(true);
  });

  it('detects deload need after 4 consecutive high-volume non-deload weeks', () => {
    const workouts = [
      makeWorkout('w1', '2026-12-01T10:00:00Z', 70, 8, 8, 10000),
      makeWorkout('w2', '2026-12-08T10:00:00Z', 72.5, 8, 8.5, 11000),
      makeWorkout('w3', '2026-12-15T10:00:00Z', 75, 8, 9, 12000),
      makeWorkout('w4', '2026-12-22T10:00:00Z', 77.5, 8, 9.5, 13000),
    ];
    const deload = detectDeloadNeed(workouts, new Date('2026-12-24T12:00:00Z'));
    expect(deload.recommended).toBe(true);
    expect(deload.consecutiveHardWeeks).toBeGreaterThanOrEqual(4);
  });
});
