import { describe, it, expect } from 'vitest';
import {
  calculateEpley1RM,
  calculateWorkoutVolume,
  kgToLb,
  lbToKg,
  formatWeight,
  calculateBmi,
  calculateBmr,
  calculateTdee,
  calculateMacroTargets,
  getIsoWeekKey,
  getMondayDayIndex,
  toDateKey,
} from './calculations';

describe('calculations', () => {
  it('computes Epley 1RM accurately and returns exact weight for 1 rep', () => {
    expect(calculateEpley1RM(100, 1)).toBe(100);
    expect(calculateEpley1RM(100, 10)).toBeCloseTo(133.33, 1);
    expect(calculateEpley1RM(0, 10)).toBe(0);
    expect(calculateEpley1RM(80, 0)).toBe(0);
  });

  it('excludes warm-up and incomplete sets from workout volume', () => {
    const vol = calculateWorkoutVolume([
      {
        id: 'we-1',
        exerciseId: 'ex-bench',
        restSeconds: 90,
        sets: [
          { id: 's1', type: 'W', weightKg: 40, reps: 10, completed: true },
          { id: 's2', type: 'N', weightKg: 80, reps: 8, completed: true },
          { id: 's3', type: 'D', weightKg: 60, reps: 10, completed: true },
          { id: 's4', type: 'N', weightKg: 80, reps: 8, completed: false },
        ],
      },
    ]);
    expect(vol).toBe(80 * 8 + 60 * 10);
  });

  it('converts and formats kg and lb accurately', () => {
    expect(kgToLb(100)).toBeCloseTo(220.46, 1);
    expect(lbToKg(220.46226218)).toBeCloseTo(100, 3);
    expect(formatWeight(82.5, 'kg')).toBe('82.5 kg');
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
  });

  it('computes BMI, Mifflin-St Jeor BMR, TDEE, and macro targets', () => {
    expect(calculateBmi(70, 175).bmi).toBeCloseTo(22.9, 1);
    const bmr = calculateBmr(70, 175, 25, 'male');
    expect(bmr).toBe(1674);
    const tdee = calculateTdee(bmr, 'moderate');
    expect(tdee).toBe(Math.round(1674 * 1.55));
    const bulk = calculateMacroTargets(tdee, 70, 'bulk');
    expect(bulk.calories).toBe(tdee + 300);
    expect(bulk.protein).toBe(140);
    expect(bulk.waterMl).toBe(2450);

    const cut = calculateMacroTargets(tdee, 70, 'cut');
    expect(cut.calories).toBe(tdee - 400);
    expect(cut.protein).toBe(154);
  });

  it('formats ISO week keys, date keys, and Monday-first day index', () => {
    const thu = new Date(2026, 11, 24, 12, 0, 0); // Thu Dec 24, 2026
    expect(getIsoWeekKey(thu)).toBe('2026-W52');
    expect(toDateKey(thu)).toBe('2026-12-24');
    expect(getMondayDayIndex(thu)).toBe(3); // Mon=0..Thu=3
  });
});
