import {
  DAY_FULL_LABELS_VI,
  MUSCLE_LABELS_VI,
  type AdaptedDayPlan,
  type AdaptedPlan,
  type Exercise,
  type MuscleGroup,
  type Routine,
  type RoutineExercise,
  type WeeklySchedule,
} from './types';
import type { MuscleRecoveryStatus } from './recoveryEngine';

const MAX_QUALITY_SETS_PER_DAY = 22;

function getPrimaryMusclesOfExercises(
  items: RoutineExercise[],
  exercisesById: Record<string, Exercise>
): Set<MuscleGroup> {
  const set = new Set<MuscleGroup>();
  for (const item of items) {
    const ex = exercisesById[item.exerciseId];
    if (ex) set.add(ex.primaryMuscle);
  }
  return set;
}

function muscleOverlapScore(a: Set<MuscleGroup>, b: Set<MuscleGroup>): number {
  let score = 0;
  for (const m of a) {
    if (b.has(m)) score += 1;
  }
  return score;
}

function estimateMinutes(items: RoutineExercise[]): number {
  const sets = items.reduce((sum, i) => sum + i.targetSets, 0);
  if (sets === 0) return 0;
  return Math.max(25, Math.round(sets * 3 + 8));
}

function countSetsByMuscle(
  dayLists: RoutineExercise[][],
  exercisesById: Record<string, Exercise>
): Record<MuscleGroup, number> {
  const counts = {} as Record<MuscleGroup, number>;
  for (const list of dayLists) {
    for (const item of list) {
      const ex = exercisesById[item.exerciseId];
      if (!ex) continue;
      counts[ex.primaryMuscle] = (counts[ex.primaryMuscle] ?? 0) + item.targetSets;
    }
  }
  return counts;
}

export interface AdaptivePlanInput {
  schedule: WeeklySchedule;
  weekKey: string;
  missedDayIndex: number; // 0 = Mon .. 6 = Sun
  completedDayIndices: number[];
  routinesById: Record<string, Routine>;
  exercisesById: Record<string, Exercise>;
  recovery?: Record<MuscleGroup, MuscleRecoveryStatus>;
}

