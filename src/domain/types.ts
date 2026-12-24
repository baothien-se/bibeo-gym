export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const MUSCLE_LABELS_VI: Record<MuscleGroup, string> = {
  chest: 'Ngực',
  back: 'Lưng xô',
  shoulders: 'Vai',
  biceps: 'Tay trước',
  triceps: 'Tay sau',
  quads: 'Đùi trước',
  hamstrings: 'Đùi sau',
  glutes: 'Mông',
  calves: 'Bắp chân',
  core: 'Bụng / Core',
};

export const EQUIPMENT_LIST = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'bodyweight',
  'kettlebell',
] as const;

export type Equipment = (typeof EQUIPMENT_LIST)[number];

export const EQUIPMENT_LABELS_VI: Record<Equipment, string> = {
  barbell: 'Thanh đòn',
  dumbbell: 'Tạ đơn',
  machine: 'Máy tập',
  cable: 'Dây cáp',
  bodyweight: 'Trọng lượng cơ thể',
  kettlebell: 'Tạ ấm / Dây kháng lực',
};

export type SetType = 'W' | 'N' | 'D' | 'F';
export type WeightUnit = 'kg' | 'lb';
export type ThemeMode = 'dark' | 'light';
export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalMode = 'bulk' | 'maintain' | 'cut';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const DAY_LABELS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export const DAY_FULL_LABELS_VI = [
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
  'Chủ Nhật',
] as const;

export interface SyncableRecord {
  id: string;
  userId?: string | null;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Exercise extends SyncableRecord {
  nameVi: string;
  nameEn: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  isCompound: boolean;
  instructions: string[];
  isCustom: boolean;
}

export interface RoutineExercise {
  exerciseId: string;
  targetSets: number;
  repRangeMin: number;
  repRangeMax: number;
  restSeconds: number;
}

export interface Routine extends SyncableRecord {
  name: string;
  description: string;
  isTemplate: boolean;
  exercises: RoutineExercise[];
}

export interface AdaptedDayPlan {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  label: string;
  sourceRoutineId: string | null;
  isModified: boolean;
  exercises: RoutineExercise[];
  addedExerciseIds: string[];
  trimmedExerciseIds: string[];
  estimatedMinutes: number;
  noteVi: string;
}

export interface AdaptedPlan {
  weekKey: string;
  missedDayIndex: number;
  missedRoutineName: string;
  strategy: 'shift' | 'merge' | 'rollover_next_week';
  summaryVi: string;
  preservationScore: number; // 0..100
  coveredMusclesCount: number;
  totalTargetMusclesCount: number;
  days: AdaptedDayPlan[];
  nextWeekPriorityMuscles: MuscleGroup[];
  suggestStreakShield: boolean;
  createdAt: string;
}

export interface WeeklySchedule extends SyncableRecord {
  days: Record<number, string | null>; // 0..6 -> routineId | null
  adaptedWeekKey?: string | null;
  adaptedPlan?: AdaptedPlan | null;
}

export interface WorkoutSet {
  id: string;
  type: SetType;
  weightKg: number;
  reps: number;
  rpe?: number;
  completed: boolean;
  isPr?: boolean;
  prTypes?: ('weight' | '1rm' | 'volume')[];
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes?: string;
  sets: WorkoutSet[];
}

export interface Workout extends SyncableRecord {
  routineId?: string | null;
  name: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  xpEarned: number;
  prCount: number;
  notes?: string;
  exercises: WorkoutExercise[];
}

export interface ActiveWorkout {
  id: 'current';
  routineId?: string | null;
  name: string;
  startedAt: string;
  notes?: string;
  exercises: WorkoutExercise[];
  updatedAt: string;
}

export interface BodyMetric extends SyncableRecord {
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
  thighCm?: number;
  notes?: string;
}

export interface NutritionEntry {
  id: string;
  mealSlot: MealSlot;
  foodName: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionLog extends SyncableRecord {
  date: string; // YYYY-MM-DD
  entries: NutritionEntry[];
}

export interface CustomFood extends SyncableRecord {
  name: string;
  servingLabel: string;
  servingGrams: number;
  calories: number; // per servingGrams
  protein: number;
  carbs: number;
  fat: number;
}

export interface HydrationLog extends SyncableRecord {
  date: string; // YYYY-MM-DD
  amountMl: number;
  goalMl: number;
}

export interface WeeklyQuest {
  id: string;
  type: 'workouts' | 'pr_or_volume' | 'nutrition_hydration';
  titleVi: string;
  target: number;
  current: number;
  unitVi: string;
  completed: boolean;
  claimed: boolean;
  xpReward: number;
}

export interface WeeklyQuestState extends SyncableRecord {
  weekKey: string; // YYYY-Www
  quests: WeeklyQuest[];
  bonusClaimed: boolean;
}

export interface NutritionGoal {
  mode: GoalMode;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
}

export interface RpgState {
  totalXp: number;
  streakWeeks: number;
  streakShields: number;
  lastActiveWeekKey?: string | null;
  shieldUsedWeekKey?: string | null;
}

export interface UserProfile extends SyncableRecord {
  displayName: string;
  sex: Sex;
  heightCm: number;
  age: number;
  activityLevel: ActivityLevel;
  unit: WeightUnit;
  theme: ThemeMode;
  soundEnabled: boolean;
  wakeLockEnabled: boolean;
  defaultRestSeconds: number;
  nutritionGoal: NutritionGoal;
  rpg: RpgState;
}

export type SyncTableName =
  | 'user_profiles'
  | 'exercises'
  | 'routines'
  | 'weekly_schedules'
  | 'workouts'
  | 'body_metrics'
  | 'nutrition_logs'
  | 'custom_foods'
  | 'hydration_logs'
  | 'weekly_quests';

export interface SyncQueueItem {
  id?: number;
  table: SyncTableName;
  recordId: string;
  operation: 'upsert' | 'delete';
  enqueuedAt: string;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  data: {
    user_profiles: UserProfile[];
    exercises: Exercise[];
    routines: Routine[];
    weekly_schedules: WeeklySchedule[];
    workouts: Workout[];
    body_metrics: BodyMetric[];
    nutrition_logs: NutritionLog[];
    custom_foods: CustomFood[];
    hydration_logs: HydrationLog[];
    weekly_quests: WeeklyQuestState[];
  };
}

export type NavTab = 'dashboard' | 'workout' | 'exercises' | 'progress' | 'nutrition';
