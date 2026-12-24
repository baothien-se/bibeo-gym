import { calculateEpley1RM, isWorkingSet } from './calculations';
import type {
  Exercise,
  HydrationLog,
  NutritionGoal,
  NutritionLog,
  Sex,
  UserProfile,
  WeeklyQuestState,
  Workout,
} from './types';

export function calculateWorkoutXp(
  totalVolumeKg: number,
  prCount: number,
  completedWorkingSets: number
): number {
  const base = 100;
  const volumeXp = Math.min(300, Math.floor(Math.max(0, totalVolumeKg) / 200));
  const prXp = Math.max(0, prCount) * 50;
  const setXp = Math.max(0, completedWorkingSets) * 10;
  return base + volumeXp + prXp + setXp;
}

export interface LevelInfo {
  level: number;
  titleVi: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export function getRankTitle(level: number): string {
  if (level <= 2) return 'Tân Binh';
  if (level <= 5) return 'Người Tập Sắt';
  if (level <= 9) return 'Chiến Binh Sắt';
  if (level <= 14) return 'Kẻ Phá Giới Hạn';
  if (level <= 19) return 'Titan Phòng Gym';
  return 'Huyền Thoại Sắt';
}

export function getLevelInfo(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = Math.floor(Math.sqrt(safeXp / 250)) + 1;
  const floorXp = (level - 1) * (level - 1) * 250;
  const ceilXp = level * level * 250;
  const span = Math.max(1, ceilXp - floorXp);
  const progressPct = Math.min(100, Math.round(((safeXp - floorXp) / span) * 100));

  return {
    level,
    titleVi: getRankTitle(level),
    currentLevelXp: safeXp - floorXp,
    nextLevelXp: span,
    progressPct,
  };
}

interface VolumeAnchor {
  kg: number;
  labelVi: string;
  emoji: string;
}

const VOLUME_ANCHORS: VolumeAnchor[] = [
  { kg: 130000, labelVi: 'con cá voi xanh', emoji: '🐋' },
  { kg: 12000, labelVi: 'chiếc xe buýt thành phố', emoji: '🚌' },
  { kg: 6000, labelVi: 'con voi châu Phi', emoji: '🐘' },
  { kg: 1400, labelVi: 'chiếc ô tô sedan', emoji: '🚗' },
  { kg: 300, labelVi: 'cây đàn đại dương cầm', emoji: '🎹' },
  { kg: 100, labelVi: 'chiếc xe máy Honda Wave', emoji: '🛵' },
];

export function getFunVolumeComparison(totalVolumeKg: number): {
  labelVi: string;
  emoji: string;
  count: number;
  descriptionVi: string;
} {
  const safeVol = Math.max(0, Math.round(totalVolumeKg));
  const formattedVol = safeVol.toLocaleString('vi-VN');
  if (safeVol < 100) {
    return {
      labelVi: 'tạ tay phòng gym',
      emoji: '🏋️',
      count: Math.max(1, Math.round(safeVol / 20)),
      descriptionVi: `Bạn đã nâng tổng cộng ${formattedVol} kg — khởi đầu cực kỳ gọn gàng!`,
    };
  }

  const chosen =
    VOLUME_ANCHORS.find((a) => safeVol >= a.kg * 0.9) ?? VOLUME_ANCHORS[VOLUME_ANCHORS.length - 1];
  const count = Math.round((safeVol / chosen.kg) * 10) / 10;
  return {
    labelVi: chosen.labelVi,
    emoji: chosen.emoji,
    count,
    descriptionVi: `Bạn đã nâng ${formattedVol} kg — tương đương ${count} ${chosen.labelVi} ${chosen.emoji}!`,
  };
}

export type StrengthTierKey = 'unranked' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface StrengthTierResult {
  key: 'bench' | 'squat' | 'deadlift' | 'ohp' | 'row';
  labelVi: string;
  best1RmKg: number;
  bwRatio: number;
  tier: StrengthTierKey;
  tierVi: string;
  nextRatio: number | null;
}

const BIG5_STANDARDS: {
  key: StrengthTierResult['key'];
  labelVi: string;
  matchTerms: string[];
  male: [number, number, number, number, number]; // bronze, silver, gold, platinum, diamond
  female: [number, number, number, number, number];
}[] = [
  {
    key: 'bench',
    labelVi: 'Đẩy ngực ngang (Bench)',
    matchTerms: ['bench press', 'đẩy ngực ngang'],
    male: [0.65, 0.9, 1.15, 1.3, 1.6],
    female: [0.35, 0.55, 0.75, 0.95, 1.15],
  },
  {
    key: 'squat',
    labelVi: 'Gánh đùi (Squat)',
    matchTerms: ['back squat', 'gánh đùi'],
    male: [0.85, 1.2, 1.5, 1.85, 2.25],
    female: [0.6, 0.85, 1.15, 1.45, 1.75],
  },
  {
    key: 'deadlift',
    labelVi: 'Kéo tạ chết (Deadlift)',
    matchTerms: ['deadlift', 'kéo tạ chết'],
    male: [1.0, 1.4, 1.8, 2.2, 2.6],
    female: [0.75, 1.05, 1.35, 1.7, 2.05],
  },
  {
    key: 'ohp',
    labelVi: 'Đẩy vai đứng (OHP)',
    matchTerms: ['overhead press', 'đẩy vai thanh đòn'],
    male: [0.45, 0.6, 0.75, 0.95, 1.15],
    female: [0.25, 0.4, 0.55, 0.7, 0.85],
  },
  {
    key: 'row',
    labelVi: 'Kéo xô gập người (Row)',
    matchTerms: ['barbell row', 'kéo xô thanh đòn'],
    male: [0.6, 0.85, 1.05, 1.25, 1.5],
    female: [0.4, 0.55, 0.75, 0.95, 1.15],
  },
];

const TIER_META: { key: StrengthTierKey; labelVi: string }[] = [
  { key: 'bronze', labelVi: 'Đồng' },
  { key: 'silver', labelVi: 'Bạc' },
  { key: 'gold', labelVi: 'Vàng' },
  { key: 'platinum', labelVi: 'Bạch Kim' },
  { key: 'diamond', labelVi: 'Kim Cương' },
];

export function evaluateStrengthTiers(
  workouts: Workout[],
  exercisesById: Record<string, Exercise>,
  bodyWeightKg: number,
  sex: Sex
): StrengthTierResult[] {
  const safeBw = Math.max(35, bodyWeightKg || 70);
  return BIG5_STANDARDS.map((std) => {
    let best1RmKg = 0;
    for (const w of workouts) {
      if (w.deletedAt) continue;
      for (const we of w.exercises) {
        const ex = exercisesById[we.exerciseId];
        if (!ex) continue;
        const hay = `${ex.nameEn} ${ex.nameVi}`.toLowerCase();
        if (!std.matchTerms.some((t) => hay.includes(t))) continue;
        for (const s of we.sets) {
          if (!isWorkingSet(s)) continue;
          const est = calculateEpley1RM(s.weightKg, s.reps);
          if (est > best1RmKg) best1RmKg = est;
        }
      }
    }

    const bwRatio = Math.round((best1RmKg / safeBw) * 100) / 100;
    const thresholds = sex === 'male' ? std.male : std.female;

    if (best1RmKg <= 0) {
      return {
        key: std.key,
        labelVi: std.labelVi,
        best1RmKg: 0,
        bwRatio: 0,
        tier: 'unranked',
        tierVi: 'Chưa xếp hạng',
        nextRatio: thresholds[0],
      };
    }

    let tierIndex = -1;
    for (let i = 0; i < thresholds.length; i++) {
      if (bwRatio >= thresholds[i]) tierIndex = i;
    }

    if (tierIndex < 0) {
      return {
        key: std.key,
        labelVi: std.labelVi,
        best1RmKg,
        bwRatio,
        tier: 'bronze',
        tierVi: 'Tập sự',
        nextRatio: thresholds[0],
      };
    }

    return {
      key: std.key,
      labelVi: std.labelVi,
      best1RmKg,
      bwRatio,
      tier: TIER_META[tierIndex].key,
      tierVi: TIER_META[tierIndex].labelVi,
      nextRatio: tierIndex < thresholds.length - 1 ? thresholds[tierIndex + 1] : null,
    };
  });
}

export function computeMuscleBalanceRadar(
  workouts: Workout[],
  exercisesById: Record<string, Exercise>,
  now: Date = new Date()
): { axis: string; sets: number; fullMark: number }[] {
  const cutoff = now.getTime() - 28 * 86400000;
  const buckets = {
    push: 0,
    pull: 0,
    legs: 0,
    shoulders: 0,
    arms: 0,
    core: 0,
  };

  for (const w of workouts) {
    if (w.deletedAt) continue;
    if (new Date(w.completedAt).getTime() < cutoff) continue;
    for (const we of w.exercises) {
      const ex = exercisesById[we.exerciseId];
      if (!ex) continue;
      const count = we.sets.filter((s) => isWorkingSet(s)).length;
      if (count === 0) continue;
      switch (ex.primaryMuscle) {
        case 'chest':
          buckets.push += count;
          break;
        case 'back':
          buckets.pull += count;
          break;
        case 'quads':
        case 'hamstrings':
        case 'glutes':
        case 'calves':
          buckets.legs += count;
          break;
        case 'shoulders':
          buckets.shoulders += count;
          break;
        case 'biceps':
        case 'triceps':
          buckets.arms += count;
          break;
        case 'core':
          buckets.core += count;
          break;
      }
    }
  }

  const maxVal = Math.max(12, ...Object.values(buckets));
  return [
    { axis: 'Đẩy', sets: buckets.push, fullMark: maxVal },
    { axis: 'Kéo', sets: buckets.pull, fullMark: maxVal },
    { axis: 'Chân', sets: buckets.legs, fullMark: maxVal },
    { axis: 'Vai', sets: buckets.shoulders, fullMark: maxVal },
    { axis: 'Tay', sets: buckets.arms, fullMark: maxVal },
    { axis: 'Core', sets: buckets.core, fullMark: maxVal },
  ];
}

export function generateWeeklyQuests(
  weekKey: string,
  scheduledWorkoutsPerWeek: number,
  baselineWeeklyVolumeKg = 8000
): WeeklyQuestState {
  const workoutTarget = Math.max(2, Math.min(6, scheduledWorkoutsPerWeek || 3));
  const volumeTarget = Math.max(5000, Math.round(baselineWeeklyVolumeKg / 500) * 500);
  const nowIso = new Date().toISOString();

  return {
    id: `quest-${weekKey}`,
    weekKey,
    updatedAt: nowIso,
    bonusClaimed: false,
    quests: [
      {
        id: `${weekKey}-q1`,
        type: 'workouts',
        titleVi: `Hoàn thành ${workoutTarget} buổi tập trong tuần`,
        target: workoutTarget,
        current: 0,
        unitVi: 'buổi',
        completed: false,
        claimed: false,
        xpReward: 50,
      },
      {
        id: `${weekKey}-q2`,
        type: 'pr_or_volume',
        titleVi: `Đạt ${volumeTarget.toLocaleString('vi-VN')} kg tổng tạ hoặc phá 1 PR`,
        target: volumeTarget,
        current: 0,
        unitVi: 'kg',
        completed: false,
        claimed: false,
        xpReward: 50,
      },
      {
        id: `${weekKey}-q3`,
        type: 'nutrition_hydration',
        titleVi: 'Đạt mục tiêu Nước hoặc Protein 3 ngày trong tuần',
        target: 3,
        current: 0,
        unitVi: 'ngày',
        completed: false,
        claimed: false,
        xpReward: 50,
      },
    ],
  };
}

export function evaluateWeeklyQuests(
  state: WeeklyQuestState,
  workoutsInWeek: Workout[],
  nutritionLogsInWeek: NutritionLog[],
  hydrationLogsInWeek: HydrationLog[],
  nutritionGoal: NutritionGoal
): WeeklyQuestState {
  const validWorkouts = workoutsInWeek.filter((w) => !w.deletedAt);
  const workoutCount = validWorkouts.length;
  const weekVolume = Math.round(validWorkouts.reduce((s, w) => s + w.totalVolumeKg, 0));
  const hasPr = validWorkouts.some((w) => w.prCount > 0);

  const healthyDates = new Set<string>();
  for (const h of hydrationLogsInWeek) {
    if (!h.deletedAt && h.amountMl >= (h.goalMl || nutritionGoal.waterMl) * 0.9) {
      healthyDates.add(h.date);
    }
  }
  for (const n of nutritionLogsInWeek) {
    if (n.deletedAt) continue;
    const protein = n.entries.reduce((sum, e) => sum + e.protein, 0);
    if (protein >= nutritionGoal.protein * 0.9) {
      healthyDates.add(n.date);
    }
  }

  const nextQuests = state.quests.map((q) => {
    if (q.type === 'workouts') {
      const current = workoutCount;
      return { ...q, current, completed: q.completed || current >= q.target };
    }
    if (q.type === 'pr_or_volume') {
      const current = hasPr ? Math.max(weekVolume, q.target) : weekVolume;
      return { ...q, current, completed: q.completed || hasPr || weekVolume >= q.target };
    }
    const current = healthyDates.size;
    return { ...q, current, completed: q.completed || current >= q.target };
  });

  return {
    ...state,
    quests: nextQuests,
    updatedAt: new Date().toISOString(),
  };
}

export interface HunterRankInfo {
  rank: 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'MONARCH';
  badgeLabel: string;
  titleVi: string;
  accentHex: string;
}

export function getHunterRank(level: number): HunterRankInfo {
  if (level <= 2) return { rank: 'E', badgeLabel: 'E-RANK', titleVi: 'Thợ Săn Tập Sự', accentHex: '#94A3B8' };
  if (level <= 4) return { rank: 'D', badgeLabel: 'D-RANK', titleVi: 'Chiến Binh Thép', accentHex: '#10B981' };
  if (level <= 7) return { rank: 'C', badgeLabel: 'C-RANK', titleVi: 'Kỵ Sĩ Sắt', accentHex: '#38BDF8' };
  if (level <= 11) return { rank: 'B', badgeLabel: 'B-RANK', titleVi: 'Đấu Sĩ Tinh Anh', accentHex: '#00F0FF' };
  if (level <= 15) return { rank: 'A', badgeLabel: 'A-RANK', titleVi: 'Chúa Tể Phòng Gym', accentHex: '#A855F7' };
  if (level <= 20) return { rank: 'S', badgeLabel: 'S-RANK', titleVi: 'Thợ Săn Cấp Quốc Gia', accentHex: '#F59E0B' };
  return { rank: 'MONARCH', badgeLabel: 'MONARCH', titleVi: 'Quân Vương Bóng Tối', accentHex: '#FF3366' };
}

export interface RpgAttributes {
  str: number; // Strength (from Big 5 / 1RM)
  end: number; // Endurance (from working sets & total volume)
  vit: number; // Vitality (from hydration & nutrition consistency)
  foc: number; // Focus / Discipline (from streak weeks & quests)
  bal: number; // Muscle Balance (from 6-axis radar symmetry)
}

export function computeRpgAttributes(
  workouts: Workout[],
  exercisesById: Record<string, Exercise>,
  nutritionLogs: NutritionLog[],
  hydrationLogs: HydrationLog[],
  profile: UserProfile,
  bodyWeightKg = 70,
  now: Date = new Date()
): RpgAttributes {
  const valid = workouts.filter((w) => !w.deletedAt);
  const tiers = evaluateStrengthTiers(valid, exercisesById, bodyWeightKg, profile.sex);
  const avgRatio =
    tiers.reduce((s, t) => s + t.bwRatio, 0) / Math.max(1, tiers.length);
  const str = Math.min(99, Math.max(12, Math.round(12 + avgRatio * 48 + valid.length * 1.2)));

  const totalWorkingSets = valid.reduce(
    (sum, w) => sum + w.exercises.reduce((s2, we) => s2 + we.sets.filter(isWorkingSet).length, 0),
    0
  );
  const end = Math.min(99, Math.max(10, Math.round(10 + Math.sqrt(totalWorkingSets * 18))));

  const cutoff7 = now.getTime() - 7 * 86400000;
  const recentHyd = hydrationLogs.filter(
    (h) => !h.deletedAt && new Date(`${h.date}T12:00:00`).getTime() >= cutoff7 && h.amountMl >= (h.goalMl || 2000) * 0.8
  ).length;
  const recentNut = nutritionLogs.filter(
    (n) =>
      !n.deletedAt &&
      new Date(`${n.date}T12:00:00`).getTime() >= cutoff7 &&
      n.entries.reduce((s, e) => s + e.protein, 0) >= profile.nutritionGoal.protein * 0.8
  ).length;
  const vit = Math.min(99, Math.max(15, Math.round(15 + recentHyd * 7 + recentNut * 6)));

  const foc = Math.min(
    99,
    Math.max(14, Math.round(14 + profile.rpg.streakWeeks * 9 + profile.rpg.streakShields * 6))
  );

  const radar = computeMuscleBalanceRadar(valid, exercisesById, now);
  const activeAxes = radar.filter((r) => r.sets > 0).length;
  const meanSets = radar.reduce((s, r) => s + r.sets, 0) / 6;
  const variance =
    meanSets > 0
      ? radar.reduce((s, r) => s + Math.abs(r.sets - meanSets), 0) / (6 * meanSets)
      : 1;
  const bal = Math.min(
    99,
    Math.max(10, Math.round(10 + activeAxes * 11 + Math.max(0, 1 - variance) * 23))
  );

  return { str, end, vit, foc, bal };
}

export interface WeeklyBossRaid {
  weekKey: string;
  bossName: string;
  bossTitleVi: string;
  bossRank: 'C-RANK' | 'B-RANK' | 'A-RANK' | 'S-RANK';
  maxHpKg: number;
  damageDealtKg: number;
  remainingHpKg: number;
  hpRemainingPct: number;
  defeated: boolean;
  rewardXp: number;
}

const WEEKLY_BOSSES: {
  bossName: string;
  bossTitleVi: string;
  bossRank: WeeklyBossRaid['bossRank'];
  baseHp: number;
}[] = [
  { bossName: 'IRON GOLEM', bossTitleVi: 'Người Khổng Lồ Sắt', bossRank: 'C-RANK', baseHp: 12000 },
  { bossName: 'SHADOW CERBERUS', bossTitleVi: 'Hắc Khuyển Địa Ngục', bossRank: 'B-RANK', baseHp: 16000 },
  { bossName: 'CRIMSON BEHEMOTH', bossTitleVi: 'Quái Thú Huyết Thiết', bossRank: 'A-RANK', baseHp: 20000 },
  { bossName: 'OBSIDIAN TITAN', bossTitleVi: 'Thần Khổng Lồ Hắc Diện', bossRank: 'S-RANK', baseHp: 25000 },
];

export function computeWeeklyBossRaid(
  weekKey: string,
  workoutsInWeek: Workout[],
  playerLevel: number
): WeeklyBossRaid {
  const weekNum = Number.parseInt(weekKey.split('W')[1] ?? '1', 10) || 1;
  const template = WEEKLY_BOSSES[(weekNum - 1) % WEEKLY_BOSSES.length];
  const levelScale = 1 + Math.max(0, playerLevel - 1) * 0.08;
  const maxHpKg = Math.round((template.baseHp * levelScale) / 500) * 500;
  const damageDealtKg = Math.round(
    workoutsInWeek.filter((w) => !w.deletedAt).reduce((s, w) => s + w.totalVolumeKg, 0)
  );
  const remainingHpKg = Math.max(0, maxHpKg - damageDealtKg);
  const hpRemainingPct = Math.max(0, Math.min(100, Math.round((remainingHpKg / maxHpKg) * 100)));

  return {
    weekKey,
    bossName: template.bossName,
    bossTitleVi: template.bossTitleVi,
    bossRank: template.bossRank,
    maxHpKg,
    damageDealtKg,
    remainingHpKg,
    hpRemainingPct,
    defeated: remainingHpKg === 0,
    rewardXp: 300,
  };
}

