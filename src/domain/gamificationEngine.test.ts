import { describe, it, expect } from 'vitest';
import {
  calculateWorkoutXp,
  getLevelInfo,
  getFunVolumeComparison,
  evaluateStrengthTiers,
  computeMuscleBalanceRadar,
  generateWeeklyQuests,
  evaluateWeeklyQuests,
  getHunterRank,
  computeWeeklyBossRaid,
} from './gamificationEngine';
import type { Exercise, Workout } from './types';

describe('gamificationEngine', () => {
  it('computes workout XP with volume cap and maps XP to levels and rank titles', () => {
    expect(calculateWorkoutXp(10000, 1, 15)).toBe(100 + 50 + 50 + 150);
    // Very high volume caps volume XP at 300
    expect(calculateWorkoutXp(200000, 0, 10)).toBe(100 + 300 + 0 + 100);

    expect(getLevelInfo(0).level).toBe(1);
    expect(getLevelInfo(0).titleVi).toBe('Tân Binh');
    expect(getLevelInfo(1000).level).toBe(3);
    expect(getLevelInfo(1000).titleVi).toBe('Người Tập Sắt');
  });

  it('produces fun real-world volume comparisons', () => {
    const res = getFunVolumeComparison(7000);
    expect(res.count).toBeGreaterThan(0);
    expect(res.descriptionVi).toContain('7.000');
  });

  it('evaluates bodyweight-relative strength tiers for Big 5 lifts', () => {
    const bench: Exercise = {
      id: 'ex-barbell-bench-press',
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
    const workout: Workout = {
      id: 'w1',
      name: 'Push',
      startedAt: '2026-12-22T10:00:00Z',
      completedAt: '2026-12-22T11:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 4000,
      xpEarned: 200,
      prCount: 1,
      updatedAt: '2026-12-22T11:00:00Z',
      exercises: [
        {
          id: 'we1',
          exerciseId: 'ex-barbell-bench-press',
          restSeconds: 120,
          sets: [{ id: 's1', type: 'N', weightKg: 100, reps: 1, completed: true }],
        },
      ],
    };
    // 100kg bench at 75kg male bodyweight = 1.33x BW -> Platinum (Bạch Kim)
    const tiers = evaluateStrengthTiers([workout], { [bench.id]: bench }, 75, 'male');
    const benchTier = tiers.find((t) => t.key === 'bench')!;
    expect(benchTier.best1RmKg).toBe(100);
    expect(benchTier.tierVi).toBe('Bạch Kim');
  });

  it('computes 6-axis muscle balance radar from last 28 days', () => {
    const bench: Exercise = {
      id: 'ex-bench',
      nameVi: 'Đẩy ngực',
      nameEn: 'Bench Press',
      primaryMuscle: 'chest',
      secondaryMuscles: [],
      equipment: 'barbell',
      isCompound: true,
      instructions: [],
      isCustom: false,
      updatedAt: '2026-12-20T00:00:00Z',
    };
    const workout: Workout = {
      id: 'w1',
      name: 'Push',
      startedAt: '2026-12-22T10:00:00Z',
      completedAt: '2026-12-22T11:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 3000,
      xpEarned: 200,
      prCount: 0,
      updatedAt: '2026-12-22T11:00:00Z',
      exercises: [
        {
          id: 'we1',
          exerciseId: 'ex-bench',
          restSeconds: 90,
          sets: [
            { id: 's1', type: 'N', weightKg: 80, reps: 8, completed: true },
            { id: 's2', type: 'N', weightKg: 80, reps: 8, completed: true },
          ],
        },
      ],
    };
    const radar = computeMuscleBalanceRadar([workout], { [bench.id]: bench }, new Date('2026-12-24T12:00:00Z'));
    expect(radar).toHaveLength(6);
    expect(radar.find((r) => r.axis === 'Đẩy')?.sets).toBe(2);
  });

  it('generates and evaluates 3 weekly quests cleanly', () => {
    const initial = generateWeeklyQuests('2026-W52', 3, 9000);
    expect(initial.quests).toHaveLength(3);

    const w: Workout = {
      id: 'w1',
      name: 'Push',
      startedAt: '2026-12-22T10:00:00Z',
      completedAt: '2026-12-22T11:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 10000,
      xpEarned: 200,
      prCount: 1,
      updatedAt: '2026-12-22T11:00:00Z',
      exercises: [],
    };
    const updated = evaluateWeeklyQuests(
      initial,
      [w, { ...w, id: 'w2' }, { ...w, id: 'w3' }],
      [],
      [
        { id: 'h1', date: '2026-12-21', amountMl: 2500, goalMl: 2500, updatedAt: '2026-12-21T10:00:00Z' },
        { id: 'h2', date: '2026-12-22', amountMl: 2600, goalMl: 2500, updatedAt: '2026-12-22T10:00:00Z' },
        { id: 'h3', date: '2026-12-23', amountMl: 2500, goalMl: 2500, updatedAt: '2026-12-23T10:00:00Z' },
      ],
      { mode: 'maintain', calories: 2300, protein: 140, carbs: 260, fat: 70, waterMl: 2500 }
    );
    expect(updated.quests.every((q) => q.completed)).toBe(true);
  });

  it('computes Hunter Ranks and Weekly Boss Raid HP damage', () => {
    expect(getHunterRank(1).rank).toBe('E');
    expect(getHunterRank(12).rank).toBe('A');
    expect(getHunterRank(22).rank).toBe('MONARCH');

    const w: Workout = {
      id: 'w-boss',
      name: 'Boss Raid',
      startedAt: '2026-12-22T10:00:00Z',
      completedAt: '2026-12-22T11:00:00Z',
      durationSeconds: 3600,
      totalVolumeKg: 30000,
      xpEarned: 400,
      prCount: 2,
      updatedAt: '2026-12-22T11:00:00Z',
      exercises: [],
    };
    const raid = computeWeeklyBossRaid('2026-W52', [w], 1);
    expect(raid.damageDealtKg).toBe(30000);
    expect(raid.defeated).toBe(true);
    expect(raid.remainingHpKg).toBe(0);
  });
});
