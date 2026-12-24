import type { ActivityLevel, GoalMode, Sex, WeightUnit, WorkoutExercise, WorkoutSet } from './types';

export const KG_TO_LB = 2.2046226218;

export function kgToLb(kg: number): number {
  return kg * KG_TO_LB;
}

export function lbToKg(lb: number): number {
  return lb / KG_TO_LB;
}

export function displayWeightNumber(kg: number, unit: WeightUnit): number {
  const raw = unit === 'lb' ? kgToLb(kg) : kg;
  return Math.round(raw * 10) / 10;
}

export function parseInputWeightToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return unit === 'lb' ? Math.round(lbToKg(value) * 100) / 100 : Math.round(value * 100) / 100;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  const num = displayWeightNumber(kg, unit);
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1);
  return `${formatted} ${unit}`;
}

export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function isWorkingSet(set: Pick<WorkoutSet, 'type' | 'completed'>): boolean {
  return set.completed && set.type !== 'W';
}

export function calculateSetVolume(
  set: Pick<WorkoutSet, 'weightKg' | 'reps' | 'type' | 'completed'>
): number {
  if (!isWorkingSet(set)) return 0;
  if (set.weightKg <= 0 || set.reps <= 0) return 0;
  return set.weightKg * set.reps;
}

export function calculateWorkoutVolume(exercises: WorkoutExercise[]): number {
  let total = 0;
  for (const ex of exercises) {
    for (const set of ex.sets) {
      total += calculateSetVolume(set);
    }
  }
  return Math.round(total * 10) / 10;
}

export function countCompletedWorkingSets(exercises: WorkoutExercise[]): number {
  let count = 0;
  for (const ex of exercises) {
    for (const set of ex.sets) {
      if (isWorkingSet(set)) count += 1;
    }
  }
  return count;
}

export function calculateBmi(weightKg: number, heightCm: number): { bmi: number; categoryVi: string } {
  if (weightKg <= 0 || heightCm <= 0) return { bmi: 0, categoryVi: 'Chưa xác định' };
  const h = heightCm / 100;
  const bmi = Math.round((weightKg / (h * h)) * 10) / 10;
  if (bmi < 18.5) return { bmi, categoryVi: 'Thiếu cân' };
  if (bmi < 23) return { bmi, categoryVi: 'Bình thường' };
  if (bmi < 25) return { bmi, categoryVi: 'Thừa cân nhẹ (châu Á)' };
  if (bmi < 30) return { bmi, categoryVi: 'Thừa cân / Cơ bắp dày' };
  return { bmi, categoryVi: 'Béo phì' };
}

export function calculateBmr(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return 0;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateTdee(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateMacroTargets(
  tdee: number,
  weightKg: number,
  mode: GoalMode
): { calories: number; protein: number; carbs: number; fat: number; waterMl: number } {
  const delta = mode === 'bulk' ? 300 : mode === 'cut' ? -400 : 0;
  const calories = Math.max(1200, Math.round(tdee + delta));
  const proteinPerKg = mode === 'cut' ? 2.2 : mode === 'bulk' ? 2.0 : 1.8;
  const protein = Math.round(weightKg * proteinPerKg);
  const fat = Math.round((calories * 0.25) / 9);
  const remainingKcal = Math.max(0, calories - protein * 4 - fat * 9);
  const carbs = Math.round(remainingKcal / 4);
  const waterMl = Math.max(1800, Math.round(weightKg * 35));
  return { calories, protein, carbs, fat, waterMl };
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMondayDayIndex(date: Date): number {
  return (date.getDay() + 6) % 7; // Mon=0 .. Sun=6
}

export function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekStartDate(date: Date): Date {
  const idx = getMondayDayIndex(date);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - idx);
  return start;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
