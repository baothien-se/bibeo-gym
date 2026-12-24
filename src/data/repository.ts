import {
  calculateEpley1RM,
  calculateWorkoutVolume,
  countCompletedWorkingSets,
  getIsoWeekKey,
  isWorkingSet,
  toDateKey,
} from '../domain/calculations';
import {
  calculateWorkoutXp,
  evaluateWeeklyQuests,
  generateWeeklyQuests,
} from '../domain/gamificationEngine';
import type {
  ActiveWorkout,
  AdaptedPlan,
  BodyMetric,
  CustomFood,
  Exercise,
  NutritionEntry,
  Routine,
  UserProfile,
  WeeklySchedule,
  Workout,
} from '../domain/types';
import { DEFAULT_PROFILE_ID, DEFAULT_SCHEDULE_ID, db, type BibeoGymDB } from './db';
import { enqueueSync, scheduleBackgroundSync } from './syncEngine';

export function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function saveProfile(
  updates: Partial<UserProfile>,
  database: BibeoGymDB = db
): Promise<UserProfile> {
  const current = await database.user_profiles.get(DEFAULT_PROFILE_ID);
  const next: UserProfile = {
    ...(current as UserProfile),
    ...updates,
    id: DEFAULT_PROFILE_ID,
    updatedAt: new Date().toISOString(),
  };
  await database.user_profiles.put(next);
  await enqueueSync('user_profiles', next.id, 'upsert', database);
  scheduleBackgroundSync();
  return next;
}

export async function saveExercise(
  exercise: Omit<Exercise, 'updatedAt'>,
  database: BibeoGymDB = db
): Promise<Exercise> {
  const rec: Exercise = { ...exercise, updatedAt: new Date().toISOString(), deletedAt: null };
  await database.exercises.put(rec);
  await enqueueSync('exercises', rec.id, 'upsert', database);
  scheduleBackgroundSync();
  return rec;
}

export async function deleteExercise(id: string, database: BibeoGymDB = db): Promise<void> {
  const ex = await database.exercises.get(id);
  if (!ex) return;
  const nowIso = new Date().toISOString();
  await database.exercises.put({ ...ex, deletedAt: nowIso, updatedAt: nowIso });
  await enqueueSync('exercises', id, 'delete', database);
  scheduleBackgroundSync();
}

export async function saveRoutine(
  routine: Omit<Routine, 'updatedAt'>,
  database: BibeoGymDB = db
): Promise<Routine> {
  const rec: Routine = { ...routine, updatedAt: new Date().toISOString(), deletedAt: null };
  await database.routines.put(rec);
  await enqueueSync('routines', rec.id, 'upsert', database);
  scheduleBackgroundSync();
  return rec;
}

export async function deleteRoutine(id: string, database: BibeoGymDB = db): Promise<void> {
  const r = await database.routines.get(id);
  if (!r) return;
  const nowIso = new Date().toISOString();
  await database.routines.put({ ...r, deletedAt: nowIso, updatedAt: nowIso });
  await enqueueSync('routines', id, 'delete', database);
  scheduleBackgroundSync();
}

export async function saveWeeklySchedule(
  days: Record<number, string | null>,
  adaptedPlan?: AdaptedPlan | null,
  database: BibeoGymDB = db
): Promise<WeeklySchedule> {
  const current = await database.weekly_schedules.get(DEFAULT_SCHEDULE_ID);
  const next: WeeklySchedule = {
    id: DEFAULT_SCHEDULE_ID,
    days,
    adaptedWeekKey:
      adaptedPlan === undefined
        ? current?.adaptedWeekKey ?? null
        : adaptedPlan
          ? adaptedPlan.weekKey
          : null,
    adaptedPlan: adaptedPlan === undefined ? current?.adaptedPlan ?? null : adaptedPlan,
    updatedAt: new Date().toISOString(),
  };
  await database.weekly_schedules.put(next);
  await enqueueSync('weekly_schedules', next.id, 'upsert', database);
  scheduleBackgroundSync();
  return next;
}

export async function saveActiveWorkout(
  active: ActiveWorkout,
  database: BibeoGymDB = db
): Promise<void> {
  await database.active_workout.put({
    ...active,
    id: 'current',
    updatedAt: new Date().toISOString(),
  });
}

