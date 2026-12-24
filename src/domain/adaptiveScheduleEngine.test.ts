import { describe, it, expect } from 'vitest';
import { computeAdaptiveWeeklyPlan } from './adaptiveScheduleEngine';
import type { Exercise, Routine, WeeklySchedule } from './types';

const exercises: Exercise[] = [
  { id: 'bench', nameVi: 'Đẩy ngực', nameEn: 'Bench Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps'], equipment: 'barbell', isCompound: true, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'fly', nameVi: 'Ép ngực', nameEn: 'Cable Fly', primaryMuscle: 'chest', secondaryMuscles: [], equipment: 'cable', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'tri', nameVi: 'Đẩy cáp tay sau', nameEn: 'Tricep Pushdown', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'cable', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'row', nameVi: 'Kéo xô thanh đòn', nameEn: 'Barbell Row', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'barbell', isCompound: true, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'pulldown', nameVi: 'Kéo cáp xô', nameEn: 'Lat Pulldown', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'cable', isCompound: true, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'curl', nameVi: 'Cuốn tạ tay trước', nameEn: 'Bicep Curl', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'dumbbell', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'squat', nameVi: 'Gánh đùi', nameEn: 'Back Squat', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'barbell', isCompound: true, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'legext', nameVi: 'Đá đùi trước', nameEn: 'Leg Extension', primaryMuscle: 'quads', secondaryMuscles: [], equipment: 'machine', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'legcurl', nameVi: 'Móc đùi sau', nameEn: 'Leg Curl', primaryMuscle: 'hamstrings', secondaryMuscles: [], equipment: 'machine', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
  { id: 'calf', nameVi: 'Nhón bắp chân', nameEn: 'Calf Raise', primaryMuscle: 'calves', secondaryMuscles: [], equipment: 'machine', isCompound: false, instructions: [], isCustom: false, updatedAt: '2026-12-20T00:00:00Z' },
];

const exercisesById = Object.fromEntries(exercises.map((e) => [e.id, e]));

const pushRoutine: Routine = {
  id: 'r-push',
  name: 'Push Day',
  description: '',
  isTemplate: true,
  updatedAt: '2026-12-20T00:00:00Z',
  exercises: [
    { exerciseId: 'bench', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 120 },
    { exerciseId: 'fly', targetSets: 4, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
    { exerciseId: 'tri', targetSets: 4, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
  ],
};

const pullRoutine: Routine = {
  id: 'r-pull',
  name: 'Pull Day',
  description: '',
  isTemplate: true,
  updatedAt: '2026-12-20T00:00:00Z',
  exercises: [
    { exerciseId: 'row', targetSets: 4, repRangeMin: 6, repRangeMax: 10, restSeconds: 120 },
    { exerciseId: 'pulldown', targetSets: 4, repRangeMin: 8, repRangeMax: 12, restSeconds: 90 },
    { exerciseId: 'curl', targetSets: 3, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
  ],
};

const legsRoutine: Routine = {
  id: 'r-legs',
  name: 'Legs Day',
  description: '',
  isTemplate: true,
  updatedAt: '2026-12-20T00:00:00Z',
  exercises: [
    { exerciseId: 'squat', targetSets: 4, repRangeMin: 5, repRangeMax: 8, restSeconds: 180 },
    { exerciseId: 'legext', targetSets: 4, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
    { exerciseId: 'legcurl', targetSets: 4, repRangeMin: 10, repRangeMax: 15, restSeconds: 60 },
    { exerciseId: 'calf', targetSets: 4, repRangeMin: 12, repRangeMax: 20, restSeconds: 60 },
  ],
};

const routinesById = {
  'r-push': pushRoutine,
  'r-pull': pullRoutine,
  'r-legs': legsRoutine,
};

describe('adaptiveScheduleEngine', () => {
  it('Case A (Shift): uses remaining rest day to preserve 100% weekly volume', () => {
    const schedule: WeeklySchedule = {
      id: 'ws-1',
      updatedAt: '2026-12-20T00:00:00Z',
      days: {
        0: 'r-push',
        1: 'r-pull', // missed Tue
        2: 'r-legs',
        3: null, // Thu rest day available!
        4: 'r-push',
        5: 'r-pull',
        6: null, // Sun rest day available!
      },
    };

    const plan = computeAdaptiveWeeklyPlan({
      schedule,
      weekKey: '2026-W52',
      missedDayIndex: 1,
      completedDayIndices: [0],
      routinesById,
      exercisesById,
    });

    expect(plan.strategy).toBe('shift');
    expect(plan.preservationScore).toBe(100);
    // Missed day becomes Rest, and all 4 remaining workouts are placed across days 2..6
    const missedDay = plan.days.find((d) => d.dayIndex === 1)!;
    expect(missedDay.exercises).toHaveLength(0);
    const remainingWorkoutDays = plan.days.filter((d) => d.dayIndex >= 2 && d.exercises.length > 0);
    expect(remainingWorkoutDays).toHaveLength(4);
  });

  it('Case B (Merge): redistributes compound exercises into remaining days and caps sets <= 22', () => {
    const schedule: WeeklySchedule = {
      id: 'ws-2',
      updatedAt: '2026-12-20T00:00:00Z',
      days: {
        0: 'r-push',
        1: 'r-pull',
        2: 'r-legs',
        3: 'r-push',
        4: 'r-pull', // missed Fri, Sat & Sun both have workouts (no rest day left!)
        5: 'r-legs',
        6: 'r-push',
      },
    };

    const plan = computeAdaptiveWeeklyPlan({
      schedule,
      weekKey: '2026-W52',
      missedDayIndex: 4,
      completedDayIndices: [0, 1, 2, 3],
      routinesById,
      exercisesById,
    });

    expect(plan.strategy).toBe('merge');
    expect(plan.preservationScore).toBeGreaterThanOrEqual(75);
    const sat = plan.days.find((d) => d.dayIndex === 5)!;
    const sun = plan.days.find((d) => d.dayIndex === 6)!;
    const combinedAdded = [...sat.addedExerciseIds, ...sun.addedExerciseIds];
    // Must include Pull compound exercise ('row')
    expect(combinedAdded).toContain('row');
    // Must cap sets per day <= 22 to avoid junk volume
    const satSets = sat.exercises.reduce((s, e) => s + e.targetSets, 0);
    const sunSets = sun.exercises.reduce((s, e) => s + e.targetSets, 0);
    expect(satSets).toBeLessThanOrEqual(22);
    expect(sunSets).toBeLessThanOrEqual(22);
  });

  it('Case C (Rollover): handles missing Sunday by prioritizing muscles next Monday + Streak Shield', () => {
    const schedule: WeeklySchedule = {
      id: 'ws-3',
      updatedAt: '2026-12-20T00:00:00Z',
      days: {
        0: 'r-push',
        1: null,
        2: 'r-pull',
        3: null,
        4: 'r-legs',
        5: null,
        6: 'r-pull', // missed Sun
      },
    };

    const plan = computeAdaptiveWeeklyPlan({
      schedule,
      weekKey: '2026-W52',
      missedDayIndex: 6,
      completedDayIndices: [0, 2, 4],
      routinesById,
      exercisesById,
    });

    expect(plan.strategy).toBe('rollover_next_week');
    expect(plan.nextWeekPriorityMuscles).toContain('back');
    expect(plan.suggestStreakShield).toBe(true);
  });
});
