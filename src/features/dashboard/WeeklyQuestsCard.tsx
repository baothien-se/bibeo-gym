import { Check, Gift, Shield, Trophy } from 'lucide-react';
import type { WeeklyQuestState } from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface WeeklyQuestsCardProps {
  questState: WeeklyQuestState | null;
  onClaimQuest: (questId: string) => void;
}

export function WeeklyQuestsCard({ questState, onClaimQuest }: WeeklyQuestsCardProps) {
  if (!questState) return null;

  const doneCount = questState.quests.filter((q) => q.completed).length;

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h2 className="text-base font-bold">Nhiệm vụ Tuần ({doneCount}/3)</h2>
        </div>
        <Badge tone={questState.bonusClaimed ? 'emerald' : 'sky'}>
          <Shield className="h-3 w-3" />
          {questState.bonusClaimed ? 'Đã nhận Khiên tuần này' : '3/3 thưởng +150 XP & Khiên'}
        </Badge>
      </div>

      <div className="space-y-2.5">
        {questState.quests.map((q) => {
          const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
          return (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {q.titleVi}
                </span>
                {q.completed && !q.claimed ? (
                  <Button size="sm" variant="amber" onClick={() => onClaimQuest(q.id)}>
                    <Gift className="h-3.5 w-3.5" />
                    Nhận +{q.xpReward} XP
                  </Button>
                ) : q.claimed ? (
                  <Badge tone="emerald">
                    <Check className="h-3 w-3" /> Đã nhận
                  </Badge>
                ) : (
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {q.current.toLocaleString('vi-VN')} / {q.target.toLocaleString('vi-VN')} {q.unitVi}
                  </span>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    q.completed ? 'bg-emerald-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
