import { describe, it, expect } from 'vitest';
import { mergeRecordsLww } from './syncEngine';
import type { SyncableRecord } from '../domain/types';

interface SampleRec extends SyncableRecord {
  name: string;
}

describe('syncEngine mergeRecordsLww', () => {
  it('merges local and remote using Last-Write-Wins by updatedAt', () => {
    const local: SampleRec[] = [
      { id: '1', name: 'Local Newer', updatedAt: '2026-12-24T12:00:00Z' },
      { id: '2', name: 'Local Older', updatedAt: '2026-12-24T08:00:00Z' },
      { id: '3', name: 'Local Only', updatedAt: '2026-12-24T09:00:00Z' },
    ];
    const remote: SampleRec[] = [
      { id: '1', name: 'Remote Older', updatedAt: '2026-12-24T10:00:00Z' },
      { id: '2', name: 'Remote Newer', updatedAt: '2026-12-24T14:00:00Z', deletedAt: '2026-12-24T14:00:00Z' },
      { id: '4', name: 'Remote Only', updatedAt: '2026-12-24T11:00:00Z' },
    ];

    const res = mergeRecordsLww(local, remote);
    expect(res.toPush.map((r) => r.id).sort()).toEqual(['1', '3']);
    expect(res.toPull.map((r) => r.id).sort()).toEqual(['2', '4']);
    const rec2 = res.merged.find((r) => r.id === '2')!;
    expect(rec2.name).toBe('Remote Newer');
    expect(rec2.deletedAt).toBeTruthy();
  });
});
