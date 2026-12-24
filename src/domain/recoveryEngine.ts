import { isWorkingSet } from './calculations';
import {
  MUSCLE_GROUPS,
  MUSCLE_LABELS_VI,
  type Exercise,
  type MuscleGroup,
  type Workout,
} from './types';

export interface MuscleRecoveryStatus {
  muscle: MuscleGroup;
  readiness: number; // 0..100
  status: 'ready' | 'recovering' | 'fatigued';
  hoursToFullRecovery: number;
  setsLast7Days: number;
}

const LARGE_MUSCLES = new Set<MuscleGroup>(['chest', 'back', 'quads', 'hamstrings', 'glutes']);

export function getRecoveryWindowHours(muscle: MuscleGroup): number {
  return LARGE_MUSCLES.has(muscle) ? 72 : 48;
}

export function calculateMuscleRecovery(
  workouts: Workout[],
  exercisesById: Record<string, Exercise>,
  now: Date = new Date()
): Record<MuscleGroup, MuscleRecoveryStatus> {
  const nowMs = now.getTime();
  const fatigueMap: Record<MuscleGroup, number> = {} as Record<MuscleGroup, number>;
  const hoursRemainingMap: Record<MuscleGroup, number> = {} as Record<MuscleGroup, number>;
  const weeklySetsMap: Record<MuscleGroup, number> = {} as Record<MuscleGroup, number>;

  for (const m of MUSCLE_GROUPS) {
    fatigueMap[m] = 0;
    hoursRemainingMap[m] = 0;
    weeklySetsMap[m] = 0;
  }

  for (const workout of workouts) {
    if (workout.deletedAt) continue;
    const completedMs = new Date(workout.completedAt).getTime();
    if (!Number.isFinite(completedMs) || completedMs > nowMs) continue;
    const hoursElapsed = (nowMs - completedMs) / 3600000;
    if (hoursElapsed > 168) continue; // Only care about last 7 days

    for (const we of workout.exercises) {
      const ex = exercisesById[we.exerciseId];
      if (!ex) continue;
      const completedSets = we.sets.filter((s) => isWorkingSet(s));
      if (completedSets.length === 0) continue;

      weeklySetsMap[ex.primaryMuscle] += completedSets.length;
      for (const sec of ex.secondaryMuscles) {
        weeklySetsMap[sec] += completedSets.length * 0.5;
      }

      if (hoursElapsed > 96) continue;

      const avgRpe =
        completedSets.reduce((sum, s) => sum + (s.rpe ?? 8), 0) / completedSets.length;
      const rpeFactor = Math.max(0.65, 0.75 + (avgRpe - 6) * 0.08);

      const applyLoad = (muscle: MuscleGroup, basePerSet: number) => {
        const windowHrs = getRecoveryWindowHours(muscle);
        if (hoursElapsed >= windowHrs) return;
        const remainingRatio = Math.max(0, 1 - hoursElapsed / windowHrs);
        const load = completedSets.length * basePerSet * rpeFactor * remainingRatio;
        fatigueMap[muscle] += load;
        hoursRemainingMap[muscle] = Math.max(
          hoursRemainingMap[muscle],
          Math.ceil(windowHrs - hoursElapsed)
        );
      };

      applyLoad(ex.primaryMuscle, 9);
      for (const sec of ex.secondaryMuscles) {
        applyLoad(sec, 4);
      }
    }
  }

  const result = {} as Record<MuscleGroup, MuscleRecoveryStatus>;
  for (const m of MUSCLE_GROUPS) {
    const readiness = Math.max(0, Math.min(100, Math.round(100 - fatigueMap[m])));
    const status: MuscleRecoveryStatus['status'] =
      readiness >= 80 ? 'ready' : readiness >= 40 ? 'recovering' : 'fatigued';
    result[m] = {
      muscle: m,
      readiness,
      status,
      hoursToFullRecovery: readiness >= 98 ? 0 : hoursRemainingMap[m],
      setsLast7Days: Math.round(weeklySetsMap[m] * 10) / 10,
    };
  }

  return result;
}

export interface SuggestedTodayWorkout {
  targetMuscles: MuscleGroup[];
  title: string;
  reasonVi: string;
  exercises: {
    exercise: Exercise;
    targetSets: number;
    repRangeMin: number;
    repRangeMax: number;
    restSeconds: number;
  }[];
}

export function suggestWorkoutForToday(
  recovery: Record<MuscleGroup, MuscleRecoveryStatus>,
  _workouts: Workout[],
  exercises: Exercise[],
  _now: Date = new Date()
): SuggestedTodayWorkout {
  const activeExercises = exercises.filter((e) => !e.deletedAt);
  const availableMuscles = new Set(activeExercises.map((e) => e.primaryMuscle));

  const candidates = MUSCLE_GROUPS.filter((m) => availableMuscles.has(m))
    .map((m) => recovery[m])
    .sort((a, b) => {
      const aReady = a.readiness >= 80 ? 1 : 0;
      const bReady = b.readiness >= 80 ? 1 : 0;
      if (aReady !== bReady) return bReady - aReady;
      if (aReady === 1 && a.setsLast7Days !== b.setsLast7Days) {
        return a.setsLast7Days - b.setsLast7Days;
      }
      return b.readiness - a.readiness;
    });

  const readyCandidates = candidates.filter((c) => c.readiness >= 80);
  const nonFatiguedCandidates = candidates.filter((c) => c.readiness >= 50);
  const poolCandidates =
    readyCandidates.length > 0
      ? readyCandidates
      : nonFatiguedCandidates.length > 0
        ? nonFatiguedCandidates
        : candidates;

  const targetMuscles = poolCandidates.slice(0, 3).map((c) => c.muscle);
  const picked: SuggestedTodayWorkout['exercises'] = [];
  const usedIds = new Set<string>();

  for (const muscle of targetMuscles) {
    const pool = activeExercises
      .filter((e) => e.primaryMuscle === muscle && !usedIds.has(e.id))
      .sort((a, b) => Number(b.isCompound) - Number(a.isCompound));

    for (const ex of pool.slice(0, 2)) {
      usedIds.add(ex.id);
      picked.push({
        exercise: ex,
        targetSets: ex.isCompound ? 4 : 3,
        repRangeMin: ex.isCompound ? 6 : 10,
        repRangeMax: ex.isCompound ? 10 : 15,
        restSeconds: ex.isCompound ? 120 : 75,
      });
    }
  }

  const labelList = targetMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(' + ');
  return {
    targetMuscles,
    title: `Gợi ý hôm nay: ${labelList || 'Toàn thân'}`,
    reasonVi:
      targetMuscles.length > 0
        ? `Ưu tiên ${labelList} vì đang có độ hồi phục cao nhất và ít volume nhất tuần này.`
        : 'Chưa có bài tập phù hợp trong thư viện.',
    exercises: picked.slice(0, 6),
  };
}