export async function clearActiveWorkout(database: BibeoGymDB = db): Promise<void> {
  await database.active_workout.delete('current');
}

export async function completeActiveWorkout(
  active: ActiveWorkout,
  database: BibeoGymDB = db
): Promise<{ workout: Workout; previousXp: number; newXp: number }> {
  const now = new Date();
  const nowIso = now.toISOString();
  const history = (await database.workouts.toArray()).filter((w) => !w.deletedAt);

  // Build historical bests per exercise for PR detection
  const bestWeight = new Map<string, number>();
  const best1RM = new Map<string, number>();
  const bestSetVol = new Map<string, number>();

  for (const w of history) {
    for (const we of w.exercises) {
      for (const s of we.sets) {
        if (!isWorkingSet(s)) continue;
        bestWeight.set(we.exerciseId, Math.max(bestWeight.get(we.exerciseId) ?? 0, s.weightKg));
        best1RM.set(
          we.exerciseId,
          Math.max(best1RM.get(we.exerciseId) ?? 0, calculateEpley1RM(s.weightKg, s.reps))
        );
        bestSetVol.set(
          we.exerciseId,
          Math.max(bestSetVol.get(we.exerciseId) ?? 0, s.weightKg * s.reps)
        );
      }
    }
  }

  let prCount = 0;
  const annotatedExercises = active.exercises.map((we) => ({
    ...we,
    sets: we.sets.map((s) => {
      if (!isWorkingSet(s) || s.weightKg <= 0 || s.reps <= 0) {
        return { ...s, isPr: false, prTypes: [] };
      }
      const prevW = bestWeight.get(we.exerciseId) ?? 0;
      const prev1 = best1RM.get(we.exerciseId) ?? 0;
      const prevV = bestSetVol.get(we.exerciseId) ?? 0;
      const cur1 = calculateEpley1RM(s.weightKg, s.reps);
      const curV = s.weightKg * s.reps;

      const prTypes: ('weight' | '1rm' | 'volume')[] = [];
      if (prevW > 0 && s.weightKg > prevW) prTypes.push('weight');
      if (prev1 > 0 && cur1 > prev1 + 0.2) prTypes.push('1rm');
      if (prevV > 0 && curV > prevV) prTypes.push('volume');

      // Update running bests within same workout
      bestWeight.set(we.exerciseId, Math.max(prevW, s.weightKg));
      best1RM.set(we.exerciseId, Math.max(prev1, cur1));
      bestSetVol.set(we.exerciseId, Math.max(prevV, curV));

      const isPr = prTypes.length > 0;
      if (isPr) prCount += 1;
      return { ...s, isPr, prTypes };
    }),
  }));

  const durationSeconds = Math.max(
    60,
    Math.floor((now.getTime() - new Date(active.startedAt).getTime()) / 1000)
  );
  const totalVolumeKg = calculateWorkoutVolume(annotatedExercises);
  const completedSets = countCompletedWorkingSets(annotatedExercises);
  const xpEarned = calculateWorkoutXp(totalVolumeKg, prCount, completedSets);

  const workout: Workout = {
    id: newId('wk'),
    routineId: active.routineId ?? null,
    name: active.name.trim() || 'Buổi tập tự do',
    startedAt: active.startedAt,
    completedAt: nowIso,
    durationSeconds,
    totalVolumeKg,
    xpEarned,
    prCount,
    notes: active.notes,
    exercises: annotatedExercises,
    updatedAt: nowIso,
    deletedAt: null,
  };

  await database.workouts.put(workout);
  await database.active_workout.delete('current');
  await enqueueSync('workouts', workout.id, 'upsert', database);

  // Update RPG XP & weekly streak
  const profile = await database.user_profiles.get(DEFAULT_PROFILE_ID);
  const previousXp = profile?.rpg.totalXp ?? 0;
  const newXp = previousXp + xpEarned;
  const currentWeekKey = getIsoWeekKey(now);

  if (profile) {
    const prevWeek = profile.rpg.lastActiveWeekKey;
    const streakWeeks =
      prevWeek === currentWeekKey
        ? Math.max(1, profile.rpg.streakWeeks)
        : (profile.rpg.streakWeeks ?? 0) + 1;

    await saveProfile(
      {
        rpg: {
          ...profile.rpg,
          totalXp: newXp,
          streakWeeks,
          lastActiveWeekKey: currentWeekKey,
        },
      },
      database
    );
  }

  await refreshWeeklyQuests(database, now);
  scheduleBackgroundSync();

  return { workout, previousXp, newXp };
}

