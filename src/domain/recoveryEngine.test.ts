import { describe, it, expect } from 'vitest';
import { calculateMuscleRecovery, suggestWorkoutForToday } from './recoveryEngine';
import type { Exercise, Workout } from './types';

const exBench: Exercise = {
  id: 'ex-bench',
  nameVi: 'Đẩy ngực ngang',
  nameEn: 'Barbell Bench Press',
  primaryMuscle: 'chest',
  secondaryMuscles: ['triceps', 'shoulders'],
  equipment: 'barbell',
  isCompound: true,
  instructions: ['Step 1'],
  isCustom: false,
  updatedAt: '2026-12-20T00:00:00Z',
};

const exSquat: Exercise = {
  id: 'ex-squat',
  nameVi: 'Gánh đùi thanh đòn',
  nameEn: 'Barbell Back Squat',
  primaryMuscle: 'quads',
  secondaryMuscles: ['glutes', 'hamstrings'],
  equipment: 'barbell',
  isCompound: true,
  instructions: ['Step 1'],
  isCustom: false,
  updatedAt: '2026-12-20T00:00:00Z',
};

const exRow: Exercise = {
  id: 'ex-row',
  nameVi: 'Kéo xô gập người',
  nameEn: 'Barbell Row',
  primaryMuscle: 'back',
  secondaryMuscles: ['biceps'],
  equipment: 'barbell',
  isCompound: true,
  instructions: ['Step 1'],
  isCustom: false,
  updatedAt: '2026-12-20T00:00:00Z',
};

const exMap = {
  [exBench.id]: exBench,
  [exSquat.id]: exSquat,
  [exRow.id]: exRow,
};

describe('recoveryEngine', () => {
  it('returns 100% readiness for all muscles with no recent workouts', () => {
    const recovery = calculateMuscleRecovery([], exMap, new Date('2026-12-24T12:00:00Z'));
    expect(recovery.chest.readiness).toBe(100);
    expect(recovery.chest.status).toBe('ready');
    expect(recovery.quads.readiness).toBe(100);
  });

  it('marks heavily trained chest as fatigued 4h after session while leaving quads fresh', () => {
    const workout: Workout = {
      id: 'w-1',
      name: 'Push Day',
      startedAt: '2026-12-24T07:00:00Z',
      completedAt: '2026-12-24T08:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 5000,
      xpEarned: 200,
      prCount: 0,
      updatedAt: '2026-12-24T08:00:00Z',
      exercises: [
        {
          id: 'we-1',
          exerciseId: 'ex-bench',
          restSeconds: 90,
          sets: Array.from({ length: 8 }, (_, idx) => ({
            id: `s-${idx}`,
            type: 'N' as const,
            weightKg: 80,
            reps: 8,
            rpe: 9,
            completed: true,
          })),
        },
      ],
    };
    const now = new Date('2026-12-24T12:00:00Z');
    const recovery = calculateMuscleRecovery([workout], exMap, now);
    expect(recovery.chest.readiness).toBeLessThan(40);
    expect(recovery.chest.status).toBe('fatigued');
    expect(recovery.triceps.readiness).toBeLessThan(80);
    expect(recovery.quads.readiness).toBe(100);
    expect(recovery.chest.hoursToFullRecovery).toBeGreaterThan(60);
  });

  it('recovers fully after recovery window elapses (72h large, 48h small)', () => {
    const workout: Workout = {
      id: 'w-old',
      name: 'Push Day',
      startedAt: '2026-12-20T07:00:00Z',
      completedAt: '2026-12-20T08:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 3000,
      xpEarned: 150,
      prCount: 0,
      updatedAt: '2026-12-20T08:00:00Z',
      exercises: [
        {
          id: 'we-1',
          exerciseId: 'ex-bench',
          restSeconds: 90,
          sets: Array.from({ length: 6 }, (_, idx) => ({
            id: `s-${idx}`,
            type: 'N' as const,
            weightKg: 80,
            reps: 8,
            rpe: 8,
            completed: true,
          })),
        },
      ],
    };
    const now = new Date('2026-12-24T12:00:00Z'); // 100h later
    const recovery = calculateMuscleRecovery([workout], exMap, now);
    expect(recovery.chest.readiness).toBe(100);
    expect(recovery.triceps.readiness).toBe(100);
  });

  it('suggests fresh muscles and prioritizes compound exercises for today', () => {
    const recentChest: Workout = {
      id: 'w-1',
      name: 'Push Day',
      startedAt: '2026-12-24T07:00:00Z',
      completedAt: '2026-12-24T08:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 5000,
      xpEarned: 200,
      prCount: 0,
      updatedAt: '2026-12-24T08:00:00Z',
      exercises: [
        {
          id: 'we-1',
          exerciseId: 'ex-bench',
          restSeconds: 90,
          sets: Array.from({ length: 8 }, (_, idx) => ({
            id: `s-${idx}`,
            type: 'N' as const,
            weightKg: 80,
            reps: 8,
            rpe: 9,
            completed: true,
          })),
        },
      ],
    };
    const now = new Date('2026-12-24T12:00:00Z');
    const recovery = calculateMuscleRecovery([recentChest], exMap, now);
    const suggestion = suggestWorkoutForToday(recovery, [recentChest], [exBench, exSquat, exRow], now);
    expect(suggestion.targetMuscles).not.toContain('chest');
    expect(suggestion.exercises.length).toBeGreaterThan(0);
    expect(suggestion.exercises.some((e) => e.exercise.id === 'ex-bench')).toBe(false);
  });
});
