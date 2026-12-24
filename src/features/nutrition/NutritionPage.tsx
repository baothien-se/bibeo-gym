import { useMemo, useState } from 'react';
import {
  Copy,
  Droplets,
  Flame,
  Plus,
  Search,
  Trash2,
  Utensils,
} from 'lucide-react';
import { builtInFoodToCustomShape, VIETNAMESE_GYM_FOODS } from '../../data/seed';
import { newId } from '../../data/repository';
import { toDateKey } from '../../domain/calculations';
import type {
  CustomFood,
  HydrationLog,
  MealSlot,
  NutritionEntry,
  NutritionGoal,
  NutritionLog,
} from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

interface NutritionPageProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  nutritionGoal: NutritionGoal;
  nutritionLog: NutritionLog | null;
  hydrationLog: HydrationLog | null;
  customFoods: CustomFood[];
  onAddEntry: (date: string, entry: Omit<NutritionEntry, 'id'>) => void;
  onRemoveEntry: (date: string, entryId: string) => void;
  onCopyYesterday: (date: string) => void;
  onSaveCustomFood: (food: Omit<CustomFood, 'updatedAt'>) => void;
  onUpdateGoal: (goal: NutritionGoal) => void;
  onAddWater: (date: string, deltaMl: number) => void;
}

const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Bữa sáng' },
  { id: 'lunch', label: 'Bữa trưa' },
  { id: 'dinner', label: 'Bữa tối' },
  { id: 'snack', label: 'Bữa phụ / Trước-Sau tập' },
];

