import { Flame, Shield, Sparkles, Zap } from 'lucide-react';
import {
  getHunterRank,
  getLevelInfo,
  type RpgAttributes,
} from '../../domain/gamificationEngine';
import type { UserProfile } from '../../domain/types';
import { TiltCard } from '../../components/ui/TiltCard';
import { Badge } from '../../components/ui/Badge';

interface RpgProfileCardProps {
  profile: UserProfile;
  attributes: RpgAttributes;
  workoutsThisWeek: number;
  deloadNotice?: string;
}

const STAT_META: { key: keyof RpgAttributes; label: string; nameVi: string; bar: string }[] = [
  { key: 'str', label: 'STR', nameVi: 'Sức mạnh', bar: 'from-rose-500 to-orange-400' },
  { key: 'end', label: 'END', nameVi: 'Sức bền', bar: 'from-emerald-500 to-teal-400' },
  { key: 'vit', label: 'VIT', nameVi: 'Thể lực', bar: 'from-sky-500 to-cyan-400' },
  { key: 'foc', label: 'FOC', nameVi: 'Kỷ luật', bar: 'from-violet-500 to-fuchsia-400' },
  { key: 'bal', label: 'BAL', nameVi: 'Cân bằng', bar: 'from-amber-400 to-yellow-300' },
];

export function RpgProfileCard({
  profile,
  attributes,
  workoutsThisWeek,
  deloadNotice,
}: RpgProfileCardProps) {
  const levelInfo = getLevelInfo(profile.rpg.totalXp);
  const rank = getHunterRank(levelInfo.level);

  return (
    <TiltCard intensity={4} className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-14 -right-12 h-44 w-44 rounded-full bg-cyan-500/12 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-violet-500/12 blur-3xl" />

      <div className="relative space-y-4">
        {/* Top System Banner */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ borderColor: `${rank.accentHex}88`, color: rank.accentHex }}
                className="font-display inline-flex items-center gap-1 rounded-lg border bg-slate-950/75 px-2.5 py-0.5 text-xs font-black tracking-widest uppercase shadow-sm"
              >
                <Zap className="h-3.5 w-3.5" />
                {rank.badgeLabel}
              </span>
              <Badge tone="emerald">
                <Sparkles className="h-3.5 w-3.5" />
                LV.{levelInfo.level} • {rank.titleVi}
              </Badge>
              <Badge tone="amber">
                <Flame className="h-3.5 w-3.5" />
                Chuỗi {profile.rpg.streakWeeks} tuần
              </Badge>
              <Badge tone="sky">
                <Shield className="h-3.5 w-3.5" />
                {profile.rpg.streakShields}/3 Khiên
              </Badge>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-display text-[11px] font-bold tracking-widest text-cyan-500 uppercase">
                [SYSTEM STATUS]
              </span>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Chào Hunter {profile.displayName}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tuần này đã vượt <strong className="text-cyan-500">{workoutsThisWeek}</strong> phó bản •
              Tổng tích lũy{' '}
              <strong className="font-display text-emerald-500">
                {profile.rpg.totalXp.toLocaleString('vi-VN')} XP
              </strong>
            </p>
          </div>

          {/* Glowing XP Bar */}
          <div className="w-full sm:w-64">
            <div className="mb-1 flex items-center justify-between text-xs font-bold">
              <span className="font-display text-[11px] tracking-wider text-slate-500 uppercase dark:text-slate-400">
                EXP → LV.{levelInfo.level + 1}
              </span>
              <span className="font-display text-cyan-500">{levelInfo.progressPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-cyan-500/25 bg-slate-200 dark:bg-slate-900">
              <div
                className="neon-shimmer h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-violet-400 transition-all duration-700"
                style={{ width: `${Math.max(5, levelInfo.progressPct)}%` }}
              />
            </div>
            <div className="font-display mt-1 text-right text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </div>
          </div>
        </div>

        {/* 5 RPG Character Attributes Bar */}
        <div className="grid grid-cols-5 gap-2 border-t border-slate-200 pt-3 dark:border-cyan-500/15">
          {STAT_META.map((st) => {
            const val = attributes[st.key];
            return (
              <div
                key={st.key}
                className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-2 text-center dark:border-cyan-500/15 dark:bg-[#070C17]/80"
              >
                <div className="font-display text-[10px] font-black tracking-widest text-slate-500 dark:text-cyan-400/90">
                  {st.label}
                </div>
                <div className="font-display text-lg font-black leading-tight text-slate-900 dark:text-white">
                  {val}
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
                    style={{ width: `${val}%` }}
                  />
                </div>
                <div className="mt-0.5 hidden text-[10px] font-semibold text-slate-500 sm:block dark:text-slate-400">
                  {st.nameVi}
                </div>
              </div>
            );
          })}
        </div>

        {deloadNotice && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
            <strong>[SYSTEM WARNING — DELOAD]:</strong> {deloadNotice}
          </div>
        )}
      </div>
    </TiltCard>
  );
}