export async function deleteWorkout(id: string, database: BibeoGymDB = db): Promise<void> {
  const w = await database.workouts.get(id);
  if (!w) return;
  const nowIso = new Date().toISOString();
  await database.workouts.put({ ...w, deletedAt: nowIso, updatedAt: nowIso });
  await enqueueSync('workouts', id, 'delete', database);
  scheduleBackgroundSync();
}

export async function saveBodyMetric(
  metric: Omit<BodyMetric, 'updatedAt'>,
  database: BibeoGymDB = db
): Promise<BodyMetric> {
  const rec: BodyMetric = { ...metric, updatedAt: new Date().toISOString(), deletedAt: null };
  await database.body_metrics.put(rec);
  await enqueueSync('body_metrics', rec.id, 'upsert', database);
  scheduleBackgroundSync();
  return rec;
}

export async function deleteBodyMetric(id: string, database: BibeoGymDB = db): Promise<void> {
  const m = await database.body_metrics.get(id);
  if (!m) return;
  const nowIso = new Date().toISOString();
  await database.body_metrics.put({ ...m, deletedAt: nowIso, updatedAt: nowIso });
  await enqueueSync('body_metrics', id, 'delete', database);
  scheduleBackgroundSync();
}

export async function addNutritionEntry(
  date: string,
  entry: Omit<NutritionEntry, 'id'>,
  database: BibeoGymDB = db
): Promise<void> {
  const id = `nut-${date}`;
  const existing = await database.nutrition_logs.get(id);
  const fullEntry: NutritionEntry = { ...entry, id: newId('ne') };
  const next = {
    id,
    date,
    entries: [...(existing?.entries ?? []), fullEntry],
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  };
  await database.nutrition_logs.put(next);
  await enqueueSync('nutrition_logs', id, 'upsert', database);
  await refreshWeeklyQuests(database);
  scheduleBackgroundSync();
}

export async function removeNutritionEntry(
  date: string,
  entryId: string,
  database: BibeoGymDB = db
): Promise<void> {
  const id = `nut-${date}`;
  const existing = await database.nutrition_logs.get(id);
  if (!existing) return;
  const next = {
    ...existing,
    entries: existing.entries.filter((e) => e.id !== entryId),
    updatedAt: new Date().toISOString(),
  };
  await database.nutrition_logs.put(next);
  await enqueueSync('nutrition_logs', id, 'upsert', database);
  await refreshWeeklyQuests(database);
  scheduleBackgroundSync();
}

export async function copyYesterdayMeals(
  targetDate: string,
  database: BibeoGymDB = db
): Promise<number> {
  const dt = new Date(`${targetDate}T12:00:00`);
  dt.setDate(dt.getDate() - 1);
  const yKey = toDateKey(dt);
  const yLog = await database.nutrition_logs.get(`nut-${yKey}`);
  if (!yLog || yLog.entries.length === 0) return 0;

  const targetId = `nut-${targetDate}`;
  const existing = await database.nutrition_logs.get(targetId);
  const copied = yLog.entries.map((e) => ({ ...e, id: newId('ne') }));
  await database.nutrition_logs.put({
    id: targetId,
    date: targetDate,
    entries: [...(existing?.entries ?? []), ...copied],
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  });
  await enqueueSync('nutrition_logs', targetId, 'upsert', database);
  await refreshWeeklyQuests(database);
  scheduleBackgroundSync();
  return copied.length;
}

export async function saveCustomFood(
  food: Omit<CustomFood, 'updatedAt'>,
  database: BibeoGymDB = db
): Promise<CustomFood> {
  const rec: CustomFood = { ...food, updatedAt: new Date().toISOString(), deletedAt: null };
  await database.custom_foods.put(rec);
  await enqueueSync('custom_foods', rec.id, 'upsert', database);
  scheduleBackgroundSync();
  return rec;
}

