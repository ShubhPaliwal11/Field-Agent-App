import { normalizeVisit, type Visit } from '../domain/visit';

/**
 * Where visits live on the phone. The sync engine only knows this interface,
 * so tests can swap in memory storage and the app can move to SQLite later.
 */
export interface VisitStore {
  loadAll(): Promise<Visit[]>;
  /** Insert or replace one visit. Must not resolve until the write is durable. */
  save(visit: Visit): Promise<void>;
}

/** Minimal slice of the AsyncStorage API we use, so it can be faked in tests. */
export type KeyValueStorage = {
  getAllKeys(): Promise<readonly string[]>;
  multiGet(keys: readonly string[]): Promise<readonly (readonly [string, string | null])[]>;
  setItem(key: string, value: string): Promise<void>;
};

const PREFIX = 'visit:';

/**
 * One AsyncStorage key per visit. Saving a visit never rewrites the others,
 * so a crash mid-write can at worst affect the one record being written.
 */
export class AsyncStorageVisitStore implements VisitStore {
  constructor(
    private readonly storage: KeyValueStorage,
    private readonly log: (message: string) => void = console.warn,
  ) {}

  async loadAll(): Promise<Visit[]> {
    const keys = (await this.storage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    const entries = await this.storage.multiGet(keys);
    const visits: Visit[] = [];
    for (const [key, raw] of entries) {
      if (raw === null) continue;
      try {
        visits.push(normalizeVisit(JSON.parse(raw)));
      } catch {
        // Leave the bad entry in storage so nothing is destroyed; just skip it.
        this.log(`Skipping unreadable visit record ${key}`);
      }
    }
    return visits;
  }

  async save(visit: Visit): Promise<void> {
    await this.storage.setItem(PREFIX + visit.id, JSON.stringify(visit));
  }
}

/** For tests and as a reference implementation. */
export class MemoryVisitStore implements VisitStore {
  readonly records = new Map<string, Visit>();
  failNextSave = false;

  async loadAll(): Promise<Visit[]> {
    return [...this.records.values()].map((v) => ({ ...v }));
  }

  async save(visit: Visit): Promise<void> {
    if (this.failNextSave) {
      this.failNextSave = false;
      throw new Error('Disk full');
    }
    this.records.set(visit.id, { ...visit });
  }
}
