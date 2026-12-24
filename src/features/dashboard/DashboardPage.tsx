import { useMemo, useState } from 'react';
import { Activity, Droplets, Flame, Play, Sparkles, Utensils } from 'lucide-react';
import { calculateMuscleRecovery, suggestWorkoutForToday } from '../../domain/recoveryEngine';
import { detectDeloadNeed } from '../../domain/overloadEngine';
import { getIsoWeekKey, toDateKey } from '../../domain/calculations';
import {
  MUSCLE_LABELS_VI,
  type AdaptedPlan,
  type Exercise,
  type HydrationLog,
  type MuscleGroup,
  type NutritionLog,
  type Routine,
  type RoutineExercise,
  type UserProfile,
  type WeeklyQuestState,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { MuscleHeatmapSvg } from '../../components/shared/MuscleHeatmapSvg';
import { RpgProfileCard } from './RpgProfileCard';
import { AdaptiveScheduleCard } from './AdaptiveScheduleCard';
import { WeeklyQuestsCard } from './WeeklyQuestsCard';

interface DashboardPageProps {
  profile: UserProfile;
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  workouts: Workout[];
  todayNutrition: NutritionLog | null;
  todayHydration: HydrationLog | null;
  weeklyQuests: WeeklyQuestState | null;
  onStartCustomWorkout: (title: string, routineId: string | null, items: RoutineExercise[]) => void;
  onApplyAdaptedPlan: (plan: AdaptedPlan) => void;
  onRevertAdaptedPlan: () => void;
  onClaimQuest: (questId: string) => void;
  onUseStreakShield: (weekKey: string) => void;
  onQuickAddWater: (ml: number) => void;
  onJumpToExercisesByMuscle: (muscle: MuscleGroup) => void;
  onJumpToNutrition: () => void;
  onDeleteWorkout: (id: string) => void;
}

export function DashboardPage({
  profile,
  exercises,
  routines,
  schedule,
  workouts,
  todayNutrition,
  todayHydration,
  weeklyQuests,
  onStartCustomWorkout,
  onApplyAdaptedPlan,
  onRevertAdaptedPlan,
  onClaimQuest,
  onUseStreakShield,
  onQuickAddWater,
  onJumpToExercisesByMuscle,
  onJumpToNutrition,
  onDeleteWorkout,
}: DashboardPageProps) {
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>('chest');
  const now = useMemo(() => new Date(), []);
  const weekKey = getIsoWeekKey(now);
  const todayKey = toDateKey(now);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  const routinesById = useMemo(
    () => Object.fromEntries(routines.filter((r) => !r.deletedAt).map((r) => [r.id, r])),
    [routines]
  );

  const activeWorkoutsList = useMemo(() => workouts.filter((w) => !w.deletedAt), [workouts]);

  const workoutsThisWeek = useMemo(
    () => activeWorkoutsList.filter((w) => getIsoWeekKey(new Date(w.completedAt)) === weekKey),
    [activeWorkoutsList, weekKey]
  );

  const recovery = useMemo(
    () => calculateMuscleRecovery(activeWorkoutsList, exercisesById, now),
    [activeWorkoutsList, exercisesById, now]
  );

  const todaySuggestion = useMemo(
    () => suggestWorkoutForToday(recovery, activeWorkoutsList, exercises, now),
    [recovery, activeWorkoutsList, exercises, now]
  );

  const deloadStatus = useMemo(
    () => detectDeloadNeed(activeWorkoutsList, now),
    [activeWorkoutsList, now]
  );

  const selectedInfo = selectedMuscle ? recovery[selectedMuscle] : null;

  const todayCalories = todayNutrition?.entries.reduce((sum, e) => sum + e.calories, 0) ?? 0;
  const todayProtein = todayNutrition?.entries.reduce((sum, e) => sum + e.protein, 0) ?? 0;
  const waterMl = todayHydration?.date === todayKey ? todayHydration.amountMl : 0;
  const waterGoal = profile.nutritionGoal.waterMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / waterGoal) * 100));
  const calPct = Math.min(
    100,
    Math.round((todayCalories / Math.max(1, profile.nutritionGoal.calories)) * 100)
  );

  return (
    <div className="space-y-5">
      <RpgProfileCard
        profile={profile}
        workoutsThisWeek={workoutsThisWeek.length}
        deloadNotice={deloadStatus.recommended ? deloadStatus.reasonVi : undefined}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left/Main Column */}
        <div className="space-y-5 xl:col-span-7">
          <AdaptiveScheduleCard
            schedule={schedule}
            routinesById={routinesById}
            exercisesById={exercisesById}
            allWorkouts={activeWorkoutsList}
            workoutsInCurrentWeek={workoutsThisWeek}
            unit={profile.unit}
            recovery={recovery}
            streakShields={profile.rpg.streakShields}
            now={now}
            onStartDayWorkout={onStartCustomWorkout}
            onApplyPlan={onApplyAdaptedPlan}
            onRevertPlan={onRevertAdaptedPlan}
            onUseStreakShield={onUseStreakShield}
            onDeleteWorkout={onDeleteWorkout}
          />

          <WeeklyQuestsCard questState={weeklyQuests} onClaimQuest={onClaimQuest} />

          {/* Quick Today Nutrition & Hydration */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-bold">Dinh dưỡng hôm nay</h3>
                </div>
                <button
                  type="button"
                  onClick={onJumpToNutrition}
                  className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400 cursor-pointer"
                >
                  Ghi bữa ăn →
                </button>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-extrabold">
                  {Math.round(todayCalories)}
                  <span className="text-xs font-medium text-slate-500">
                    {' '}
                    / {profile.nutritionGoal.calories} kcal
                  </span>
                </span>
                <Badge tone="emerald">Protein: {Math.round(todayProtein)}g</Badge>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${calPct}%` }}
                />
              </div>
              <Button variant="secondary" size="sm" className="w-full" onClick={onJumpToNutrition}>
                <Utensils className="h-3.5 w-3.5" />
                Mở nhật ký bữa ăn
              </Button>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-sky-400" />
                  <h3 className="text-sm font-bold">Nước uống hôm nay</h3>
                </div>
                <span className="text-xs font-bold text-sky-500">{waterPct}%</span>
              </div>
              <div className="text-xl font-extrabold">
                {waterMl.toLocaleString('vi-VN')}
                <span className="text-xs font-medium text-slate-500">
                  {' '}
                  / {waterGoal.toLocaleString('vi-VN')} ml
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" onClick={() => onQuickAddWater(250)}>
                  +250 ml
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onQuickAddWater(500)}>
                  +500 ml
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Right Column: Clean Muscle Recovery Heatmap + "Hôm nay tập gì?" */}
        <div className="space-y-5 xl:col-span-5">
          <Card className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold">Bản đồ Phục hồi Cơ bắp</h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Chạm trực tiếp vào từng nhóm cơ để kiểm tra độ sẵn sàng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Sẵn sàng (≥80%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Đang hồi (40–79%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Đang mỏi (&lt;40%)
              </span>
            </div>

            <MuscleHeatmapSvg
              mode="recovery"
              recovery={recovery}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={setSelectedMuscle}
            />

            {selectedInfo && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">
                      {MUSCLE_LABELS_VI[selectedInfo.muscle]}
                    </span>
                    <Badge
                      tone={
                        selectedInfo.status === 'ready'
                          ? 'emerald'
                          : selectedInfo.status === 'recovering'
                            ? 'amber'
                            : 'rose'
                      }
                    >
                      {selectedInfo.readiness}% hồi phục
                    </Badge>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    7 ngày qua: {selectedInfo.setsLast7Days} set •{' '}
                    {selectedInfo.hoursToFullRecovery > 0
                      ? `Còn ~${selectedInfo.hoursToFullRecovery}h hồi 100%`
                      : 'Sẵn sàng tập nặng'}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onJumpToExercisesByMuscle(selectedInfo.muscle)}
                >
                  Xem bài tập
                </Button>
              </div>
            )}

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Hôm nay tập gì? (Theo độ hồi phục)
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                {todaySuggestion.title}
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {todaySuggestion.reasonVi}
              </p>
              <Button
                size="sm"
                className="mt-3 w-full"
                onClick={() =>
                  onStartCustomWorkout(
                    todaySuggestion.title,
                    null,
                    todaySuggestion.exercises.map((e) => ({
                      exerciseId: e.exercise.id,
                      targetSets: e.targetSets,
                      repRangeMin: e.repRangeMin,
                      repRangeMax: e.repRangeMax,
                      restSeconds: e.restSeconds,
                    }))
                  )
                }
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Tập ngay buổi gợi ý ({todaySuggestion.exercises.length} bài)
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
