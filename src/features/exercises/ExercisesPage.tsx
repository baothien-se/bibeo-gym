import { useState } from 'react';
import type { Exercise, MuscleGroup, Routine, WeeklySchedule } from '../../domain/types';
import { ExerciseLibraryTab } from './ExerciseLibraryTab';
import { RoutineBuilderTab } from './RoutineBuilderTab';
import { WeeklyScheduleTab } from './WeeklyScheduleTab';

interface ExercisesPageProps {
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  initialMuscleFilter?: MuscleGroup | 'all';
  onSaveExercise: (ex: Omit<Exercise, 'updatedAt'>) => void;
  onDeleteExercise: (id: string) => void;
  onSaveRoutine: (r: Omit<Routine, 'updatedAt'>) => void;
  onDeleteRoutine: (id: string) => void;
  onStartRoutine: (r: Routine) => void;
  onSaveScheduleDays: (days: Record<number, string | null>) => void;
}

export function ExercisesPage({
  exercises,
  routines,
  schedule,
  initialMuscleFilter = 'all',
  onSaveExercise,
  onDeleteExercise,
  onSaveRoutine,
  onDeleteRoutine,
  onStartRoutine,
  onSaveScheduleDays,
}: ExercisesPageProps) {
  const [subTab, setSubTab] = useState<'library' | 'routines' | 'schedule'>('library');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Thư viện Bài tập & Giáo án</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            60+ bài tập song ngữ chuẩn kỹ thuật, giáo án mẫu & sắp xếp lịch tuần
          </p>
        </div>

        <div className="grid grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#232D3F] dark:bg-[#131A26]">
          {[
            { id: 'library', label: 'Bài tập' },
            { id: 'routines', label: 'Giáo án' },
            { id: 'schedule', label: 'Lịch tuần' },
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

      {subTab === 'library' && (
        <ExerciseLibraryTab
          exercises={exercises}
          initialMuscleFilter={initialMuscleFilter}
          onSaveExercise={onSaveExercise}
          onDeleteExercise={onDeleteExercise}
        />
      )}
      {subTab === 'routines' && (
        <RoutineBuilderTab
          routines={routines}
          exercises={exercises}
          onSaveRoutine={onSaveRoutine}
          onDeleteRoutine={onDeleteRoutine}
          onStartRoutine={onStartRoutine}
        />
      )}
      {subTab === 'schedule' && (
        <WeeklyScheduleTab
          schedule={schedule}
          routines={routines}
          onSaveDays={onSaveScheduleDays}
        />
      )}
    </div>
  );
}
