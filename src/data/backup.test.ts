import { describe, it, expect } from 'vitest';
import { BibeoGymDB, ensureDatabaseSeeded } from './db';
import { exportBackupJson, importBackupJson, validateBackupPayload } from './backup';
import { SEED_EXERCISES, SEED_ROUTINES, VIETNAMESE_GYM_FOODS } from './seed';

describe('seed & backup', () => {
  it('provides 60 exercises, valid routine references, and 35+ Vietnamese gym foods', () => {
    expect(SEED_EXERCISES).toHaveLength(60);
    expect(VIETNAMESE_GYM_FOODS.length).toBeGreaterThanOrEqual(35);
    const exIds = new Set(SEED_EXERCISES.map((e) => e.id));
    for (const r of SEED_ROUTINES) {
      for (const re of r.exercises) {
        expect(exIds.has(re.exerciseId)).toBe(true);
      }
    }
  });

  it('rejects malformed backup payloads cleanly', () => {
    expect(validateBackupPayload(null).ok).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 99, data: {} }).ok).toBe(false);
  });

  it('round-trips export and import cleanly through Dexie IndexedDB', async () => {
    const db1 = new BibeoGymDB(`test-export-${Date.now()}`);
    await ensureDatabaseSeeded(db1);
    const json = await exportBackupJson(db1);

    const db2 = new BibeoGymDB(`test-import-${Date.now()}`);
    const { importedCounts } = await importBackupJson(json, db2);
    expect(importedCounts.exercises).toBe(60);
    expect(importedCounts.routines).toBe(SEED_ROUTINES.length);
    expect(await db2.exercises.count()).toBe(60);

    await db1.delete();
    await db2.delete();
  });
});