export function computeAdaptiveWeeklyPlan(input: AdaptivePlanInput): AdaptedPlan {
  const { schedule, weekKey, missedDayIndex, routinesById, exercisesById } = input;
  const missedRoutineId = schedule.days[missedDayIndex] ?? null;
  const missedRoutine = missedRoutineId ? routinesById[missedRoutineId] : null;
  const missedName = missedRoutine?.name ?? 'Buổi tập đã lên lịch';

  // Build baseline original weekly sets per muscle
  const originalDayExercises: RoutineExercise[][] = [];
  for (let d = 0; d < 7; d++) {
    const rId = schedule.days[d];
    const r = rId ? routinesById[rId] : null;
    originalDayExercises.push(r ? r.exercises.map((e) => ({ ...e })) : []);
  }
  const originalMuscleSets = countSetsByMuscle(originalDayExercises, exercisesById);
  const targetMuscles = Object.keys(originalMuscleSets) as MuscleGroup[];

  // Build base unchanged days for 0..missedDayIndex-1
  const makeStaticDay = (dayIndex: number, noteVi = 'Giữ nguyên lịch'): AdaptedDayPlan => {
    const rId = schedule.days[dayIndex] ?? null;
    const r = rId ? routinesById[rId] : null;
    const exs = r ? r.exercises.map((e) => ({ ...e })) : [];
    return {
      dayIndex,
      label: r ? r.name : 'Ngày nghỉ',
      sourceRoutineId: rId,
      isModified: false,
      exercises: exs,
      addedExerciseIds: [],
      trimmedExerciseIds: [],
      estimatedMinutes: estimateMinutes(exs),
      noteVi,
    };
  };

  const days: AdaptedDayPlan[] = [];
  for (let d = 0; d < missedDayIndex; d++) {
    days.push(makeStaticDay(d));
  }

  // Missed day becomes a rest day
  days.push({
    dayIndex: missedDayIndex,
    label: 'Nghỉ (Đã báo bận)',
    sourceRoutineId: null,
    isModified: true,
    exercises: [],
    addedExerciseIds: [],
    trimmedExerciseIds: [],
    estimatedMinutes: 0,
    noteVi: `Đã chuyển sang ngày nghỉ thay cho "${missedName}"`,
  });

  if (!missedRoutine || missedRoutine.exercises.length === 0) {
    for (let d = missedDayIndex + 1; d < 7; d++) {
      days.push(makeStaticDay(d));
    }
    return {
      weekKey,
      missedDayIndex,
      missedRoutineName: missedName,
      strategy: 'shift',
      summaryVi: 'Ngày này vốn là ngày nghỉ, lịch tuần của bạn không bị ảnh hưởng.',
      preservationScore: 100,
      coveredMusclesCount: targetMuscles.length,
      totalTargetMusclesCount: targetMuscles.length,
      days,
      nextWeekPriorityMuscles: [],
      suggestStreakShield: false,
      createdAt: new Date().toISOString(),
    };
  }

  // Collect remaining days after missedDayIndex
  const remainingIndices: number[] = [];
  for (let d = missedDayIndex + 1; d < 7; d++) remainingIndices.push(d);

  // Case C: No remaining days left in week (missed Sunday)
  if (remainingIndices.length === 0) {
    const missedMuscles = Array.from(
      getPrimaryMusclesOfExercises(missedRoutine.exercises, exercisesById)
    );
    const muscleText = missedMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(', ');
    const preserved = countSetsByMuscle(
      days.map((d) => d.exercises),
      exercisesById
    );
    const totalOrig = Object.values(originalMuscleSets).reduce((a, b) => a + b, 0) || 1;
    const totalPres = Object.values(preserved).reduce((a, b) => a + b, 0);

    return {
      weekKey,
      missedDayIndex,
      missedRoutineName: missedName,
      strategy: 'rollover_next_week',
      summaryVi: `Hôm nay là Chủ Nhật (hết tuần). Hệ thống đề xuất ưu tiên tập ${muscleText || missedName} vào Thứ 2 tuần sau và dùng Khiên giữ chuỗi để bảo toàn thành tích.`,
      preservationScore: Math.min(100, Math.round((totalPres / totalOrig) * 100)),
      coveredMusclesCount: targetMuscles.filter((m) => (preserved[m] ?? 0) > 0).length,
      totalTargetMusclesCount: targetMuscles.length,
      days,
      nextWeekPriorityMuscles: missedMuscles,
      suggestStreakShield: true,
      createdAt: new Date().toISOString(),
    };
  }

  // Sessions that still need to run in the remaining days (missed routine + originally scheduled remaining routines)
  const sessionsToPlace: { routineId: string; routine: Routine }[] = [
    { routineId: missedRoutine.id, routine: missedRoutine },
  ];
  for (const d of remainingIndices) {
    const rId = schedule.days[d];
    if (rId && routinesById[rId]) {
      sessionsToPlace.push({ routineId: rId, routine: routinesById[rId] });
    }
  }

  // Case A: Smart Shift (remaining days >= sessionsToPlace.length -> at least 1 free rest day available)
  if (remainingIndices.length >= sessionsToPlace.length) {
    const prevDayMuscles =
      missedDayIndex > 0
        ? getPrimaryMusclesOfExercises(days[missedDayIndex - 1].exercises, exercisesById)
        : new Set<MuscleGroup>();

    // Generate combinations of day slots for sessionsToPlace while keeping relative order
    const bestAssignment = findBestShiftAssignment(
      remainingIndices,
      sessionsToPlace,
      prevDayMuscles,
      exercisesById
    );

    for (const d of remainingIndices) {
      const assigned = bestAssignment.get(d) ?? null;
      const origId = schedule.days[d] ?? null;
      if (assigned) {
        const exs = assigned.routine.exercises.map((e) => ({ ...e }));
        const shifted = assigned.routineId !== origId;
        days.push({
          dayIndex: d,
          label: assigned.routine.name,
          sourceRoutineId: assigned.routineId,
          isModified: shifted,
          exercises: exs,
          addedExerciseIds: [],
          trimmedExerciseIds: [],
          estimatedMinutes: estimateMinutes(exs),
          noteVi: shifted
            ? `Dời "${assigned.routine.name}" sang ${DAY_FULL_LABELS_VI[d]} (dùng ngày nghỉ dự phòng)`
            : 'Giữ nguyên lịch',
        });
      } else {
        days.push({
          dayIndex: d,
          label: 'Ngày nghỉ',
          sourceRoutineId: null,
          isModified: origId !== null,
          exercises: [],
          addedExerciseIds: [],
          trimmedExerciseIds: [],
          estimatedMinutes: 0,
          noteVi: 'Ngày nghỉ hồi phục',
        });
      }
    }

    return {
      weekKey,
      missedDayIndex,
      missedRoutineName: missedName,
      strategy: 'shift',
      summaryVi: `Dịch chuyển thông minh bằng ngày nghỉ trống trong tuần: bảo toàn 100% số buổi, 100% volume và tránh trùng nhóm cơ chính liên tiếp.`,
      preservationScore: 100,
      coveredMusclesCount: targetMuscles.length,
      totalTargetMusclesCount: targetMuscles.length,
      days,
      nextWeekPriorityMuscles: [],
      suggestStreakShield: false,
      createdAt: new Date().toISOString(),
    };
  }

  // Case B: Smart Hypertrophy Merge (no free rest day left in remaining days -> redistribute missed routine compounds)
  const remainingPlans: AdaptedDayPlan[] = remainingIndices.map((d) => {
    const rId = schedule.days[d]!;
    const r = routinesById[rId]!;
    const exs = r.exercises.map((e) => ({ ...e }));
    return {
      dayIndex: d,
      label: r.name,
      sourceRoutineId: rId,
      isModified: false,
      exercises: exs,
      addedExerciseIds: [],
      trimmedExerciseIds: [],
      estimatedMinutes: estimateMinutes(exs),
      noteVi: 'Giữ nguyên lịch',
    };
  });

  // Prioritize missed exercises: Compounds first, then isolations covering muscles not already hit in remaining days
  const remainingMuscles = new Set<MuscleGroup>();
  for (const rp of remainingPlans) {
    for (const m of getPrimaryMusclesOfExercises(rp.exercises, exercisesById)) {
      remainingMuscles.add(m);
    }
  }

  const missedSorted = [...missedRoutine.exercises].sort((a, b) => {
    const exA = exercisesById[a.exerciseId];
    const exB = exercisesById[b.exerciseId];
    const compDiff = Number(exB?.isCompound ?? false) - Number(exA?.isCompound ?? false);
    if (compDiff !== 0) return compDiff;
    const uncoveredA = exA && !remainingMuscles.has(exA.primaryMuscle) ? 1 : 0;
    const uncoveredB = exB && !remainingMuscles.has(exB.primaryMuscle) ? 1 : 0;
    return uncoveredB - uncoveredA;
  });

  for (const missedEx of missedSorted) {
    const exMeta = exercisesById[missedEx.exerciseId];
    if (!exMeta) continue;

    // Pick remaining day with lowest conflict & lowest current set count (avoid duplicates)
    const eligibleDays = remainingPlans
      .filter((rp) => !rp.exercises.some((e) => e.exerciseId === missedEx.exerciseId))
      .sort((a, b) => {
        const musA = getPrimaryMusclesOfExercises(a.exercises, exercisesById);
        const musB = getPrimaryMusclesOfExercises(b.exercises, exercisesById);
        const conflictA = musA.has(exMeta.primaryMuscle) ? 1 : 0;
        const conflictB = musB.has(exMeta.primaryMuscle) ? 1 : 0;
        if (conflictA !== conflictB) return conflictA - conflictB;
        const setsA = a.exercises.reduce((s, e) => s + e.targetSets, 0);
        const setsB = b.exercises.reduce((s, e) => s + e.targetSets, 0);
        return setsA - setsB;
      });

    const targetDay = eligibleDays[0];
    if (!targetDay) continue;

    // Add 3 quality sets for compound or 2 sets for isolation
    const setsToAdd = exMeta.isCompound
      ? Math.min(3, Math.max(2, missedEx.targetSets))
      : Math.min(2, missedEx.targetSets);

    // If adding exceeds MAX_QUALITY_SETS_PER_DAY, try trimming 1 set from non-added isolation exercises (keeping >= 2 sets)
    const currentSets = targetDay.exercises.reduce((s, e) => s + e.targetSets, 0);
    let neededTrim = currentSets + setsToAdd - MAX_QUALITY_SETS_PER_DAY;

    if (neededTrim > 0) {
      for (const existing of targetDay.exercises) {
        if (neededTrim <= 0) break;
        const existingMeta = exercisesById[existing.exerciseId];
        const isNewlyAdded = targetDay.addedExerciseIds.includes(existing.exerciseId);
        if (!isNewlyAdded && existingMeta && !existingMeta.isCompound && existing.targetSets > 2) {
          existing.targetSets -= 1;
          neededTrim -= 1;
          if (!targetDay.trimmedExerciseIds.includes(existing.exerciseId)) {
            targetDay.trimmedExerciseIds.push(existing.exerciseId);
          }
        }
      }
    }

    const updatedSets = targetDay.exercises.reduce((s, e) => s + e.targetSets, 0);
    // Only add if it fits cleanly within quality cap (always fit key compound by adjusting to remaining room >= 2)
    const room = MAX_QUALITY_SETS_PER_DAY - updatedSets;
    const finalSets = Math.min(setsToAdd, room);
    if (finalSets >= 2) {
      // Place compounds near the front (after index 1), isolations at the end
      const inserted: RoutineExercise = { ...missedEx, targetSets: finalSets };
      if (exMeta.isCompound) {
        targetDay.exercises.splice(Math.min(1, targetDay.exercises.length), 0, inserted);
      } else {
        targetDay.exercises.push(inserted);
      }
      targetDay.addedExerciseIds.push(missedEx.exerciseId);
      targetDay.isModified = true;
    }
  }

  for (const rp of remainingPlans) {
    if (rp.isModified) {
      const addedNames = rp.addedExerciseIds
        .map((id) => exercisesById[id]?.nameVi)
        .filter(Boolean)
        .join(', ');
      rp.label = `${rp.label} + Bù ${missedName}`;
      rp.noteVi = `Ghép ưu tiên: ${addedNames}${
        rp.trimmedExerciseIds.length > 0 ? ' • Đã tinh gọn bài phụ để tránh quá tải' : ''
      }`;
    }
    rp.estimatedMinutes = estimateMinutes(rp.exercises);
    days.push(rp);
  }

  const finalMuscleSets = countSetsByMuscle(
    days.map((d) => d.exercises),
    exercisesById
  );
  let preservedWeighted = 0;
  let totalTargetSets = 0;
  let coveredMuscles = 0;

  for (const m of targetMuscles) {
    const orig = originalMuscleSets[m] ?? 0;
    const nowSets = finalMuscleSets[m] ?? 0;
    totalTargetSets += orig;
    preservedWeighted += Math.min(orig, nowSets);
    if (nowSets >= Math.max(2, Math.round(orig * 0.6))) {
      coveredMuscles += 1;
    }
  }

  const preservationScore =
    totalTargetSets > 0 ? Math.min(100, Math.round((preservedWeighted / totalTargetSets) * 100)) : 100;

  return {
    weekKey,
    missedDayIndex,
    missedRoutineName: missedName,
    strategy: 'merge',
    summaryVi: `Tái phân bổ thông minh (không còn ngày nghỉ trống): ghép các bài đa khớp chủ lực của "${missedName}" vào các buổi còn lại và tinh gọn bài phụ để giữ dưới ${MAX_QUALITY_SETS_PER_DAY} set/buổi, bảo toàn ${preservationScore}% volume tăng trưởng.`,
    preservationScore,
    coveredMusclesCount: coveredMuscles,
    totalTargetMusclesCount: targetMuscles.length,
    days,
    nextWeekPriorityMuscles: [],
    suggestStreakShield: false,
    createdAt: new Date().toISOString(),
  };
}

