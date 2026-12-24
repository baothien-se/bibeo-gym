import type { BackupPayload } from '../domain/types';
import { db, type BibeoGymDB } from './db';
import { SYNC_TABLES } from './syncEngine';

export async function exportBackupJson(database: BibeoGymDB = db): Promise<string> {
  const payload: BackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      user_profiles: await database.user_profiles.toArray(),
      exercises: await database.exercises.toArray(),
      routines: await database.routines.toArray(),
      weekly_schedules: await database.weekly_schedules.toArray(),
      workouts: await database.workouts.toArray(),
      body_metrics: await database.body_metrics.toArray(),
      nutrition_logs: await database.nutrition_logs.toArray(),
      custom_foods: await database.custom_foods.toArray(),
      hydration_logs: await database.hydration_logs.toArray(),
      weekly_quests: await database.weekly_quests.toArray(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function validateBackupPayload(raw: unknown): { ok: true; payload: BackupPayload } | { ok: false; errorVi: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errorVi: 'Tệp sao lưu không phải định dạng JSON đối tượng hợp lệ.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    return { ok: false, errorVi: 'Phiên bản sao lưu không được hỗ trợ (cần schemaVersion = 1).' };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { ok: false, errorVi: 'Thiếu trường "data" trong tệp sao lưu.' };
  }
  const data = obj.data as Record<string, unknown>;
  for (const key of SYNC_TABLES) {
    if (!Array.isArray(data[key])) {
      return { ok: false, errorVi: `Bảng dữ liệu "${key}" bị thiếu hoặc sai định dạng danh sách.` };
    }
  }
  return { ok: true, payload: obj as unknown as BackupPayload };
}

export async function importBackupJson(
  rawText: string,
  database: BibeoGymDB = db
): Promise<{ importedCounts: Record<string, number> }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Không thể đọc tệp JSON — vui lòng kiểm tra lại định dạng tệp.');
  }

  const check = validateBackupPayload(parsed);
  if (!check.ok) {
    throw new Error(check.errorVi);
  }

  const { data } = check.payload;
  const importedCounts: Record<string, number> = {};

  await database.transaction(
    'rw',
    [
      database.user_profiles,
      database.exercises,
      database.routines,
      database.weekly_schedules,
      database.workouts,
      database.body_metrics,
      database.nutrition_logs,
      database.custom_foods,
      database.hydration_logs,
      database.weekly_quests,
    ],
    async () => {
      for (const tableName of SYNC_TABLES) {
        const rows = data[tableName];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tbl = (database as any)[tableName];
        if (rows.length > 0) {
          await tbl.bulkPut(rows);
        }
        importedCounts[tableName] = rows.length;
      }
    }
  );

  return { importedCounts };
}
