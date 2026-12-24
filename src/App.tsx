import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_PROFILE_ID,
  DEFAULT_SCHEDULE_ID,
  db,
  ensureDatabaseSeeded,
} from './data/db';
import {
  addHydration,
  addNutritionEntry,
  claimQuestReward,
  clearActiveWorkout,
  completeActiveWorkout,
  consumeStreakShield,
  copyYesterdayMeals,
  deleteBodyMetric,
  deleteExercise,
  deleteRoutine,
  deleteWorkout,
  newId,
  refreshWeeklyQuests,
  removeNutritionEntry,
  saveActiveWorkout,
  saveBodyMetric,
  saveCustomFood,
  saveExercise,
  saveProfile,
  saveRoutine,
  saveWeeklySchedule,
} from './data/repository';
import { syncWithSupabase, type SyncStatus } from './data/syncEngine';
import { isSupabaseConfigured } from './data/supabaseClient';
import { getIsoWeekKey, isWorkingSet, toDateKey } from './domain/calculations';
import type {
  ActiveWorkout,
  AdaptedPlan,
  MuscleGroup,
  NavTab,
  RoutineExercise,
  Workout,
} from './domain/types';
import { ToastProvider, useToast } from './hooks/useToast';
import { useRestAudio } from './hooks/useRestAudio';
import { AppShell } from './components/layout/AppShell';
import { PlateCalculatorModal } from './components/shared/PlateCalculatorModal';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { WorkoutPage } from './features/workout/WorkoutPage';
import { WorkoutSummaryModal } from './features/workout/WorkoutSummaryModal';
import { ExercisesPage } from './features/exercises/ExercisesPage';
import { ProgressPage } from './features/progress/ProgressPage';
import { NutritionPage } from './features/nutrition/NutritionPage';
import { SettingsModal } from './features/settings/SettingsModal';

