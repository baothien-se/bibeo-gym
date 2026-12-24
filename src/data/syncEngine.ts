import type { SyncQueueItem, SyncTableName, SyncableRecord } from '../domain/types';
import { db, type BibeoGymDB } from './db';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export const SYNC_TABLES: SyncTableName[] = [
  'user_profiles',
  'exercises',
  'routines',
  'weekly_schedules',
  'workouts',
  'body_metrics',
  'nutrition_logs',
  'custom_foods',
  'hydration_logs',
  'weekly_quests',
];

export interface MergeResult<T extends SyncableRecord> {
  merged: T[];
  toPush: T[];
  toPull: T[];
}

export function mergeRecordsLww<T extends SyncableRecord>(
  local: T[],
  remote: T[]
): MergeResult<T> {
  const localMap = new Map(local.map((r) => [r.id, r]));
  const remoteMap = new Map(remote.map((r) => [r.id, r]));
  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);

  const merged: T[] = [];
  const toPush: T[] = [];
  const toPull: T[] = [];

  for (const id of allIds) {
    const l = localMap.get(id);
    const r = remoteMap.get(id);
    if (l && !r) {
      merged.push(l);
      toPush.push(l);
    } else if (!l && r) {
      merged.push(r);
      toPull.push(r);
    } else if (l && r) {
      const lTime = new Date(l.updatedAt).getTime();
      const rTime = new Date(r.updatedAt).getTime();
      if (lTime > rTime) {
        merged.push(l);
        toPush.push(l);
      } else if (rTime > lTime) {
        merged.push(r);
        toPull.push(r);
      } else {
        merged.push(l);
      }
    }
  }

  return { merged, toPush, toPull };
}

export async function enqueueSync(
  table: SyncTableName,
  recordId: string,
  operation: SyncQueueItem['operation'] = 'upsert',
  database: BibeoGymDB = db
): Promise<void> {
  await database.sync_queue.add({
    table,
    recordId,
    operation,
    enqueuedAt: new Date().toISOString(),
  });
}

export interface SyncStatus {
  mode: 'local' | 'unauthenticated' | 'synced' | 'pending' | 'syncing' | 'error';
  pendingCount: number;
  lastSyncedAt: string | null;
  userEmail: string | null;
  errorMessage?: string;
}

const LAST_SYNC_STORAGE_KEY = 'bibeo_gym_last_synced_at';

export function getLastSyncedAt(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setLastSyncedAt(iso: string) {
  try {
    localStorage.setItem(LAST_SYNC_STORAGE_KEY, iso);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export async function syncWithSupabase(database: BibeoGymDB = db): Promise<SyncStatus> {
  const pendingCount = await database.sync_queue.count();

  if (!isSupabaseConfigured) {
    return {
      mode: 'local',
      pendingCount,
      lastSyncedAt: null,
      userEmail: null,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      mode: 'local',
      pendingCount,
      lastSyncedAt: null,
      userEmail: null,
    };
  }

  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      return {
        mode: 'unauthenticated',
        pendingCount,
        lastSyncedAt: getLastSyncedAt(),
        userEmail: null,
      };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        mode: 'pending',
        pendingCount,
        lastSyncedAt: getLastSyncedAt(),
        userEmail: user.email ?? null,
      };
    }

    for (const tableName of SYNC_TABLES) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const localTable = (database as any)[tableName];
      const localRows: SyncableRecord[] = await localTable.toArray();

      const { data: remoteRowsRaw, error: fetchError } = await supabase
        .from(tableName)
        .select('id, user_id, updated_at, deleted_at, payload')
        .eq('user_id', user.id);

      if (fetchError) throw fetchError;

      const remoteRows: SyncableRecord[] = (remoteRowsRaw ?? []).map((row) => ({
        ...(row.payload as Record<string, unknown>),
        id: row.id as string,
        userId: row.user_id as string,
        updatedAt: row.updated_at as string,
        deletedAt: (row.deleted_at as string | null) ?? null,
      }));

      const { toPush, toPull } = mergeRecordsLww(localRows, remoteRows);

      if (toPull.length > 0) {
        await localTable.bulkPut(toPull);
      }

      if (toPush.length > 0) {
        const upsertRows = toPush.map((rec) => ({
          id: rec.id,
          user_id: user.id,
          updated_at: rec.updatedAt,
          deleted_at: rec.deletedAt ?? null,
          payload: { ...rec, userId: user.id },
        }));
        const { error: upsertError } = await supabase
          .from(tableName)
          .upsert(upsertRows, { onConflict: 'id,user_id' });
        if (upsertError) throw upsertError;
      }
    }

    await database.sync_queue.clear();
    const nowIso = new Date().toISOString();
    setLastSyncedAt(nowIso);

    return {
      mode: 'synced',
      pendingCount: 0,
      lastSyncedAt: nowIso,
      userEmail: user.email ?? null,
    };
  } catch (err) {
    return {
      mode: 'error',
      pendingCount: await database.sync_queue.count(),
      lastSyncedAt: getLastSyncedAt(),
      userEmail: null,
      errorMessage: err instanceof Error ? err.message : 'Lỗi đồng bộ dữ liệu',
    };
  }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleBackgroundSync(): void {
  if (!isSupabaseConfigured) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void syncWithSupabase();
  }, 1500);
}
