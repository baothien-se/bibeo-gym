import { useMemo, useState } from 'react';
import { Activity, Droplets, Flame, Play, Sparkles, Utensils } from 'lucide-react';
import { calculateMuscleRecovery, suggestWorkoutForToday } from '../../domain/recoveryEngine';
import { detectDeloadNeed } from '../../domain/overloadEngine';
import {
  computeRpgAttributes,
  computeWeeklyBossRaid,
  getLevelInfo,
} from '../../domain/gamificationEngine';
import { getIsoWeekKey, toDateKey } from '../../domain/calculations';
import {
  MUSCLE_LABELS_VI,
  type AdaptedPlan,
  type BodyMetric,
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
import { MuscleAnatomy3D } from '../../components/shared/MuscleAnatomy3D';
import { RpgProfileCard } from './RpgProfileCard';
import { WeeklyBossRaidCard } from './WeeklyBossRaidCard';
import { AdaptiveScheduleCard } from './AdaptiveScheduleCard';
import { WeeklyQuestsCard } from './WeeklyQuestsCard';

interface DashboardPageProps {
  profile: UserProfile;
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  workouts: Workout[];
  bodyMetrics: BodyMetric[];
  allNutritionLogs: NutritionLog[];
  allHydrationLogs: HydrationLog[];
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
  onJumpToWorkoutTab: () => void;
  onDeleteWorkout: (id: string) => void;
}

export function DashboardPage({
  profile,
  exercises,
  routines,
  schedule,
  workouts,
  bodyMetrics,
  allNutritionLogs,
  allHydrationLogs,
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
  onJumpToWorkoutTab,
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

  const latestBw = useMemo(() => {
    const sorted = bodyMetrics
      .filter((m) => !m.deletedAt && m.weightKg > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0]?.weightKg ?? 70;
  }, [bodyMetrics]);

  const levelInfo = useMemo(() => getLevelInfo(profile.rpg.totalXp), [profile.rpg.totalXp]);

  const attributes = useMemo(
    () =>
      computeRpgAttributes(
        activeWorkoutsList,
        exercisesById,
        allNutritionLogs,
        allHydrationLogs,
        profile,
        latestBw,
        now
      ),
    [activeWorkoutsList, exercisesById, allNutritionLogs, allHydrationLogs, profile, latestBw, now]
  );

  const bossRaid = useMemo(
    () => computeWeeklyBossRaid(weekKey, workoutsThisWeek, levelInfo.level),
    [weekKey, workoutsThisWeek, levelInfo.level]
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
        attributes={attributes}
        workoutsThisWeek={workoutsThisWeek.length}
        deloadNotice={deloadStatus.recommended ? deloadStatus.reasonVi : undefined}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left/Main Column */}
        <div className="space-y-5 xl:col-span-7">
          <WeeklyBossRaidCard raid={bossRaid} onEnterRaid={onJumpToWorkoutTab} />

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
                  <h3 className="text-sm font-bold">Năng lượng hôm nay</h3>
                </div>
                <button
                  type="button"
                  onClick={onJumpToNutrition}
                  className="text-xs font-bold text-cyan-500 hover:underline cursor-pointer"
                >
                  Ghi bữa ăn →
                </button>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-xl font-black">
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
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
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
                  <Droplets className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-bold">Hồi lực nước uống</h3>
                </div>
                <span className="font-display text-xs font-black text-cyan-400">{waterPct}%</span>
              </div>
              <div className="font-display text-xl font-black">
                {waterMl.toLocaleString('vi-VN')}
                <span className="text-xs font-medium text-slate-500">
                  {' '}
                  / {waterGoal.toLocaleString('vi-VN')} ml
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all"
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

        {/* Right Column: Interactive 3D Sculpted Muscle Anatomy + "Hôm nay tập gì?" */}
        <div className="space-y-5 xl:col-span-5">
          <Card className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-cyan-400" />
                  <h2 className="font-display text-sm font-black tracking-wide uppercase sm:text-base">
                    Giải phẫu Cơ bắp 3D
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Xoay 360° & chạm trực tiếp từng bó cơ để soi độ hồi phục thực tế
                </p>
              </div>
            </div>

            <MuscleAnatomy3D
              mode="recovery"
              recovery={recovery}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={setSelectedMuscle}
              heightClass="h-[370px] sm:h-[420px]"
            />

            {selectedInfo && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/25 bg-slate-50 p-3 dark:bg-[#070C17]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">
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
                      : 'Sẵn sàng chiến đấu 100%'}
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

            {/* Smart "Hôm nay tập gì?" Dungeon Recommendation */}
            <div className="rounded-xl border border-cyan-500/35 bg-gradient-to-br from-cyan-500/12 via-emerald-500/10 to-violet-500/10 p-3.5">
              <div className="font-display flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-cyan-600 uppercase dark:text-cyan-300">
                <Sparkles className="h-4 w-4" />
                [SYSTEM QUEST] Gợi ý Phó bản hôm nay
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {todaySuggestion.title}
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {todaySuggestion.reasonVi}
              </p>
              <Button
                variant="cyber"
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
                Vào phó bản gợi ý ({todaySuggestion.exercises.length} bài)
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