function BibeoGymAppInner() {
  const { toast } = useToast();
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [nutritionDate, setNutritionDate] = useState(() => toDateKey(new Date()));
  const [exerciseMuscleShortcut, setExerciseMuscleShortcut] = useState<MuscleGroup | 'all'>('all');

  // Global modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [platesOpen, setPlatesOpen] = useState(false);
  const [platesInitWeight, setPlatesInitWeight] = useState<number | undefined>(undefined);
  const platesApplyCbRef = useRef<((w: number) => void) | undefined>(undefined);

  // Completed workout summary modal
  const [summaryData, setSummaryData] = useState<{
    workout: Workout;
    previousXp: number;
    newXp: number;
  } | null>(null);

  // Sync status
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: isSupabaseConfigured ? 'unauthenticated' : 'local',
    pendingCount: 0,
    lastSyncedAt: null,
    userEmail: null,
  });

  // Global Rest Timer state (persists across tab switches)
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(90);

  // Seed database on first launch
  useEffect(() => {
    void ensureDatabaseSeeded().then(async () => {
      await refreshWeeklyQuests();
      setReady(true);
      const status = await syncWithSupabase();
      setSyncStatus(status);
    });
  }, []);

  // Live IndexedDB queries
  const profile = useLiveQuery(() => db.user_profiles.get(DEFAULT_PROFILE_ID), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? [];
  const routines = useLiveQuery(() => db.routines.toArray(), []) ?? [];
  const schedule = useLiveQuery(() => db.weekly_schedules.get(DEFAULT_SCHEDULE_ID), []);
  const workouts = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const activeWorkout = useLiveQuery(() => db.active_workout.get('current'), []) ?? null;
  const bodyMetrics = useLiveQuery(() => db.body_metrics.toArray(), []) ?? [];
  const customFoods = useLiveQuery(() => db.custom_foods.toArray(), []) ?? [];
  const allNutritionLogs = useLiveQuery(() => db.nutrition_logs.toArray(), []) ?? [];
  const allHydrationLogs = useLiveQuery(() => db.hydration_logs.toArray(), []) ?? [];

  const todayKey = toDateKey(new Date());
  const currentWeekKey = getIsoWeekKey(new Date());

  const todayNutrition =
    useLiveQuery(() => db.nutrition_logs.get(`nut-${todayKey}`), [todayKey]) ?? null;
  const selectedNutrition =
    useLiveQuery(() => db.nutrition_logs.get(`nut-${nutritionDate}`), [nutritionDate]) ?? null;
  const todayHydration =
    useLiveQuery(() => db.hydration_logs.get(`hyd-${todayKey}`), [todayKey]) ?? null;
  const selectedHydration =
    useLiveQuery(() => db.hydration_logs.get(`hyd-${nutritionDate}`), [nutritionDate]) ?? null;
  const weeklyQuests =
    useLiveQuery(
      () => db.weekly_quests.where('weekKey').equals(currentWeekKey).first(),
      [currentWeekKey]
    ) ?? null;

  const restAudio = useRestAudio(profile?.soundEnabled ?? true);

  // Sync theme to document root
  useEffect(() => {
    const theme = profile?.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B0F17' : '#F8FAFC');
    }
  }, [profile?.theme]);

  // Rest countdown ticker + 3-2-1 audio cues
  useEffect(() => {
    if (restRemaining <= 0) return;
    const id = setTimeout(() => {
      const next = restRemaining - 1;
      setRestRemaining(next);
      if (next === 3 || next === 2 || next === 1) {
        restAudio.playCountdownBeep();
      } else if (next === 0) {
        restAudio.playFinishChime();
        toast('Hết giờ nghỉ! Vào set tiếp theo nào!', 'info');
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [restRemaining, restAudio, toast]);

  // Auto sync on reconnect / tab refocus
  const triggerSync = useCallback(async () => {
    const status = await syncWithSupabase();
    setSyncStatus(status);
  }, []);

  useEffect(() => {
    const onOnline = () => void triggerSync();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [triggerSync]);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  // Start workout helper pre-filling last known weights per exercise
  const startNewWorkout = useCallback(
    async (title: string, routineId: string | null, items: RoutineExercise[]) => {
      const sortedHistory = [...workouts]
        .filter((w) => !w.deletedAt)
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

      const lastWeightByEx = new Map<string, { weightKg: number; reps: number }>();
      for (const w of sortedHistory) {
        for (const we of w.exercises) {
          if (lastWeightByEx.has(we.exerciseId)) continue;
          const working = we.sets.filter((s) => isWorkingSet(s));
          if (working.length > 0) {
            lastWeightByEx.set(we.exerciseId, {
              weightKg: working[0].weightKg,
              reps: working[0].reps,
            });
          }
        }
      }

      const nowIso = new Date().toISOString();
      const active: ActiveWorkout = {
        id: 'current',
        routineId,
        name: title,
        startedAt: nowIso,
        updatedAt: nowIso,
        exercises: items.map((item) => {
          const prev = lastWeightByEx.get(item.exerciseId);
          return {
            id: newId('we'),
            exerciseId: item.exerciseId,
            restSeconds: item.restSeconds || profile?.defaultRestSeconds || 90,
            sets: Array.from({ length: item.targetSets }, () => ({
              id: newId('set'),
              type: 'N' as const,
              weightKg: prev?.weightKg ?? 0,
              reps: prev?.reps ?? item.repRangeMin,
              completed: false,
            })),
          };
        }),
      };

      await saveActiveWorkout(active);
      setActiveTab('workout');
      toast(`Đã bắt đầu: ${title}`);
    },
    [workouts, profile?.defaultRestSeconds, toast]
  );

  if (!ready || !profile || !schedule) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F17] text-slate-300">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="mt-3 text-sm font-semibold">Đang khởi tạo Bibeo Gym...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeWorkout={activeWorkout}
        restRemainingSeconds={restRemaining}
        totalXp={profile.rpg.totalXp}
        onResumeWorkout={() => setActiveTab('workout')}
        onOpenPlates={() => {
          setPlatesInitWeight(undefined);
          platesApplyCbRef.current = undefined;
          setPlatesOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        theme={profile.theme}
        onToggleTheme={() =>
          void saveProfile({ theme: profile.theme === 'dark' ? 'light' : 'dark' })
        }
        syncStatus={syncStatus}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            profile={profile}
            exercises={exercises}
            routines={routines}
            schedule={schedule}
            workouts={workouts}
            bodyMetrics={bodyMetrics}
            allNutritionLogs={allNutritionLogs}
            allHydrationLogs={allHydrationLogs}
            todayNutrition={todayNutrition}
            todayHydration={todayHydration}
            weeklyQuests={weeklyQuests}
            onStartCustomWorkout={(title, routineId, items) =>
              void startNewWorkout(title, routineId, items)
            }
            onApplyAdaptedPlan={async (plan: AdaptedPlan) => {
              await saveWeeklySchedule(schedule.days, plan);
              restAudio.playQuestClaim();
              toast(`Đã áp dụng lịch bù (bảo toàn ${plan.preservationScore}% tăng trưởng)!`);
            }}
            onRevertAdaptedPlan={async () => {
              await saveWeeklySchedule(schedule.days, null);
              toast('Đã khôi phục lịch tuần gốc.', 'info');
            }}
            onClaimQuest={async (questId) => {
              const res = await claimQuestReward(currentWeekKey, questId);
              if (res.shieldAdded > 0) {
                restAudio.playPrCrit();
                toast(`Tuyệt vời! Nhận +${res.xpAdded} XP và +1 Khiên bảo vệ chuỗi!`);
              } else if (res.xpAdded > 0) {
                restAudio.playQuestClaim();
                toast(`Đã nhận +${res.xpAdded} XP!`);
              }
            }}
            onUseStreakShield={async (wk) => {
              const ok = await consumeStreakShield(wk);
              if (ok) toast('Đã kích hoạt Khiên bảo vệ chuỗi tuần này!', 'success');
            }}
            onQuickAddWater={async (ml) => {
              await addHydration(todayKey, ml, profile.nutritionGoal.waterMl);
              restAudio.playSetHit();
              toast(`Đã ghi +${ml} ml nước uống!`);
            }}
            onJumpToExercisesByMuscle={(muscle) => {
              setExerciseMuscleShortcut(muscle);
              setActiveTab('exercises');
            }}
            onJumpToNutrition={() => setActiveTab('nutrition')}
            onJumpToWorkoutTab={() => setActiveTab('workout')}
            onDeleteWorkout={async (id) => {
              await deleteWorkout(id);
              toast('Đã xóa buổi tập khỏi lịch sử.', 'info');
            }}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutPage
            activeWorkout={activeWorkout}
            exercises={exercises}
            routines={routines}
            schedule={schedule}
            workoutsHistory={workouts}
            unit={profile.unit}
            soundEnabled={profile.soundEnabled}
            wakeLockPreferred={profile.wakeLockEnabled}
            restRemainingSeconds={restRemaining}
            restTotalSeconds={restTotal}
            onStartWorkout={(title, rId, items) => void startNewWorkout(title, rId, items)}
            onUpdateActive={(next) => void saveActiveWorkout(next)}
            onFinishWorkout={async (finalW) => {
              const res = await completeActiveWorkout(finalW);
              setRestRemaining(0);
              setSummaryData(res);
              restAudio.playPrCrit();
              toast(`Đã lưu buổi tập (+${res.workout.xpEarned} XP)!`);
            }}
            onDiscardWorkout={async () => {
              await clearActiveWorkout();
              setRestRemaining(0);
              toast('Đã hủy buổi tập.', 'info');
            }}
            onStartRestTimer={(sec) => {
              setRestTotal(sec);
              setRestRemaining(sec);
            }}
            onAdjustRestTimer={(delta) =>
              setRestRemaining((prev) => Math.max(0, prev + delta))
            }
            onSkipRestTimer={() => setRestRemaining(0)}
            onToggleSound={() => void saveProfile({ soundEnabled: !profile.soundEnabled })}
            onOpenPlatesWithWeight={(weightDisplay, onApply) => {
              setPlatesInitWeight(weightDisplay);
              platesApplyCbRef.current = onApply;
              setPlatesOpen(true);
            }}
            onPlaySetHit={restAudio.playSetHit}
            onPlayPrCrit={restAudio.playPrCrit}
          />
        )}

        {activeTab === 'exercises' && (
          <ExercisesPage
            exercises={exercises}
            routines={routines}
            schedule={schedule}
            initialMuscleFilter={exerciseMuscleShortcut}
            onSaveExercise={async (ex) => {
              await saveExercise(ex);
              toast(`Đã lưu bài tập "${ex.nameVi}"!`);
            }}
            onDeleteExercise={async (id) => {
              await deleteExercise(id);
              toast('Đã xóa bài tập cá nhân.', 'info');
            }}
            onSaveRoutine={async (r) => {
              await saveRoutine(r);
              toast(`Đã lưu giáo án "${r.name}"!`);
            }}
            onDeleteRoutine={async (id) => {
              await deleteRoutine(id);
              toast('Đã xóa giáo án.', 'info');
            }}
            onStartRoutine={(r) => void startNewWorkout(r.name, r.id, r.exercises)}
            onSaveScheduleDays={async (days) => {
              await saveWeeklySchedule(days, null);
              toast('Đã cập nhật lịch tập tuần!');
            }}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressPage
            profile={profile}
            exercises={exercises}
            routines={routines}
            schedule={schedule}
            workouts={workouts}
            bodyMetrics={bodyMetrics}
            onDeleteWorkout={async (id) => {
              await deleteWorkout(id);
              toast('Đã xóa buổi tập khỏi lịch sử.', 'info');
            }}
            onStartDayWorkout={(title, rId, items) => void startNewWorkout(title, rId, items)}
            onSaveBodyMetric={async (metric) => {
              await saveBodyMetric(metric);
              toast('Đã lưu chỉ số cơ thể!');
            }}
            onDeleteBodyMetric={async (id) => {
              await deleteBodyMetric(id);
              toast('Đã xóa bản ghi chỉ số.', 'info');
            }}
            onApplyNutritionGoal={async (goal) => {
              await saveProfile({ nutritionGoal: goal });
              toast(`Đã áp dụng mục tiêu ${goal.calories} kcal & ${goal.protein}g Protein!`);
            }}
          />
        )}

        {activeTab === 'nutrition' && (
          <NutritionPage
            selectedDate={nutritionDate}
            onDateChange={setNutritionDate}
            nutritionGoal={profile.nutritionGoal}
            nutritionLog={selectedNutrition}
            hydrationLog={selectedHydration}
            customFoods={customFoods}
            onAddEntry={async (date, entry) => {
              await addNutritionEntry(date, entry);
              toast(`Đã ghi ${entry.foodName} (+${entry.calories} kcal)`);
            }}
            onRemoveEntry={async (date, entryId) => {
              await removeNutritionEntry(date, entryId);
            }}
            onCopyYesterday={async (date) => {
              const count = await copyYesterdayMeals(date);
              if (count > 0) {
                toast(`Đã sao chép ${count} món từ hôm qua!`);
              } else {
                toast('Hôm qua chưa có dữ liệu bữa ăn để sao chép.', 'warning');
              }
            }}
            onSaveCustomFood={async (food) => {
              await saveCustomFood(food);
              toast(`Đã lưu món "${food.name}"!`);
            }}
            onUpdateGoal={async (goal) => {
              await saveProfile({ nutritionGoal: goal });
              toast('Đã cập nhật mục tiêu Dinh dưỡng!');
            }}
            onAddWater={async (date, delta) => {
              await addHydration(date, delta, profile.nutritionGoal.waterMl);
            }}
          />
        )}
      </AppShell>

      <PlateCalculatorModal
        open={platesOpen}
        onClose={() => setPlatesOpen(false)}
        unit={profile.unit}
        initialWeight={platesInitWeight}
        onApplyWeight={platesApplyCbRef.current}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        syncStatus={syncStatus}
        onUpdateProfile={(updates) => void saveProfile(updates)}
        onTriggerSync={triggerSync}
        onToast={toast}
      />

      <WorkoutSummaryModal
        open={summaryData !== null}
        onClose={() => setSummaryData(null)}
        workout={summaryData?.workout ?? null}
        previousXp={summaryData?.previousXp ?? 0}
        newXp={summaryData?.newXp ?? 0}
        exercisesById={exercisesById}
        displayName={profile.displayName}
        unit={profile.unit}
        onDownloaded={() => toast('Đã tải thẻ tổng kết PNG!')}
      />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BibeoGymAppInner />
    </ToastProvider>
  );
}
