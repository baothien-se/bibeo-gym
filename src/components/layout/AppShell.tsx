import { useEffect, useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Dumbbell,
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
} from 'lucide-react';
import { formatDuration } from '../../domain/calculations';
import type { ActiveWorkout, NavTab, ThemeMode } from '../../domain/types';
import type { SyncStatus } from '../../data/syncEngine';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  activeWorkout: ActiveWorkout | null;
  restRemainingSeconds: number;
  onResumeWorkout: () => void;
  onOpenPlates: () => void;
  onOpenSettings: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  syncStatus: SyncStatus;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'workout', label: 'Tập luyện', icon: Dumbbell },
  { id: 'exercises', label: 'Bài tập', icon: BookOpen },
  { id: 'progress', label: 'Tiến độ', icon: TrendingUp },
  { id: 'nutrition', label: 'Dinh dưỡng', icon: Utensils },
];

export function AppShell({
  activeTab,
  onTabChange,
  activeWorkout,
  restRemainingSeconds,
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

  const syncLabel =
    syncStatus.mode === 'synced'
      ? 'Đã đồng bộ'
      : syncStatus.mode === 'pending'
        ? `Chờ đồng bộ (${syncStatus.pendingCount})`
        : syncStatus.mode === 'local'
          ? 'Local Mode'
          : syncStatus.mode === 'unauthenticated'
            ? 'Chưa đăng nhập'
            : 'Lỗi đồng bộ';

  const isOnlineCloud = syncStatus.mode === 'synced';

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex dark:border-[#232D3F] dark:bg-[#101622]">
        <div className="mb-6 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
            <Dumbbell className="h-6 w-6" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight">Bibeo Gym</div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Trợ lý tập gym thông minh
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
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.id === 'workout' && activeWorkout && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-[#232D3F]">
          <button
            type="button"
            onClick={onOpenPlates}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Disc3 className="h-4 w-4 text-emerald-500" />
            <span>Tính đĩa tạ 2D</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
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
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            <span>Cài đặt & Sync</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 dark:bg-slate-800/70 dark:text-slate-400 cursor-pointer"
          >
            {isOnlineCloud ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span className="truncate">{syncLabel}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden dark:border-[#232D3F] dark:bg-[#0B0F17]/90">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold leading-tight">Bibeo Gym</div>
              <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOnlineCloud ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {syncLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenPlates}
              aria-label="Máy tính đĩa tạ 2D"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Disc3 className="h-5 w-5 text-emerald-500" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-amber-400" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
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

        {/* Page Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-28 lg:px-8 lg:pt-6 lg:pb-12">
          {children}
        </main>

        {/* Floating Active Workout Bar when browsing other tabs */}
        {activeWorkout && activeTab !== 'workout' && (
          <div className="fixed right-4 bottom-20 left-4 z-30 mx-auto max-w-md lg:right-8 lg:bottom-6 lg:left-auto lg:mx-0">
            <button
              type="button"
              onClick={onResumeWorkout}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-600 px-4 py-3 text-left text-white shadow-xl shadow-emerald-950/30 transition hover:bg-emerald-500 cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{activeWorkout.name}</div>
                  <div className="text-xs text-emerald-100">
                    Đang tập • {formatDuration(elapsedSec)}
                  </div>
                </div>
              </div>
              {restRemainingSeconds > 0 && (
                <div className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-950/30 px-2.5 py-1 text-xs font-bold">
                  <Timer className="h-3.5 w-3.5" />
                  {formatDuration(restRemainingSeconds)}
                </div>
              )}
            </button>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Điều hướng di động"
          className="safe-pb fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pt-1.5 backdrop-blur-md lg:hidden dark:border-[#232D3F] dark:bg-[#101622]/95"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
                {item.id === 'workout' && activeWorkout && (
                  <span className="absolute top-1.5 right-4 h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
