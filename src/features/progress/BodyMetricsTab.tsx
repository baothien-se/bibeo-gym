import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator, Plus, Scale, Trash2 } from 'lucide-react';
import {
  calculateBmi,
  calculateBmr,
  calculateMacroTargets,
  calculateTdee,
  displayWeightNumber,
  formatWeight,
  parseInputWeightToKg,
  toDateKey,
} from '../../domain/calculations';
import type {
  ActivityLevel,
  BodyMetric,
  GoalMode,
  NutritionGoal,
  Sex,
  UserProfile,
} from '../../domain/types';
import { newId } from '../../data/repository';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface BodyMetricsTabProps {
  profile: UserProfile;
  metrics: BodyMetric[];
  onSaveMetric: (metric: Omit<BodyMetric, 'updatedAt'>) => void;
  onDeleteMetric: (id: string) => void;
  onApplyNutritionGoal: (goal: NutritionGoal) => void;
}

export function BodyMetricsTab({
  profile,
  metrics,
  onSaveMetric,
  onDeleteMetric,
  onApplyNutritionGoal,
}: BodyMetricsTabProps) {
  const validMetrics = useMemo(
    () =>
      metrics
        .filter((m) => !m.deletedAt)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [metrics]
  );

  const latestWeightKg = validMetrics[validMetrics.length - 1]?.weightKg ?? 70;

  // Log form
  const [date, setDate] = useState(toDateKey(new Date()));
  const [weightInput, setWeightInput] = useState(
    String(displayWeightNumber(latestWeightKg, profile.unit))
  );
  const [bodyFat, setBodyFat] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');

  // TDEE Calculator state
  const [calcWeightKg, setCalcWeightKg] = useState(latestWeightKg);
  const [calcHeightCm, setCalcHeightCm] = useState(profile.heightCm || 172);
  const [calcAge, setCalcAge] = useState(profile.age || 25);
  const [calcSex, setCalcSex] = useState<Sex>(profile.sex);
  const [calcActivity, setCalcActivity] = useState<ActivityLevel>(profile.activityLevel);
  const [calcMode, setCalcMode] = useState<GoalMode>(profile.nutritionGoal.mode);

  const bmiInfo = calculateBmi(calcWeightKg, calcHeightCm);
  const bmr = calculateBmr(calcWeightKg, calcHeightCm, calcAge, calcSex);
  const tdee = calculateTdee(bmr, calcActivity);
  const macroSuggestion = calculateMacroTargets(tdee, calcWeightKg, calcMode);

  const chartData = validMetrics.map((m) => ({
    date: m.date.slice(5),
    weight: displayWeightNumber(m.weightKg, profile.unit),
    bodyFat: m.bodyFatPct ?? null,
  }));

  const handleAddMetric = () => {
    const val = Number.parseFloat(weightInput);
    if (!Number.isFinite(val) || val <= 0) return;
    const kg = parseInputWeightToKg(val, profile.unit);
    onSaveMetric({
      id: newId('bm'),
      date,
      weightKg: kg,
      bodyFatPct: bodyFat ? Number(bodyFat) : undefined,
      waistCm: waist ? Number(waist) : undefined,
      chestCm: chest ? Number(chest) : undefined,
      armCm: arm ? Number(arm) : undefined,
    });
    setCalcWeightKg(kg);
    setBodyFat('');
    setWaist('');
    setChest('');
    setArm('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Log Body Metric Form */}
        <Card className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-emerald-500" />
            <h3 className="text-sm font-bold">Ghi nhận Chỉ số Cơ thể</h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Ngày</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">
                Cân nặng ({profile.unit}) *
              </span>
              <input
                type="number"
                inputMode="decimal"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">% Mỡ cơ thể</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="VD: 15"
                value={bodyFat}
                onChange={(e) => setBodyFat(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Vòng eo (cm)</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="VD: 78"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Vòng ngực (cm)</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="VD: 98"
                value={chest}
                onChange={(e) => setChest(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Bắp tay (cm)</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="VD: 36"
                value={arm}
                onChange={(e) => setArm(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
          </div>

          <Button className="w-full" onClick={handleAddMetric}>
            <Plus className="h-4 w-4" /> Lưu chỉ số hôm nay
          </Button>
        </Card>

        {/* Weight Trend Chart & Recent Entries */}
        <Card className="space-y-3 lg:col-span-7">
          <h3 className="text-sm font-bold">Biểu đồ Cân nặng ({profile.unit})</h3>
          {chartData.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-slate-500">
              Nhập cân nặng đầu tiên để theo dõi đường xu hướng cơ thể.
            </div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94A3B8' }} width={40} />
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
                    dataKey="weight"
                    name={`Cân nặng (${profile.unit})`}
                    stroke="#38BDF8"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {validMetrics.length > 0 && (
            <div className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
              {[...validMetrics].reverse().slice(0, 8).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-[#0B0F17]"
                >
                  <div>
                    <span className="font-bold">{m.date}</span> •{' '}
                    <span className="font-bold text-sky-500">
                      {formatWeight(m.weightKg, profile.unit)}
                    </span>
                    {m.bodyFatPct ? ` • ${m.bodyFatPct}% mỡ` : ''}
                    {m.waistCm ? ` • Eo ${m.waistCm}cm` : ''}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMetric(m.id)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* BMI / BMR / TDEE Calculator */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-amber-400" />
          <h3 className="text-base font-bold">Máy tính BMI / BMR / TDEE & Macro (Mifflin-St Jeor)</h3>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Giới tính</span>
            <select
              value={calcSex}
              onChange={(e) => setCalcSex(e.target.value as Sex)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
            >
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Cân nặng (kg)</span>
            <input
              type="number"
              inputMode="decimal"
              value={calcWeightKg}
              onChange={(e) => setCalcWeightKg(Number(e.target.value) || 0)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Chiều cao (cm)</span>
            <input
              type="number"
              inputMode="numeric"
              value={calcHeightCm}
              onChange={(e) => setCalcHeightCm(Number(e.target.value) || 0)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Tuổi</span>
            <input
              type="number"
              inputMode="numeric"
              value={calcAge}
              onChange={(e) => setCalcAge(Number(e.target.value) || 0)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Mức vận động</span>
            <select
              value={calcActivity}
              onChange={(e) => setCalcActivity(e.target.value as ActivityLevel)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-[#0B0F17]"
            >
              <option value="sedentary">Ít vận động (×1.2)</option>
              <option value="light">Nhẹ 1-3 buổi (×1.375)</option>
              <option value="moderate">Vừa 3-5 buổi (×1.55)</option>
              <option value="active">Nặng 6-7 buổi (×1.725)</option>
              <option value="very_active">Rất nặng (×1.9)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500">Mục tiêu</span>
            <select
              value={calcMode}
              onChange={(e) => setCalcMode(e.target.value as GoalMode)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-[#0B0F17]"
            >
              <option value="bulk">Tăng cơ (+300 kcal)</option>
              <option value="maintain">Giữ cân (TDEE)</option>
              <option value="cut">Giảm mỡ (-400 kcal)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500">BMI</div>
            <div className="mt-0.5 text-xl font-extrabold">{bmiInfo.bmi}</div>
            <div className="text-[11px] text-emerald-500">{bmiInfo.categoryVi}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500">BMR (Nền)</div>
            <div className="mt-0.5 text-xl font-extrabold">{bmr} kcal</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500">TDEE (Duy trì)</div>
            <div className="mt-0.5 text-xl font-extrabold text-sky-500">{tdee} kcal</div>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Mục tiêu đề xuất
            </div>
            <div className="mt-0.5 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {macroSuggestion.calories} kcal
            </div>
            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              P {macroSuggestion.protein}g • C {macroSuggestion.carbs}g • F {macroSuggestion.fat}g
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="sky">Nước đề xuất: {macroSuggestion.waterMl} ml / ngày</Badge>
          <Button
            onClick={() =>
              onApplyNutritionGoal({
                mode: calcMode,
                ...macroSuggestion,
              })
            }
          >
            Áp dụng sang mục tiêu Dinh dưỡng
          </Button>
        </div>
      </Card>
    </div>
  );
}
