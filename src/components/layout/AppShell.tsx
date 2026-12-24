import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Swords,
  BookOpen,
  TrendingUp,
  Utensils,
  Settings,
  Sun,
  Moon,
  Disc3,
  Cloud,
  CloudOff,
  Play,
  Timer,
  Zap,
} from 'lucide-react';
import { formatDuration } from '../../domain/calculations';
import { getHunterRank, getLevelInfo } from '../../domain/gamificationEngine';
import type { ActiveWorkout, NavTab, ThemeMode } from '../../domain/types';
import type { SyncStatus } from '../../data/syncEngine';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  activeWorkout: ActiveWorkout | null;
  restRemainingSeconds: number;
  totalXp: number;
  onResumeWorkout: () => void;
  onOpenPlates: () => void;
  onOpenSettings: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  syncStatus: SyncStatus;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'System', icon: LayoutDashboard },
  { id: 'workout', label: 'Phó bản', icon: Swords },
  { id: 'exercises', label: 'Kỹ năng', icon: BookOpen },
  { id: 'progress', label: 'Chỉ số', icon: TrendingUp },
  { id: 'nutrition', label: 'Hồi lực', icon: Utensils },
];

export function AppShell({
  activeTab,
  onTabChange,
  activeWorkout,
  restRemainingSeconds,
  totalXp,
  onResumeWorkout,
  onOpenPlates,
  onOpenSettings,
  theme,
  onToggleTheme,
  syncStatus,
  children,
}: AppShellProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000))
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [activeWorkout]);

  const levelInfo = getLevelInfo(totalXp);
  const rank = getHunterRank(levelInfo.level);

  const syncLabel =
    syncStatus.mode === 'synced'
      ? 'Cloud Online'
      : syncStatus.mode === 'pending'
        ? `Chờ đồng bộ (${syncStatus.pendingCount})`
        : syncStatus.mode === 'local'
          ? 'Local Core'
          : syncStatus.mode === 'unauthenticated'
            ? 'Chưa đăng nhập'
            : 'Lỗi đồng bộ';

  const isOnlineCloud = syncStatus.mode === 'synced';

  return (
    <div className="cyber-grid-bg flex min-h-screen bg-[#F1F5F9] text-slate-900 dark:bg-[#050811] dark:text-slate-100">
      {/* Desktop Left Cyber-HUD Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white/90 px-4 py-5 backdrop-blur-xl lg:flex dark:border-cyan-500/20 dark:bg-[#070C17]/95">
        <div className="mb-5 flex items-center gap-3 px-2">
          <div className="animate-hud-glow flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/25 to-violet-500/25 text-cyan-400">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <div className="font-display text-base font-black tracking-wider text-slate-900 dark:text-cyan-300">
              BIBEO GYM
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-slate-500 uppercase dark:text-slate-400">
              <span style={{ color: rank.accentHex }}>{rank.badgeLabel}</span>
              <span>• LV.{levelInfo.level}</span>
            </div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`group relative flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-sm font-bold tracking-wide transition-all cursor-pointer ${
                  active
                    ? 'border border-cyan-400/45 bg-gradient-to-r from-cyan-500/20 to-emerald-500/10 text-cyan-700 shadow-[0_0_16px_rgba(0,240,255,0.14)] dark:text-cyan-300'
                    : 'border border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-100 dark:text-slate-400 dark:hover:border-cyan-500/15 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-cyan-400' : ''}`} />
                <span>{item.label}</span>
                {item.id === 'workout' && activeWorkout && (
                  <span className="ml-auto h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 dark:border-cyan-500/15">
          <button
            type="button"
            onClick={onOpenPlates}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cyan-500/10 cursor-pointer"
          >
            <Disc3 className="h-4 w-4 text-cyan-400" />
            <span>Tính đĩa tạ 2D</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cyan-500/10 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
            <span>{theme === 'dark' ? 'Giao diện Sáng' : 'Giao diện Tối'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-cyan-500/10 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>Cài đặt & Sync</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-cyan-500/20 dark:bg-slate-900/70 dark:text-slate-400 cursor-pointer"
          >
            {isOnlineCloud ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 text-cyan-400" />
            )}
            <span className="truncate">{syncLabel}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Cyber Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur-md lg:hidden dark:border-cyan-500/20 dark:bg-[#050811]/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-black tracking-wider text-slate-900 dark:text-cyan-300">
                BIBEO GYM
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span style={{ color: rank.accentHex }}>{rank.badgeLabel}</span>
                <span className="text-slate-400">• LV.{levelInfo.level}</span>
                <span className="text-slate-500">• {syncLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenPlates}
              aria-label="Máy tính đĩa tạ 2D"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-cyan-400 dark:hover:bg-cyan-500/15 cursor-pointer"
            >
              <Disc3 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-amber-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Cài đặt"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Animated Page Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-28 lg:px-8 lg:pt-6 lg:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Floating Active Dungeon/Workout Bar */}
        {activeWorkout && activeTab !== 'workout' && (
          <div className="fixed right-4 bottom-20 left-4 z-30 mx-auto max-w-md lg:right-8 lg:bottom-6 lg:left-auto lg:mx-0">
            <button
              type="button"
              onClick={onResumeWorkout}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-cyan-300/60 bg-gradient-to-r from-emerald-600 via-cyan-600 to-violet-600 px-4 py-3 text-left text-white shadow-xl shadow-cyan-950/50 transition hover:brightness-110 cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">{activeWorkout.name}</div>
                  <div className="font-display text-[11px] text-cyan-100">
                    ĐANG CHIẾN ĐẤU • {formatDuration(elapsedSec)}
                  </div>
                </div>
              </div>
              {restRemainingSeconds > 0 && (
                <div className="font-display flex shrink-0 items-center gap-1 rounded-xl bg-slate-950/40 px-2.5 py-1 text-xs font-bold">
                  <Timer className="h-3.5 w-3.5 text-cyan-300" />
                  {formatDuration(restRemainingSeconds)}
                </div>
              )}
            </button>
          </div>
        )}

        {/* Mobile Bottom HUD Navigation Bar */}
        <nav
          aria-label="Điều hướng di động"
          className="safe-pb fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pt-1.5 backdrop-blur-xl lg:hidden dark:border-cyan-500/20 dark:bg-[#070C17]/95"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'text-cyan-600 dark:text-cyan-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-cyan-400 shadow-[0_0_8px_#00F0FF]" />
                )}
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.id === 'workout' && activeWorkout && (
                  <span className="absolute top-1.5 right-4 h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
