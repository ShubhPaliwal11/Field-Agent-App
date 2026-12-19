import { beforeEach, expect, it } from 'vitest';

import type { Visit } from '../../../src/core/domain/visit';
import { AsyncStorageVisitStore, type KeyValueStorage } from '../../../src/core/storage/visitStore';

/** Stands in for AsyncStorage: the three calls the store uses, over a Map that outlives store instances. */
class FakeKeyValueStorage implements KeyValueStorage {
  readonly data = new Map<string, string>();
  async getAllKeys() {
    return [...this.data.keys()];
  }
  async multiGet(keys: readonly string[]) {
    return keys.map((k) => [k, this.data.get(k) ?? null] as const);
  }
  async setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

function visit(id: string, overrides: Partial<Visit> = {}): Visit {
  return {
    id,
    shopName: `Shop ${id}`,
    outcome: 'follow_up',
    note: '',
    photoUri: null,
    photoTakenAt: null,
    location: null,
    createdAt: '2026-12-19T09:00:00.000Z',
    syncedAt: null,
    failedAttempts: 0,
    lastError: null,
    nextAttemptAt: null,
    ...overrides,
  };
}

let storage: FakeKeyValueStorage;

beforeEach(() => {
  storage = new FakeKeyValueStorage();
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

it('keeps each visit under its own key, so saving one never rewrites another', async () => {
  const store = new AsyncStorageVisitStore(storage);
  await store.save(visit('a'));
  await store.save(visit('b'));

  expect([...storage.data.keys()].sort()).toEqual(['visit:a', 'visit:b']);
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
  expect(storage.data.get('visit:broken')).toBe('{not json'); // still there for recovery
});

it('loads a record saved by an older version of the app, filling in the new fields', async () => {
  const { photoTakenAt: _a, location: _b, ...oldShape } = visit('legacy');
  await storage.setItem('visit:legacy', JSON.stringify(oldShape));

  const [loaded] = await new AsyncStorageVisitStore(storage).loadAll();

  expect(loaded).toMatchObject({ id: 'legacy', photoTakenAt: null, location: null });
});
