import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { VisitProof } from '../../../src/core/domain/proof';
import type { Visit, VisitDraft } from '../../../src/core/domain/visit';
import { MemoryVisitStore } from '../../../src/core/storage/visitStore';
import { MAX_RETRY_MS, retryDelayMs } from '../../../src/core/sync/backoff';
import { FakeVisitApi, type VisitApi } from '../../../src/core/sync/visitApi';
import { VisitRepository } from '../../../src/core/sync/visitRepository';

// Fake clock starts at 09:00:00Z (see beforeEach); the photo was taken 30s earlier.
const proof: VisitProof = {
  photoUri: 'file:///cache/camera-123.jpg',
  photoTakenAt: '2026-12-19T08:59:30.000Z',
  location: {
    latitude: 19.07601,
    longitude: 72.87765,
    accuracyM: 12,
    capturedAt: '2026-12-19T08:59:31.000Z',
    mocked: false,
  },
};

const draft: VisitDraft = {
  shopName: '  Sharma General Store ',
  outcome: 'order_placed',
  note: 'Wants 2 cases next week',
  proof,
};

function setup({ store = new MemoryVisitStore(), api }: { store?: MemoryVisitStore; api?: VisitApi } = {}) {
  let online = true;
  const fakeApi = new FakeVisitApi({
    isOnline: () => online,
    failureRate: 0,
    random: () => 0.5,
    sleep: async () => {},
  });
  let n = 0;
  const repo = new VisitRepository({
    store,
    api: api ?? fakeApi,
    newId: () => `visit-${++n}`,
    now: () => Date.now(),
    backoff: (attempts) => retryDelayMs(attempts, () => 0.5), // no jitter
  });
  return {
    repo,
    store,
    server: fakeApi,
    setOnline: (value: boolean) => {
      online = value;
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers({
    now: new Date('2026-12-19T09:00:00Z'),
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('logging a visit', () => {
  it('writes the visit to the phone before trying to send it, then records the sync', async () => {
    const events: string[] = [];
    const store = new MemoryVisitStore();
    const save = store.save.bind(store);
    store.save = async (v: Visit) => {
      events.push(v.syncedAt ? 'save:synced' : 'save:unsynced');
      await save(v);
    };
    const api: VisitApi = { pushVisit: async () => void events.push('push') };
    const { repo } = setup({ store, api });

    const visit = await repo.logVisit(draft);
    await repo.syncNow();

    expect(events).toEqual(['save:unsynced', 'push', 'save:synced']);
    expect(store.records.get(visit.id)).toMatchObject({
      shopName: 'Sharma General Store',
      note: 'Wants 2 cases next week',
      failedAttempts: 0,
    });
    expect(repo.getSnapshot()[0].status).toBe('synced');
  });

  it('does not show the visit as logged if saving on the phone fails', async () => {
    const { repo, store, server } = setup();
    store.failNextSave = true;

    await expect(repo.logVisit(draft)).rejects.toThrow('Disk full');

    expect(repo.getSnapshot()).toHaveLength(0);
    expect(server.received.size).toBe(0);
  });

  it('rejects a visit with no shop name or no outcome', async () => {
    const { repo, store } = setup();

    await expect(repo.logVisit({ ...draft, shopName: '   ' })).rejects.toThrow('Enter the shop name.');
    await expect(repo.logVisit({ ...draft, outcome: null })).rejects.toThrow('Pick an outcome.');
    expect(store.records.size).toBe(0);
  });

  it('keeps the photo somewhere durable before saving the visit', async () => {
    const store = new MemoryVisitStore();
    let n = 0;
    const keepPhoto = vi.fn(async (_temp: string, id: string) => `file:///docs/visit-photos/${id}.jpg`);
    const repo = new VisitRepository({
      store,
      api: { pushVisit: async () => {} },
      newId: () => `visit-${++n}`,
      keepPhoto,
    });

    const visit = await repo.logVisit(draft);

    expect(keepPhoto).toHaveBeenCalledWith('file:///cache/camera-123.jpg', 'visit-1');
    expect(store.records.get(visit.id)?.photoUri).toBe('file:///docs/visit-photos/visit-1.jpg');
    repo.dispose();
  });
});

describe('proof of visit', () => {
  it('stores where and when the photo was taken with the visit', async () => {
    const { repo, store } = setup();

    const visit = await repo.logVisit(draft);

    expect(store.records.get(visit.id)).toMatchObject({
      photoTakenAt: '2026-12-19T08:59:30.000Z',
      location: { latitude: 19.07601, longitude: 72.87765, accuracyM: 12, mocked: false },
    });
    repo.dispose();
  });

  it('refuses a visit with no photo', async () => {
    const { repo, store } = setup();

    await expect(repo.logVisit({ ...draft, proof: null })).rejects.toThrow('Take a photo of the shop front');
    expect(store.records.size).toBe(0);
  });

  it('refuses fake GPS even if the screen let it through', async () => {
    const { repo, store } = setup();
    const faked = { ...proof, location: { ...proof.location, mocked: true } };

    await expect(repo.logVisit({ ...draft, proof: faked })).rejects.toThrow('Fake GPS detected');
    expect(store.records.size).toBe(0);
  });

  it('refuses a photo that went stale before the visit was saved', async () => {
    const { repo, store } = setup();
    vi.setSystemTime(new Date('2026-12-19T09:10:00Z')); // photo is now 10.5 minutes old

    await expect(repo.logVisit(draft)).rejects.toThrow('more than 10 minutes old');
    expect(store.records.size).toBe(0);
  });
});

describe('sync and retry', () => {
  it('keeps a visit that failed to send and retries it with growing delays until it goes through', async () => {
    const { repo, store, server, setOnline } = setup();
    setOnline(false);

    const visit = await repo.logVisit(draft);
    await repo.syncNow();

    expect(repo.getSnapshot()[0]).toMatchObject({ status: 'retrying', failedAttempts: 1, lastError: 'No signal' });
    expect(store.records.get(visit.id)?.failedAttempts).toBe(1); // the failure is persisted too

    // First retry is 5s later; nothing happens before then.
    await vi.advanceTimersByTimeAsync(4_999);
    expect(repo.getSnapshot()[0].failedAttempts).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(repo.getSnapshot()[0].failedAttempts).toBe(2);

    // Signal comes back; the next scheduled retry (10s) succeeds.
    setOnline(true);
    await vi.advanceTimersByTimeAsync(10_000);

    expect(repo.getSnapshot()[0].status).toBe('synced');
    expect(store.records.get(visit.id)?.syncedAt).not.toBeNull();
    expect(server.received.has(visit.id)).toBe(true);
    repo.dispose();
  });

  it('sends right away when asked (pull to refresh, signal back) instead of waiting out the backoff', async () => {
    const { repo, setOnline } = setup();
    setOnline(false);
    await repo.logVisit(draft);
    await repo.syncNow();
    expect(repo.getSnapshot()[0].status).toBe('retrying');

    setOnline(true);
    await repo.syncNow({ force: true });

    expect(repo.getSnapshot()[0].status).toBe('synced');
    repo.dispose();
  });

  it('never sends the same visit twice at the same time', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    let calls = 0;
    let release!: () => void;
    const api: VisitApi = {
      pushVisit: () => {
        calls++;
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        return new Promise<void>((resolve) => {
          release = () => {
            inFlight--;
            resolve();
          };
        });
      },
    };
    const { repo } = setup({ api });

    await repo.logVisit(draft); // starts a sync that is now waiting on the server
    const runs = [repo.syncNow(), repo.syncNow({ force: true }), repo.syncNow()];
    release();
    await Promise.all(runs);

    expect(calls).toBe(1);
    expect(maxInFlight).toBe(1);
    expect(repo.getSnapshot()[0].status).toBe('synced');
    repo.dispose();
  });

  it('still has an unsynced visit after the app restarts, and sends it on launch', async () => {
    const store = new MemoryVisitStore();
    const first = setup({ store });
    first.setOnline(false);
    const visit = await first.repo.logVisit(draft);
    await first.repo.syncNow();
    first.repo.dispose(); // app killed

    const second = setup({ store }); // app relaunched, now with signal
    await second.repo.init();
    await second.repo.syncNow();

    expect(second.repo.getSnapshot()).toHaveLength(1);
    expect(second.repo.getSnapshot()[0]).toMatchObject({ id: visit.id, status: 'synced' });
    expect(second.server.received.has(visit.id)).toBe(true);
    second.repo.dispose();
  });
});

describe('backoff', () => {
  it('doubles from 5 seconds and caps at 5 minutes, with no attempt limit', () => {
    const noJitter = () => 0.5;
    const delays = [1, 2, 3, 4, 5, 6, 7, 50].map((n) => retryDelayMs(n, noJitter) / 1000);
    expect(delays).toEqual([5, 10, 20, 40, 80, 160, 300, 300]);
  });

  it('adds at most ±20% jitter', () => {
    expect(retryDelayMs(1, () => 0)).toBe(4_000);
    expect(retryDelayMs(1, () => 1)).toBe(6_000);
    expect(retryDelayMs(99, () => 1)).toBe(MAX_RETRY_MS * 1.2);
  });
});

describe('fake server', () => {
  it('stores a visit once even if it is sent twice (idempotent by id)', async () => {
    const server = new FakeVisitApi({ isOnline: () => true, failureRate: 0, sleep: async () => {} });
    const { repo } = setup();
    const visit = await repo.logVisit(draft);

    await server.pushVisit(visit);
    await server.pushVisit(visit);

    expect(server.received.size).toBe(1);
    repo.dispose();
  });
});