export async function addHydration(
  date: string,
  deltaMl: number,
  goalMl: number,
  database: BibeoGymDB = db
): Promise<void> {
  const id = `hyd-${date}`;
  const existing = await database.hydration_logs.get(id);
  const nextAmount = Math.max(0, (existing?.amountMl ?? 0) + deltaMl);
  await database.hydration_logs.put({
    id,
    date,
    amountMl: nextAmount,
    goalMl,
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  });
  await enqueueSync('hydration_logs', id, 'upsert', database);
  await refreshWeeklyQuests(database);
  scheduleBackgroundSync();
}

export async function refreshWeeklyQuests(
  database: BibeoGymDB = db,
  now: Date = new Date()
): Promise<void> {
  const weekKey = getIsoWeekKey(now);
  const profile = await database.user_profiles.get(DEFAULT_PROFILE_ID);
  if (!profile) return;

  let qState = await database.weekly_quests.where('weekKey').equals(weekKey).first();
  if (!qState) {
    const sched = await database.weekly_schedules.get(DEFAULT_SCHEDULE_ID);
    const count = sched ? Object.values(sched.days).filter(Boolean).length : 3;
    qState = generateWeeklyQuests(weekKey, count);
  }

  const allWorkouts = await database.workouts.toArray();
  const workoutsInWeek = allWorkouts.filter(
    (w) => !w.deletedAt && getIsoWeekKey(new Date(w.completedAt)) === weekKey
  );
  const allNut = await database.nutrition_logs.toArray();
  const nutInWeek = allNut.filter(
    (n) => !n.deletedAt && getIsoWeekKey(new Date(`${n.date}T12:00:00`)) === weekKey
  );
  const allHyd = await database.hydration_logs.toArray();
  const hydInWeek = allHyd.filter(
    (h) => !h.deletedAt && getIsoWeekKey(new Date(`${h.date}T12:00:00`)) === weekKey
  );

  const updated = evaluateWeeklyQuests(
    qState,
    workoutsInWeek,
    nutInWeek,
    hydInWeek,
    profile.nutritionGoal
  );
  await database.weekly_quests.put(updated);
  await enqueueSync('weekly_quests', updated.id, 'upsert', database);
}

export async function claimQuestReward(
  weekKey: string,
  questId: string,
  database: BibeoGymDB = db
): Promise<{ xpAdded: number; shieldAdded: number }> {
  const qState = await database.weekly_quests.where('weekKey').equals(weekKey).first();
  const profile = await database.user_profiles.get(DEFAULT_PROFILE_ID);
  if (!qState || !profile) return { xpAdded: 0, shieldAdded: 0 };

  let xpAdded = 0;
  let shieldAdded = 0;
  const nextQuests = qState.quests.map((q) => {
    if (q.id === questId && q.completed && !q.claimed) {
      xpAdded += q.xpReward;
      return { ...q, claimed: true };
    }
    return q;
  });

  const allClaimed = nextQuests.every((q) => q.claimed);
  let bonusClaimed = qState.bonusClaimed;
  if (allClaimed && !bonusClaimed) {
    xpAdded += 150;
    shieldAdded = profile.rpg.streakShields < 3 ? 1 : 0;
    bonusClaimed = true;
  }

  if (xpAdded > 0 || shieldAdded > 0) {
    await database.weekly_quests.put({
      ...qState,
      quests: nextQuests,
      bonusClaimed,
      updatedAt: new Date().toISOString(),
    });
    await enqueueSync('weekly_quests', qState.id, 'upsert', database);
    await saveProfile(
      {
        rpg: {
          ...profile.rpg,
          totalXp: profile.rpg.totalXp + xpAdded,
          streakShields: Math.min(3, profile.rpg.streakShields + shieldAdded),
        },
      },
      database
    );
  }
  return { xpAdded, shieldAdded };
}

export async function consumeStreakShield(
  weekKey: string,
  database: BibeoGymDB = db
): Promise<boolean> {
  const profile = await database.user_profiles.get(DEFAULT_PROFILE_ID);
  if (!profile || profile.rpg.streakShields <= 0) return false;
  await saveProfile(
    {
      rpg: {
        ...profile.rpg,
        streakShields: profile.rpg.streakShields - 1,
        shieldUsedWeekKey: weekKey,
        lastActiveWeekKey: weekKey,
      },
    },
    database
  );
  return true;
}
