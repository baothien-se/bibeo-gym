import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, TrendingUp } from 'lucide-react';
import {
  calculateEpley1RM,
  displayWeightNumber,
  formatWeight,
  getIsoWeekKey,
  isWorkingSet,
} from '../../domain/calculations';
import {
  computeMuscleBalanceRadar,
  evaluateStrengthTiers,
} from '../../domain/gamificationEngine';
import type { BodyMetric, Exercise, UserProfile, Workout } from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

interface StrengthAnalyticsTabProps {
  profile: UserProfile;
  exercises: Exercise[];
  workouts: Workout[];
  bodyMetrics: BodyMetric[];
}

export function StrengthAnalyticsTab({
  profile,
  exercises,
  workouts,
  bodyMetrics,
}: StrengthAnalyticsTabProps) {
  const validWorkouts = useMemo(
    () =>
      workouts
        .filter((w) => !w.deletedAt)
        .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()),
    [workouts]
  );

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  const trainedExerciseIds = useMemo(() => {
    const ids = new Set<string>();
    for (const w of validWorkouts) {
      for (const we of w.exercises) ids.add(we.exerciseId);
    }
    return Array.from(ids);
  }, [validWorkouts]);

  const [selectedExId, setSelectedExId] = useState<string>(
    trainedExerciseIds[0] ?? 'ex-barbell-bench-press'
  );

  const effectiveExId = trainedExerciseIds.includes(selectedExId)
    ? selectedExId
    : (trainedExerciseIds[0] ?? 'ex-barbell-bench-press');

  const exerciseChartData = useMemo(() => {
    const rows: { date: string; est1RM: number; maxWeight: number }[] = [];
    for (const w of validWorkouts) {
      const we = w.exercises.find((e) => e.exerciseId === effectiveExId);
      if (!we) continue;
      const done = we.sets.filter((s) => isWorkingSet(s));
      if (done.length === 0) continue;
      const best1Rm = Math.max(...done.map((s) => calculateEpley1RM(s.weightKg, s.reps)));
      const maxW = Math.max(...done.map((s) => s.weightKg));
      rows.push({
        date: w.completedAt.slice(5, 10),
        est1RM: displayWeightNumber(best1Rm, profile.unit),
        maxWeight: displayWeightNumber(maxW, profile.unit),
      });
    }
    return rows;
  }, [validWorkouts, effectiveExId, profile.unit]);

  const weeklyVolumeData = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of validWorkouts) {
      const wk = getIsoWeekKey(new Date(w.completedAt));
      map.set(wk, (map.get(wk) ?? 0) + w.totalVolumeKg);
    }
    return Array.from(map.entries())
      .slice(-8)
      .map(([week, volKg]) => ({
        week: week.slice(-3),
        volume: Math.round(displayWeightNumber(volKg, profile.unit)),
      }));
  }, [validWorkouts, profile.unit]);

  const latestBw = useMemo(() => {
    const sorted = bodyMetrics
      .filter((m) => !m.deletedAt && m.weightKg > 0)
      .sort((a, b) => b.date.localeCompare(a.date));
    return sorted[0]?.weightKg ?? 70;
  }, [bodyMetrics]);

  const strengthTiers = useMemo(
    () => evaluateStrengthTiers(validWorkouts, exercisesById, latestBw, profile.sex),
    [validWorkouts, exercisesById, latestBw, profile.sex]
  );

  const radarData = useMemo(
    () => computeMuscleBalanceRadar(validWorkouts, exercisesById),
    [validWorkouts, exercisesById]
  );

  return (
    <div className="space-y-5">
      {/* Exercise 1RM Trend & Weekly Volume */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-bold">Tiến bộ 1RM ước tính ({profile.unit})</h3>
            </div>
            <select
              aria-label="Chọn bài tập xem biểu đồ"
              value={effectiveExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              className="h-9 max-w-[220px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold dark:border-slate-700 dark:bg-[#0B0F17]"
            >
              {(trainedExerciseIds.length > 0 ? trainedExerciseIds : ['ex-barbell-bench-press']).map(
                (id) => (
                  <option key={id} value={id}>
                    {exercisesById[id]?.nameVi ?? id}
                  </option>
                )
              )}
            </select>
          </div>

          {exerciseChartData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-slate-500">
              Hoàn thành ít nhất 1 buổi tập để hiển thị biểu đồ sức mạnh!
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={exerciseChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} width={40} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131A26',
                      borderColor: '#232D3F',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="est1RM"
                    name={`1RM (${profile.unit})`}
                    stroke="#10B981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWeight"
                    name={`Tạ tối đa (${profile.unit})`}
                    stroke="#38BDF8"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-bold">Tổng Volume theo tuần ({profile.unit})</h3>
          {weeklyVolumeData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-slate-500">
              Chưa có dữ liệu tổng khối lượng tuần.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyVolumeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} width={52} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131A26',
                      borderColor: '#232D3F',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="volume" name={`Volume (${profile.unit})`} fill="#10B981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Strength Tiers & Muscle Balance Radar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400" />
              <h3 className="text-sm font-bold">Xếp hạng Sức mạnh Chuẩn (Big 5)</h3>
            </div>
            <Badge tone="slate">Tính theo cân nặng: {formatWeight(latestBw, profile.unit)}</Badge>
          </div>
          <div className="space-y-2">
            {strengthTiers.map((t) => (
              <div
                key={t.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#232D3F] dark:bg-[#0B0F17]"
              >
                <div>
                  <div className="text-sm font-bold">{t.labelVi}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.best1RmKg > 0
                      ? `1RM ước tính: ${formatWeight(t.best1RmKg, profile.unit)} (${t.bwRatio}× BW)`
                      : 'Chưa có dữ liệu tập bài này'}
                  </div>
                </div>
                <Badge
                  tone={
                    t.tier === 'diamond' || t.tier === 'platinum'
                      ? 'sky'
                      : t.tier === 'gold'
                        ? 'amber'
                        : t.tier === 'silver' || t.tier === 'bronze'
                          ? 'emerald'
                          : 'slate'
                  }
                >
                  {t.tierVi}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-2 lg:col-span-5">
          <h3 className="text-sm font-bold">Biểu đồ Radar Cân bằng Cơ (28 ngày)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Số working set theo 6 nhóm vận động giúp nhận biết vùng cơ đang bị tập thiếu
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <Radar
                  name="Working sets"
                  dataKey="sets"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#131A26',
                    borderColor: '#232D3F',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
