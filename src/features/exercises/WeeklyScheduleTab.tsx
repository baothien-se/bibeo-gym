import { Calendar, Sparkles } from 'lucide-react';
import {
  DAY_FULL_LABELS_VI,
  type Routine,
  type WeeklySchedule,
} from '../../domain/types';
import { SEED_WEEKLY_PRESETS } from '../../data/seed';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface WeeklyScheduleTabProps {
  schedule: WeeklySchedule;
  routines: Routine[];
  onSaveDays: (days: Record<number, string | null>) => void;
}

export function WeeklyScheduleTab({ schedule, routines, onSaveDays }: WeeklyScheduleTabProps) {
  const activeRoutines = routines.filter((r) => !r.deletedAt);

  return (
    <div className="space-y-5">
      {/* Quick Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sparkles className="h-4 w-4 text-emerald-500" />
          Áp dụng nhanh lịch tập chuẩn (1 chạm)
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SEED_WEEKLY_PRESETS.map((preset) => (
            <Card key={preset.id} className="flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold">{preset.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {preset.description}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => onSaveDays({ ...preset.days })}>
                Áp dụng lịch này
              </Button>
            </Card>
          ))}
        </div>
      </div>

      {/* Per-day manual mapping */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-emerald-500" />
          <h3 className="text-base font-bold">Tùy chỉnh từng ngày trong tuần (T2 → CN)</h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Lịch gốc này cũng là cơ sở để bộ điều phối thông minh tính toán lịch bù khi bạn nghỉ 1 ngày.
        </p>

        <div className="space-y-2.5">
          {DAY_FULL_LABELS_VI.map((dayName, idx) => (
            <div
              key={dayName}
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#232D3F] dark:bg-[#0B0F17]"
            >
              <span className="w-24 text-sm font-bold">{dayName}</span>
              <select
                aria-label={`Chọn buổi tập cho ${dayName}`}
                value={schedule.days[idx] ?? ''}
                onChange={(e) => {
                  const next = { ...schedule.days, [idx]: e.target.value || null };
                  onSaveDays(next);
                }}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#131A26]"
              >
                <option value="">Ngày nghỉ hồi phục (Rest Day)</option>
                {activeRoutines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
