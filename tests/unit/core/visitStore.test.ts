import AsyncStorageMock from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import type { Visit } from '../src/domain/visit';
import { AsyncStorageVisitStore, type KeyValueStorage } from '../src/storage/visitStore';

// The official in-memory AsyncStorage mock, shared across store instances like real storage.
const storage = AsyncStorageMock as unknown as KeyValueStorage & { clear(): Promise<void> };

function visit(id: string, overrides: Partial<Visit> = {}): Visit {
  return {
    id,
    shopName: `Shop ${id}`,
    outcome: 'follow_up',
    note: '',
    photoUri: null,
    createdAt: '2026-12-19T09:00:00.000Z',
    syncedAt: null,
    failedAttempts: 0,
    lastError: null,
    nextAttemptAt: null,
    ...overrides,
  };
}

beforeEach(async () => {
  await storage.clear();
});

it('reads back what a previous instance saved (as after an app restart)', async () => {
  const before = new AsyncStorageVisitStore(storage);
  await before.save(visit('a'));
  await before.save(visit('b', { failedAttempts: 3, lastError: 'No signal' }));

  const after = new AsyncStorageVisitStore(storage);
  const loaded = await after.loadAll();

  expect(loaded.map((v) => v.id).sort()).toEqual(['a', 'b']);
  expect(loaded.find((v) => v.id === 'b')).toMatchObject({ failedAttempts: 3, lastError: 'No signal' });
});

it('replaces a visit when it is saved again', async () => {
  const store = new AsyncStorageVisitStore(storage);
  await store.save(visit('a'));
  await store.save(visit('a', { syncedAt: '2026-12-19T09:01:00.000Z' }));

  const loaded = await store.loadAll();
  expect(loaded).toHaveLength(1);
  expect(loaded[0].syncedAt).toBe('2026-12-19T09:01:00.000Z');
});

it('skips an unreadable record without deleting it, and ignores other keys', async () => {
  const warnings: string[] = [];
  const store = new AsyncStorageVisitStore(storage, (m) => warnings.push(m));
  await store.save(visit('good'));
  await storage.setItem('visit:broken', '{not json');
  await storage.setItem('some-other-setting', 'true');

  const loaded = await store.loadAll();

  expect(loaded.map((v) => v.id)).toEqual(['good']);
  expect(warnings).toEqual(['Skipping unreadable visit record visit:broken']);
  const raw = await storage.multiGet(['visit:broken']);
  expect(raw[0][1]).toBe('{not json'); // still there for recovery
});
