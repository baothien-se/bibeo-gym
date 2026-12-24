import { calculateEpley1RM, getIsoWeekKey, isWorkingSet } from './calculations';
import type { Exercise, Workout } from './types';

export interface OverloadSuggestion {
  action: 'increase_weight' | 'increase_reps' | 'hold';
  lastWeightKg: number;
  lastReps: number;
  targetWeightKg: number;
  targetReps: number;
  reasonVi: string;
  plateauDetected: boolean;
}

export interface DeloadStatus {
  recommended: boolean;
  consecutiveHardWeeks: number;
  reasonVi: string;
}

interface SessionSnapshot {
  completedAt: string;
  topWeightKg: number;
  minReps: number;
  avgReps: number;
  avgRpe: number;
  best1RM: number;
}

function getWeightIncrement(exercise: Exercise): number {
  if (exercise.equipment === 'barbell' || exercise.equipment === 'machine') {
    return exercise.isCompound ? 2.5 : 1.25;
  }
  if (exercise.equipment === 'dumbbell') return 2;
  return 1.25;
}

export function computeOverloadSuggestion(
  exercise: Exercise,
  workouts: Workout[],
  repRangeMin = 8,
  repRangeMax = 12
): OverloadSuggestion | null {
  const snapshots: SessionSnapshot[] = [];

  const sortedWorkouts = [...workouts]
    .filter((w) => !w.deletedAt)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

  for (const w of sortedWorkouts) {
    const we = w.exercises.find((e) => e.exerciseId === exercise.id);
    if (!we) continue;
    const working = we.sets.filter((s) => isWorkingSet(s) && s.reps > 0);
    if (working.length === 0) continue;

    const topWeightKg = Math.max(...working.map((s) => s.weightKg));
    const minReps = Math.min(...working.map((s) => s.reps));
    const avgReps = Math.round(working.reduce((sum, s) => sum + s.reps, 0) / working.length);
    const avgRpe = working.reduce((sum, s) => sum + (s.rpe ?? 8), 0) / working.length;
    const best1RM = Math.max(...working.map((s) => calculateEpley1RM(s.weightKg, s.reps)));

    snapshots.push({
      completedAt: w.completedAt,
      topWeightKg,
      minReps,
      avgReps,
      avgRpe,
      best1RM,
    });
    if (snapshots.length >= 3) break;
  }

  if (snapshots.length === 0) return null;

  const latest = snapshots[0];
  const prev = snapshots[1];

  const plateauDetected =
    snapshots.length >= 3 &&
    snapshots.every((s) => s.avgRpe >= 9) &&
    snapshots[0].best1RM <= snapshots[1].best1RM + 0.2 &&
    snapshots[1].best1RM <= snapshots[2].best1RM + 0.2;

  const step = getWeightIncrement(exercise);

  if (latest.avgRpe >= 9.5 || (prev && latest.best1RM < prev.best1RM * 0.96)) {
    return {
      action: 'hold',
      lastWeightKg: latest.topWeightKg,
      lastReps: latest.avgReps,
      targetWeightKg: latest.topWeightKg,
      targetReps: latest.avgReps,
      reasonVi: plateauDetected
        ? 'Phát hiện dấu hiệu chững tạ 3 buổi liên tiếp — giữ tạ kiểm soát form hoặc giảm tải nhẹ (Deload).'
        : 'Buổi trước đã chạm ngưỡng RPE cao — giữ nguyên mức tạ và kiểm soát form thật chắc.',
      plateauDetected,
    };
  }

  if (latest.minReps >= repRangeMax && latest.avgRpe <= 8.5) {
    const nextWeight = Math.round((latest.topWeightKg + step) * 100) / 100;
    return {
      action: 'increase_weight',
      lastWeightKg: latest.topWeightKg,
      lastReps: latest.avgReps,
      targetWeightKg: nextWeight,
      targetReps: repRangeMin,
      reasonVi: `Bạn đã vượt trần ${repRangeMax} rep thoải mái — tăng thêm +${step}kg và đặt mục tiêu ${repRangeMin} rep!`,
      plateauDetected,
    };
  }

  const nextReps = Math.min(repRangeMax + 1, latest.avgReps + 1);
  return {
    action: 'increase_reps',
    lastWeightKg: latest.topWeightKg,
    lastReps: latest.avgReps,
    targetWeightKg: latest.topWeightKg,
    targetReps: nextReps,
    reasonVi: `Giữ mức ${latest.topWeightKg}kg và cố gắng đẩy thêm +1 rep so với buổi trước.`,
    plateauDetected,
  };
}

export function detectDeloadNeed(workouts: Workout[], now: Date = new Date()): DeloadStatus {
  const valid = workouts.filter((w) => !w.deletedAt && w.totalVolumeKg > 0);
  if (valid.length < 4) {
    return { recommended: false, consecutiveHardWeeks: 0, reasonVi: '' };
  }

  const volumeByWeek = new Map<string, number>();
  for (const w of valid) {
    const wk = getIsoWeekKey(new Date(w.completedAt));
    volumeByWeek.set(wk, (volumeByWeek.get(wk) ?? 0) + w.totalVolumeKg);
  }

  // Inspect last 5 ISO weeks ending at `now`
  const recentWeeks: { weekKey: string; volume: number }[] = [];
  for (let i = 4; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 7 * 86400000);
    const wk = getIsoWeekKey(d);
    const vol = volumeByWeek.get(wk) ?? 0;
    if (!recentWeeks.some((r) => r.weekKey === wk)) {
      recentWeeks.push({ weekKey: wk, volume: vol });
    }
  }

  let consecutiveHardWeeks = 0;
  let prevVol = 0;
  for (const w of recentWeeks) {
    if (w.volume <= 0) {
      consecutiveHardWeeks = 0;
      prevVol = 0;
      continue;
    }
    if (prevVol === 0 || w.volume >= prevVol * 0.88) {
      consecutiveHardWeeks += 1;
    } else {
      // Lower-volume week counts as a natural deload
      consecutiveHardWeeks = 1;
    }
    prevVol = w.volume;
  }

  const recommended = consecutiveHardWeeks >= 4;
  return {
    recommended,
    consecutiveHardWeeks,
    reasonVi: recommended
      ? `Bạn đã duy trì cường độ cao ${consecutiveHardWeeks} tuần liên tiếp. Cân nhắc 1 tuần Deload (giảm 30–40% số set hoặc 10% tạ) để hệ thần kinh phục hồi và bứt phá mạnh hơn.`
      : '',
  };
}