function findBestShiftAssignment(
  daySlots: number[],
  sessions: { routineId: string; routine: Routine }[],
  prevDayMuscles: Set<MuscleGroup>,
  exercisesById: Record<string, Exercise>
): Map<number, { routineId: string; routine: Routine }> {
  let bestScore = Number.POSITIVE_INFINITY;
  let bestIndices: number[] = daySlots.slice(0, sessions.length);

  // Backtrack combinations of choosing `sessions.length` slots out of `daySlots` (max C(6,k) <= 20, instant!)
  const chosen: number[] = [];
  const dfs = (slotIdx: number, sessionIdx: number) => {
    if (sessionIdx === sessions.length) {
      let penalty = 0;
      for (let i = 0; i < chosen.length; i++) {
        const day = chosen[i];
        const muscles = getPrimaryMusclesOfExercises(sessions[i].routine.exercises, exercisesById);
        if (i === 0 && day === daySlots[0]) {
          penalty += muscleOverlapScore(prevDayMuscles, muscles) * 10;
        }
        if (i > 0 && chosen[i] === chosen[i - 1] + 1) {
          const prevM = getPrimaryMusclesOfExercises(
            sessions[i - 1].routine.exercises,
            exercisesById
          );
          penalty += muscleOverlapScore(prevM, muscles) * 10;
        }
        // Slight preference for packing earlier when penalty ties
        penalty += day * 0.1;
      }
      if (penalty < bestScore) {
        bestScore = penalty;
        bestIndices = [...chosen];
      }
      return;
    }
    const remainingNeeded = sessions.length - sessionIdx;
    for (let i = slotIdx; i <= daySlots.length - remainingNeeded; i++) {
      chosen.push(daySlots[i]);
      dfs(i + 1, sessionIdx + 1);
      chosen.pop();
    }
  };

  dfs(0, 0);
  const map = new Map<number, { routineId: string; routine: Routine }>();
  for (let i = 0; i < sessions.length; i++) {
    map.set(bestIndices[i], sessions[i]);
  }
  return map;
}
