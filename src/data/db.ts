import Dexie, { type Table } from 'dexie';
import { getIsoWeekKey } from '../domain/calculations';
import { generateWeeklyQuests } from '../domain/gamificationEngine';
import type {
  ActiveWorkout,
  BodyMetric,
  CustomFood,
  Exercise,
  HydrationLog,
  NutritionLog,
  Routine,
  SyncQueueItem,
  UserProfile,
  WeeklyQuestState,
  WeeklySchedule,
  Workout,
} from '../domain/types';
import { SEED_EXERCISES, SEED_ROUTINES, SEED_WEEKLY_PRESETS } from './seed';

export class BibeoGymDB extends Dexie {
  user_profiles!: Table<UserProfile, string>;
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  weekly_schedules!: Table<WeeklySchedule, string>;
  workouts!: Table<Workout, string>;
  body_metrics!: Table<BodyMetric, string>;
  nutrition_logs!: Table<NutritionLog, string>;
  custom_foods!: Table<CustomFood, string>;
  hydration_logs!: Table<HydrationLog, string>;
  weekly_quests!: Table<WeeklyQuestState, string>;
  active_workout!: Table<ActiveWorkout, string>;
  sync_queue!: Table<SyncQueueItem, number>;

  constructor(dbName = 'bibeo_gym_db') {
    super(dbName);
    this.version(1).stores({
      user_profiles: 'id, updatedAt',
      exercises: 'id, primaryMuscle, equipment, isCustom, updatedAt',
      routines: 'id, isTemplate, updatedAt',
      weekly_schedules: 'id, updatedAt',
      workouts: 'id, completedAt, routineId, updatedAt',
      body_metrics: 'id, date, updatedAt',
      nutrition_logs: 'id, date, updatedAt',
      custom_foods: 'id, name, updatedAt',
      hydration_logs: 'id, date, updatedAt',
      weekly_quests: 'id, weekKey, updatedAt',
      active_workout: 'id',
      sync_queue: '++id, table, recordId, enqueuedAt',
    });
  }
}

export const db = new BibeoGymDB();

export const DEFAULT_PROFILE_ID = 'default-profile';
export const DEFAULT_SCHEDULE_ID = 'default-schedule';

export function createDefaultProfile(): UserProfile {
  return {
    id: DEFAULT_PROFILE_ID,
    displayName: 'Gymer',
    sex: 'male',
    heightCm: 172,
    age: 25,
    activityLevel: 'moderate',
    unit: 'kg',
    theme: 'dark',
    soundEnabled: true,
    wakeLockEnabled: true,
    defaultRestSeconds: 90,
    nutritionGoal: {
      mode: 'bulk',
      calories: 2500,
      protein: 145,
      carbs: 310,
      fat: 70,
      waterMl: 2500,
    },
    rpg: {
      totalXp: 0,
      streakWeeks: 0,
      streakShields: 1,
      lastActiveWeekKey: null,
      shieldUsedWeekKey: null,
    },
    updatedAt: new Date().toISOString(),
  };
}

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(database: BibeoGymDB = db): Promise<void> {
  if (database === db && seedPromise) return seedPromise;

  const run = async () => {
    const profileCount = await database.user_profiles.count();
    if (profileCount === 0) {
      await database.user_profiles.put(createDefaultProfile());
    }

    const exerciseCount = await database.exercises.count();
    if (exerciseCount === 0) {
      await database.exercises.bulkPut(SEED_EXERCISES);
    }

    const routineCount = await database.routines.count();
    if (routineCount === 0) {
      await database.routines.bulkPut(SEED_ROUTINES);
    }

    const scheduleCount = await database.weekly_schedules.count();
    if (scheduleCount === 0) {
      await database.weekly_schedules.put({
        id: DEFAULT_SCHEDULE_ID,
        days: { ...SEED_WEEKLY_PRESETS[0].days },
        adaptedWeekKey: null,
        adaptedPlan: null,
        updatedAt: new Date().toISOString(),
      });
    }

    const currentWeekKey = getIsoWeekKey(new Date());
    const existingQuest = await database.weekly_quests.where('weekKey').equals(currentWeekKey).first();
    if (!existingQuest) {
      const sched = await database.weekly_schedules.get(DEFAULT_SCHEDULE_ID);
      const scheduledCount = sched
        ? Object.values(sched.days).filter((v) => v !== null).length
        : 4;
      await database.weekly_quests.put(generateWeeklyQuests(currentWeekKey, scheduledCount));
    }
  };

  if (database === db) {
    seedPromise = run().finally(() => {
      seedPromise = null;
    });
    return seedPromise;
  }
  return run();
}
