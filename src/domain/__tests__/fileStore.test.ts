import { describe, expect, it } from 'vitest';
import { selectLruEvictionIds } from '@/data/fileStore';

describe('fileStore LRU eviction', () => {
  it('evicts least-recently-accessed files while preserving recently reopened older files', () => {
    const items = [
      { id: 'old_reopened', savedAt: '2026-12-01T10:00:00Z', lastAccessedAt: 5000 },
      { id: 'mid_stale', savedAt: '2026-12-10T10:00:00Z', lastAccessedAt: 2000 },
      { id: 'legacy_no_access_field', savedAt: '2026-12-02T10:00:00Z' },
      { id: 'newest', savedAt: '2026-12-20T10:00:00Z', lastAccessedAt: 4000 },
    ];

    // Keep top 2 most recently accessed: old_reopened (5000) & legacy_no_access_field (Date.parse 2026-12-02 >> 5000)
    // Use realistic epoch ms values so legacy Date.parse fallback is compared on the same epoch scale
    const epochItems = [
      {
        id: 'old_reopened',
        savedAt: '2026-12-01T10:00:00Z',
        lastAccessedAt: Date.parse('2026-12-21T12:00:00Z'),
      },
      {
        id: 'mid_stale',
        savedAt: '2026-12-10T10:00:00Z',
        lastAccessedAt: Date.parse('2026-12-10T10:00:00Z'),
      },
      {
        id: 'legacy_oldest',
        savedAt: '2026-12-02T10:00:00Z',
      },
      {
        id: 'newest',
        savedAt: '2026-12-20T10:00:00Z',
        lastAccessedAt: Date.parse('2026-12-20T10:00:00Z'),
      },
    ];

    expect(selectLruEvictionIds(items, 4)).toEqual([]);
    expect(selectLruEvictionIds(epochItems, 2)).toEqual(['legacy_oldest', 'mid_stale']);
  });
});
