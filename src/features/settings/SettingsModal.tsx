import { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  RefreshCw,
  Upload,
  User,
} from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '../../data/supabaseClient';
import type { SyncStatus } from '../../data/syncEngine';
import { exportBackupJson, importBackupJson } from '../../data/backup';
import type { ActivityLevel, Sex, UserProfile } from '../../domain/types';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  syncStatus: SyncStatus;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onTriggerSync: () => Promise<void>;
  onToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function SettingsModal({
  open,
  onClose,
  profile,
  syncStatus,
  onUpdateProfile,
  onTriggerSync,
  onToast,
}: SettingsModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [age, setAge] = useState(String(profile.age));
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);

  // Supabase Auth state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authBusy, setAuthBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveBasic = () => {
    onUpdateProfile({
      displayName: displayName.trim() || 'Gymer',
      heightCm: Math.max(120, Math.min(240, Number(heightCm) || 172)),
      age: Math.max(13, Math.min(95, Number(age) || 25)),
      sex,
      activityLevel,
    });
    onToast('Đã lưu thông tin cá nhân!');
  };

  const handleAuthSubmit = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !email.trim() || !password) return;
    setAuthBusy(true);
    try {
      const res =
        authMode === 'signin'
          ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
          : await supabase.auth.signUp({ email: email.trim(), password });

      if (res.error) {
        onToast(res.error.message, 'warning');
      } else {
        onToast(
          authMode === 'signin'
            ? 'Đăng nhập thành công! Đang gộp & đồng bộ dữ liệu...'
            : 'Đăng ký thành công! Kiểm tra email nếu Supabase yêu cầu xác nhận.',
          'success'
        );
        await onTriggerSync();
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    await onTriggerSync();
    onToast('Đã đăng xuất (dữ liệu trên máy vẫn được giữ an toàn).', 'info');
  };

  const handleExport = async () => {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bibeo-gym-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Đã tải tệp sao lưu JSON!');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const { importedCounts } = await importBackupJson(text);
      const total = Object.values(importedCounts).reduce((a, b) => a + b, 0);
      onToast(`Khôi phục thành công ${total} bản ghi dữ liệu!`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.', 'warning');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cài đặt, Đồng bộ Cloud & Sao lưu"
      subtitle="Tùy chỉnh trải nghiệm phòng gym và kết nối đồng bộ đa thiết bị"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Profile & Preferences */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <User className="h-4 w-4 text-emerald-500" />
            Hồ sơ & Tùy chọn tập luyện
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="col-span-2 space-y-1 sm:col-span-1">
              <span className="text-xs font-semibold text-slate-500">Tên hiển thị</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Giới tính</span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              >
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Chiều cao (cm)</span>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500">Tuổi</span>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="col-span-2 space-y-1">
              <span className="text-xs font-semibold text-slate-500">Mức vận động mặc định</span>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              >
                <option value="sedentary">Ít vận động</option>
                <option value="light">Nhẹ (1–3 buổi/tuần)</option>
                <option value="moderate">Vừa (3–5 buổi/tuần)</option>
                <option value="active">Nặng (6–7 buổi/tuần)</option>
                <option value="very_active">Rất nặng (VĐV)</option>
              </select>
            </label>
          </div>
          <Button size="sm" onClick={handleSaveBasic}>
            Lưu hồ sơ
          </Button>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#232D3F] dark:bg-[#0B0F17]">
              <span className="text-xs font-bold">Đơn vị khối lượng</span>
              <div className="flex gap-1">
                {(['kg', 'lb'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdateProfile({ unit: u })}
                    className={`rounded-lg px-3 py-1 text-xs font-bold uppercase cursor-pointer ${
                      profile.unit === u
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#232D3F] dark:bg-[#0B0F17]">
              <span className="text-xs font-bold">Giao diện mặc định</span>
              <div className="flex gap-1">
                {(['dark', 'light'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onUpdateProfile({ theme: t })}
                    className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                      profile.theme === t
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {t === 'dark' ? 'Tối' : 'Sáng'}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold dark:border-[#232D3F] dark:bg-[#0B0F17] cursor-pointer">
              <span>Âm thanh bíp 3-2-1 khi nghỉ</span>
              <input
                type="checkbox"
                checked={profile.soundEnabled}
                onChange={(e) => onUpdateProfile({ soundEnabled: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold dark:border-[#232D3F] dark:bg-[#0B0F17] cursor-pointer">
              <span>Giữ sáng màn hình khi tập (Wake Lock)</span>
              <input
                type="checkbox"
                checked={profile.wakeLockEnabled}
                onChange={(e) => onUpdateProfile({ wakeLockEnabled: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>
        </section>

        {/* Supabase Cloud Sync */}
        <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-[#232D3F]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              {isSupabaseConfigured ? (
                <Cloud className="h-4 w-4 text-emerald-500" />
              ) : (
                <CloudOff className="h-4 w-4 text-slate-400" />
              )}
              Đồng bộ Đa thiết bị (Supabase Cloud)
            </div>
            <Badge tone={syncStatus.mode === 'synced' ? 'emerald' : 'slate'}>
              {isSupabaseConfigured ? syncStatus.mode : 'Local Mode'}
            </Badge>
          </div>

          {!isSupabaseConfigured ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-[#232D3F] dark:bg-[#0B0F17] dark:text-slate-300">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                Ứng dụng đang chạy 100% ở chế độ cục bộ (IndexedDB Offline-first).
              </p>
              <p className="mt-1">
                Khi nào bạn muốn đồng bộ tự động giữa máy tính và điện thoại bằng gói Supabase miễn phí:
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>Tạo project miễn phí tại <strong>supabase.com</strong>.</li>
                <li>
                  Mở <strong>SQL Editor</strong> trên Supabase và chạy toàn bộ file{' '}
                  <code>supabase/schema.sql</code> trong repo này.
                </li>
                <li>
                  Sao chép <code>.env.example</code> thành <code>.env</code>, dán{' '}
                  <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> rồi khởi động lại.
                </li>
              </ol>
            </div>
          ) : syncStatus.userEmail ? (
            <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-emerald-800 dark:text-emerald-300">
                    Đang kết nối: {syncStatus.userEmail}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Hàng đợi offline: {syncStatus.pendingCount} • Lần cuối:{' '}
                    {syncStatus.lastSyncedAt
                      ? new Date(syncStatus.lastSyncedAt).toLocaleString('vi-VN')
                      : 'Chưa đồng bộ'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={syncBusy}
                    onClick={async () => {
                      setSyncBusy(true);
                      await onTriggerSync();
                      setSyncBusy(false);
                      onToast('Đã đồng bộ dữ liệu với Supabase!');
                    }}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                    Đồng bộ ngay
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleSignOut}>
                    <LogOut className="h-3.5 w-3.5" /> Đăng xuất
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#232D3F] dark:bg-[#0B0F17]">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={authMode === 'signin' ? 'primary' : 'secondary'}
                  onClick={() => setAuthMode('signin')}
                >
                  Đăng nhập
                </Button>
                <Button
                  size="sm"
                  variant={authMode === 'signup' ? 'primary' : 'secondary'}
                  onClick={() => setAuthMode('signup')}
                >
                  Đăng ký tài khoản mới
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="email"
                  placeholder="Email của bạn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#131A26]"
                />
                <input
                  type="password"
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#131A26]"
                />
              </div>
              <Button size="sm" disabled={authBusy} onClick={handleAuthSubmit}>
                {authMode === 'signin' ? 'Đăng nhập & Gộp dữ liệu' : 'Tạo tài khoản'}
              </Button>
            </div>
          )}
        </section>

        {/* JSON Backup / Restore */}
        <section className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-[#232D3F]">
          <div className="text-sm font-bold">Sao lưu & Chuyển dữ liệu thủ công (JSON)</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Xuất toàn bộ lịch sử tập luyện, giáo án, chỉ số cơ thể & dinh dưỡng ra tệp JSON để lưu trữ hoặc chuyển sang thiết bị khác.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" /> Xuất sao lưu JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" /> Nhập tệp JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportFile(file);
                e.target.value = '';
              }}
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
