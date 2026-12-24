import { Flame, Skull, Swords, Trophy } from 'lucide-react';
import type { WeeklyBossRaid } from '../../domain/gamificationEngine';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

interface WeeklyBossRaidCardProps {
  raid: WeeklyBossRaid;
  onEnterRaid: () => void;
}

export function WeeklyBossRaidCard({ raid, onEnterRaid }: WeeklyBossRaidCardProps) {
  const dealtPct = 100 - raid.hpRemainingPct;

  return (
    <Card className="relative overflow-hidden border-rose-500/30 dark:border-rose-500/35">
      <div className="pointer-events-none absolute -top-12 -right-8 h-32 w-32 rounded-full bg-rose-500/15 blur-2xl" />
      <div className="relative space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                raid.defeated
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-400'
                  : 'border-rose-500/50 bg-rose-500/20 text-rose-400'
              }`}
            >
              {raid.defeated ? <Trophy className="h-5 w-5" /> : <Skull className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[10px] font-black tracking-widest text-rose-500 uppercase">
                  [WEEKLY BOSS RAID • {raid.bossRank}]
                </span>
              </div>
              <h2 className="font-display text-sm font-black tracking-wide sm:text-base">
                {raid.bossName} — {raid.bossTitleVi}
              </h2>
            </div>
          </div>

          <Badge tone={raid.defeated ? 'amber' : 'rose'}>
            {raid.defeated ? (
              <>
                <Trophy className="h-3 w-3" /> ĐÃ HẠ GỤC BOSS!
              </>
            ) : (
              <>
                <Flame className="h-3 w-3" /> Thưởng +{raid.rewardXp} XP
              </>
            )}
          </Badge>
        </div>

        {/* Boss HP Bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">
              Sát thương tuần:{' '}
              <strong className="font-display text-cyan-500">
                {raid.damageDealtKg.toLocaleString('vi-VN')} kg
              </strong>
            </span>
            <span className="font-display text-rose-500">
              HP {raid.remainingHpKg.toLocaleString('vi-VN')} /{' '}
              {raid.maxHpKg.toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full border border-rose-500/35 bg-slate-200 dark:bg-slate-900">
            <div
              className="neon-shimmer h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 transition-all duration-700"
              style={{ width: `${raid.hpRemainingPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {raid.defeated
                ? 'Bạn đã nghiền nát Boss tuần này! Tiếp tục farm volume để tăng chỉ số STR & END.'
                : `Đã tiêu diệt ${dealtPct}% giáp Boss — mỗi set tạ bạn nâng sẽ trừ thẳng vào máu Boss!`}
            </span>
            {!raid.defeated && (
              <button
                type="button"
                onClick={onEnterRaid}
                className="inline-flex shrink-0 items-center gap-1 font-bold text-rose-500 hover:underline cursor-pointer"
              >
                <Swords className="h-3.5 w-3.5" /> Tấn công →
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
