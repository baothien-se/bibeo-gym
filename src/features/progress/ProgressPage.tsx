import { useState } from 'react';
import type {
  BodyMetric,
  Exercise,
  NutritionGoal,
  Routine,
  RoutineExercise,
  UserProfile,
  WeeklySchedule,
  Workout,
} from '../../domain/types';
import { StrengthAnalyticsTab } from './StrengthAnalyticsTab';
import { WorkoutCalendarTab } from './WorkoutCalendarTab';
import { BodyMetricsTab } from './BodyMetricsTab';

interface ProgressPageProps {
  profile: UserProfile;
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  workouts: Workout[];
  bodyMetrics: BodyMetric[];
  onDeleteWorkout: (id: string) => void;
  onStartDayWorkout: (title: string, routineId: string | null, items: RoutineExercise[]) => void;
  onSaveBodyMetric: (metric: Omit<BodyMetric, 'updatedAt'>) => void;
  onDeleteBodyMetric: (id: string) => void;
  onApplyNutritionGoal: (goal: NutritionGoal) => void;
}

export function ProgressPage({
  profile,
  exercises,
  routines,
  schedule,
  workouts,
  bodyMetrics,
  onDeleteWorkout,
  onStartDayWorkout,
  onSaveBodyMetric,
  onDeleteBodyMetric,
  onApplyNutritionGoal,
}: ProgressPageProps) {
  const [subTab, setSubTab] = useState<'strength' | 'calendar' | 'body'>('strength');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Tiến độ & Chỉ số Cơ thể</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Biểu đồ 1RM, xếp hạng sức mạnh Big 5, Radar cân bằng cơ, lịch sử & TDEE
          </p>
        </div>

        <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#232D3F] dark:bg-[#131A26]">
          {[
            { id: 'strength', label: 'Sức mạnh' },
            { id: 'calendar', label: 'Lịch sử' },
            { id: 'body', label: 'Cơ thể & TDEE' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                subTab === tab.id
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'strength' && (
        <StrengthAnalyticsTab
          profile={profile}
          exercises={exercises}
          workouts={workouts}
          bodyMetrics={bodyMetrics}
        />
      )}
      {subTab === 'calendar' && (
        <WorkoutCalendarTab
          workouts={workouts}
          exercises={exercises}
          routines={routines}
          schedule={schedule}
          unit={profile.unit}
          onDeleteWorkout={onDeleteWorkout}
          onStartDayWorkout={onStartDayWorkout}
        />
      )}
      {subTab === 'body' && (
        <BodyMetricsTab
          profile={profile}
          metrics={bodyMetrics}
          onSaveMetric={onSaveBodyMetric}
          onDeleteMetric={onDeleteBodyMetric}
          onApplyNutritionGoal={onApplyNutritionGoal}
        />
      )}
    </div>
  );
}
