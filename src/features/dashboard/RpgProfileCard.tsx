import { Flame, Shield, Sparkles } from 'lucide-react';
import { getLevelInfo } from '../../domain/gamificationEngine';
import type { UserProfile } from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

interface RpgProfileCardProps {
  profile: UserProfile;
  workoutsThisWeek: number;
  deloadNotice?: string;
}

export function RpgProfileCard({ profile, workoutsThisWeek, deloadNotice }: RpgProfileCardProps) {
  const levelInfo = getLevelInfo(profile.rpg.totalXp);

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-emerald-500/10 blur-2xl" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="emerald">
              <Sparkles className="h-3.5 w-3.5" />
              LV.{levelInfo.level} • {levelInfo.titleVi}
            </Badge>
            <Badge tone="amber">
              <Flame className="h-3.5 w-3.5" />
              Chuỗi {profile.rpg.streakWeeks} tuần
            </Badge>
            <Badge tone="sky">
              <Shield className="h-3.5 w-3.5" />
              {profile.rpg.streakShields}/3 Khiên giữ chuỗi
            </Badge>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Chào {profile.displayName}, hôm nay bứt phá thôi!
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tuần này đã hoàn thành <strong className="text-slate-900 dark:text-slate-100">{workoutsThisWeek}</strong> buổi tập • Tổng{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {profile.rpg.totalXp.toLocaleString('vi-VN')} XP
            </strong>
          </p>
        </div>

        {/* XP progress bar */}
        <div className="w-full sm:w-56">
          <div className="mb-1 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 dark:text-slate-400">Tiến độ lên LV.{levelInfo.level + 1}</span>
            <span className="text-emerald-600 dark:text-emerald-400">{levelInfo.progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
            />
          </div>
          <div className="mt-1 text-right text-[11px] text-slate-500 dark:text-slate-400">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
          </div>
        </div>
      </div>

      {deloadNotice && (
        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <strong>Nhắc Deload thông minh:</strong> {deloadNotice}
        </div>
      )}
    </Card>
  );
}