export function NutritionPage({
  selectedDate,
  onDateChange,
  nutritionGoal,
  nutritionLog,
  hydrationLog,
  customFoods,
  onAddEntry,
  onRemoveEntry,
  onCopyYesterday,
  onSaveCustomFood,
  onUpdateGoal,
  onAddWater,
}: NutritionPageProps) {
  const [pickerSlot, setPickerSlot] = useState<MealSlot | null>(null);
  const [foodQuery, setFoodQuery] = useState('');
  const [servings, setServings] = useState('1');
  const [customFoodOpen, setCustomFoodOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  // Custom food form
  const [cfName, setCfName] = useState('');
  const [cfServing, setCfServing] = useState('1 phần (100g)');
  const [cfCal, setCfCal] = useState('200');
  const [cfPro, setCfPro] = useState('20');
  const [cfCarb, setCfCarb] = useState('15');
  const [cfFat, setCfFat] = useState('6');

  // Goal edit form
  const [editGoal, setEditGoal] = useState<NutritionGoal>(nutritionGoal);

  const entries = nutritionLog?.entries ?? [];
  const totals = useMemo(
    () =>
      entries.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          carbs: acc.carbs + e.carbs,
          fat: acc.fat + e.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [entries]
  );

  const waterMl = hydrationLog?.amountMl ?? 0;
  const waterGoal = nutritionGoal.waterMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100));

  const allFoods = useMemo(() => {
    const builtIns = VIETNAMESE_GYM_FOODS.map(builtInFoodToCustomShape);
    const customs = customFoods.filter((c) => !c.deletedAt);
    return [...customs, ...builtIns];
  }, [customFoods]);

  const filteredFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    return allFoods.filter((f) => !q || f.name.toLowerCase().includes(q));
  }, [allFoods, foodQuery]);

  const handlePickFood = (food: Omit<CustomFood, 'updatedAt'>) => {
    if (!pickerSlot) return;
    const mult = Math.max(0.25, Number.parseFloat(servings) || 1);
    onAddEntry(selectedDate, {
      mealSlot: pickerSlot,
      foodName: mult === 1 ? food.name : `${food.name} (×${mult})`,
      grams: Math.round(food.servingGrams * mult),
      calories: Math.round(food.calories * mult),
      protein: Math.round(food.protein * mult * 10) / 10,
      carbs: Math.round(food.carbs * mult * 10) / 10,
      fat: Math.round(food.fat * mult * 10) / 10,
    });
    setPickerSlot(null);
    setServings('1');
    setFoodQuery('');
  };

  const handleSaveCustom = () => {
    if (!cfName.trim()) return;
    onSaveCustomFood({
      id: newId('cf'),
      name: cfName.trim(),
      servingLabel: cfServing.trim() || '1 phần',
      servingGrams: 100,
      calories: Math.max(0, Number(cfCal) || 0),
      protein: Math.max(0, Number(cfPro) || 0),
      carbs: Math.max(0, Number(cfCarb) || 0),
      fat: Math.max(0, Number(cfFat) || 0),
    });
    setCfName('');
    setCustomFoodOpen(false);
  };

  const macroRow = (label: string, current: number, target: number, colorClass: string) => {
    const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs font-semibold">
          <span>{label}</span>
          <span>
            {Math.round(current)}g / {target}g
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className={`h-full rounded-full transition-all ${colorClass}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };

  const calPct = Math.min(
    100,
    Math.round((totals.calories / Math.max(1, nutritionGoal.calories)) * 100)
  );
  const calRemaining = Math.round(nutritionGoal.calories - totals.calories);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Dinh dưỡng & Nước uống</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Theo dõi Calo, Protein/Carb/Fat với kho món ăn gym Việt Nam
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Chọn ngày dinh dưỡng"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value || toDateKey(new Date()))}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold dark:border-[#232D3F] dark:bg-[#131A26]"
          />
          <Button variant="secondary" size="sm" onClick={() => onCopyYesterday(selectedDate)}>
            <Copy className="h-3.5 w-3.5" /> Chép bữa hôm qua
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditGoal(nutritionGoal);
              setGoalModalOpen(true);
            }}
          >
            Sửa mục tiêu
          </Button>
        </div>
      </div>

      {/* Macro & Hydration Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-bold">Tổng quan Calo & Macro</h2>
            </div>
            <Badge tone={calRemaining >= 0 ? 'emerald' : 'amber'}>
              {calRemaining >= 0
                ? `Còn lại ${calRemaining} kcal`
                : `Vượt ${Math.abs(calRemaining)} kcal`}
            </Badge>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold">
                {Math.round(totals.calories)}{' '}
                <span className="text-xs font-medium text-slate-500">
                  / {nutritionGoal.calories} kcal
                </span>
              </span>
              <span className="text-xs font-bold text-amber-500">{calPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all"
                style={{ width: `${calPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {macroRow('Protein', totals.protein, nutritionGoal.protein, 'bg-emerald-500')}
            {macroRow('Carbs', totals.carbs, nutritionGoal.carbs, 'bg-sky-500')}
            {macroRow('Fat', totals.fat, nutritionGoal.fat, 'bg-amber-400')}
          </div>
        </Card>

        {/* Hydration Card */}
        <Card className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-sky-400" />
                <h2 className="text-base font-bold">Theo dõi Nước uống</h2>
              </div>
              <Badge tone="sky">{waterPct}%</Badge>
            </div>
            <div className="mt-3 text-3xl font-extrabold text-sky-500">
              {waterMl.toLocaleString('vi-VN')} ml
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Mục tiêu: {waterGoal.toLocaleString('vi-VN')} ml / ngày
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <Button variant="secondary" size="sm" onClick={() => onAddWater(selectedDate, -250)}>
              -250
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onAddWater(selectedDate, 250)}>
              +250ml
            </Button>
            <Button variant="primary" size="sm" onClick={() => onAddWater(selectedDate, 500)}>
              +500ml
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onAddWater(selectedDate, 750)}>
              +750ml
            </Button>
          </div>
        </Card>
      </div>

      {/* Meal Slots */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MEAL_SLOTS.map((slot) => {
          const slotEntries = entries.filter((e) => e.mealSlot === slot.id);
          const slotCal = slotEntries.reduce((s, e) => s + e.calories, 0);

          return (
            <Card key={slot.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-emerald-500" />
                  <h3 className="text-sm font-bold">{slot.label}</h3>
                  <span className="text-xs font-semibold text-slate-500">({slotCal} kcal)</span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={`Thêm món vào ${slot.label}`}
                  onClick={() => setPickerSlot(slot.id)}
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm món
                </Button>
              </div>

              {slotEntries.length === 0 ? (
                <p className="py-2 text-xs text-slate-400">Chưa ghi món nào cho bữa này.</p>
              ) : (
                <div className="space-y-1.5">
                  {slotEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-[#0B0F17]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold">{entry.foodName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {entry.calories} kcal • P {entry.protein}g • C {entry.carbs}g • F{' '}
                          {entry.fat}g
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Xóa ${entry.foodName}`}
                        onClick={() => onRemoveEntry(selectedDate, entry.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Food Picker Modal */}
      <Modal
        open={pickerSlot !== null}
        onClose={() => setPickerSlot(null)}
        title="Chọn thực phẩm gym Việt Nam"
        subtitle="Chỉnh số khẩu phần (0.5, 1, 1.5, 2...) rồi chạm món ăn để ghi nhanh"
      >
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm ức gà, cơm trắng, phở bò, whey..."
                value={foodQuery}
                onChange={(e) => setFoodQuery(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </div>
            <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold dark:border-slate-700 dark:bg-[#0B0F17]">
              <span>×</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0.25"
                aria-label="Số khẩu phần"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-12 bg-transparent text-center text-sm font-bold outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCustomFoodOpen(true)}
              className="text-xs font-semibold text-emerald-500 hover:underline cursor-pointer"
            >
              + Tự thêm món ăn riêng của bạn
            </button>
          </div>

          <div className="max-h-80 space-y-1.5 overflow-y-auto">
            {filteredFoods.map((food) => (
              <button
                key={food.id}
                type="button"
                onClick={() => handlePickFood(food)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-emerald-500 dark:border-[#232D3F] dark:bg-[#0B0F17] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{food.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {food.servingLabel} • P {food.protein}g • C {food.carbs}g • F {food.fat}g
                  </div>
                </div>
                <Badge tone="amber">{food.calories} kcal</Badge>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Custom Food Modal */}
      <Modal
        open={customFoodOpen}
        onClose={() => setCustomFoodOpen(false)}
        title="Lưu món ăn riêng"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-500">Tên món ăn *</span>
            <input
              type="text"
              value={cfName}
              onChange={(e) => setCfName(e.target.value)}
              placeholder="VD: Cơm ức gà tự nấu"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-500">Khẩu phần</span>
            <input
              type="text"
              value={cfServing}
              onChange={(e) => setCfServing(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Calo (kcal)</span>
              <input
                type="number"
                inputMode="decimal"
                value={cfCal}
                onChange={(e) => setCfCal(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Protein (g)</span>
              <input
                type="number"
                inputMode="decimal"
                value={cfPro}
                onChange={(e) => setCfPro(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Carbs (g)</span>
              <input
                type="number"
                inputMode="decimal"
                value={cfCarb}
                onChange={(e) => setCfCarb(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Fat (g)</span>
              <input
                type="number"
                inputMode="decimal"
                value={cfFat}
                onChange={(e) => setCfFat(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCustomFoodOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveCustom} disabled={!cfName.trim()}>
              Lưu món ăn
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Nutrition Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Chỉnh mục tiêu Calo, Macro & Nước"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Calo / ngày</span>
              <input
                type="number"
                value={editGoal.calories}
                onChange={(e) => setEditGoal({ ...editGoal, calories: Number(e.target.value) || 0 })}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Nước (ml/ngày)</span>
              <input
                type="number"
                value={editGoal.waterMl}
                onChange={(e) => setEditGoal({ ...editGoal, waterMl: Number(e.target.value) || 0 })}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Protein (g)</span>
              <input
                type="number"
                value={editGoal.protein}
                onChange={(e) => setEditGoal({ ...editGoal, protein: Number(e.target.value) || 0 })}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Carbs (g)</span>
              <input
                type="number"
                value={editGoal.carbs}
                onChange={(e) => setEditGoal({ ...editGoal, carbs: Number(e.target.value) || 0 })}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Fat (g)</span>
              <input
                type="number"
                value={editGoal.fat}
                onChange={(e) => setEditGoal({ ...editGoal, fat: Number(e.target.value) || 0 })}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setGoalModalOpen(false)}>
              Hủy
            </Button>
            <Button
              onClick={() => {
                onUpdateGoal(editGoal);
                setGoalModalOpen(false);
              }}
            >
              Lưu mục tiêu
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
