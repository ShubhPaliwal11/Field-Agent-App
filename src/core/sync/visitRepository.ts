import { proofProblem } from '../domain/proof';
import { validateDraft, type Visit, type VisitDraft, type VisitView } from '../domain/visit';
import type { VisitStore } from '../storage/visitStore';
import { retryDelayMs } from './backoff';
import type { VisitApi } from './visitApi';

type Deps = {
  store: VisitStore;
  api: VisitApi;
  newId: () => string;
  /** Moves a temporary camera photo somewhere durable; returns the new URI. */
  keepPhoto?: (tempUri: string, visitId: string) => Promise<string>;
  now?: () => number;
  backoff?: (failedAttempts: number) => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
};

type SyncOptions = {
  /**
   * Ignore backoff and try every unsynced visit now. Used when the agent asks
   * (pull to refresh) or when signal comes back, since the backoff was only
   * waiting for the network in the first place.
   */
  force?: boolean;
};

/**
 * Owns the list of visits. Every change is written to the phone first, then
 * the in-memory copy is updated, then subscribers re-render.
 *
 * Plain TypeScript with no React or Expo imports, so it is tested directly.
 */
export class VisitRepository {
  private readonly visits = new Map<string, Visit>();
  private readonly inFlight = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private snapshot: VisitView[] = [];
  private running: Promise<void> | null = null;
  private rerunRequested = false;
  private rerunForced = false;
  private timer: unknown = null;
  private disposed = false;
  private loadState: 'loading' | 'ready' | 'failed' = 'loading';

  private readonly now: () => number;
  private readonly backoff: (failedAttempts: number) => number;
  private readonly setTimer: (fn: () => void, ms: number) => unknown;
  private readonly clearTimer: (handle: unknown) => void;

  constructor(private readonly deps: Deps) {
    this.now = deps.now ?? Date.now;
    this.backoff = deps.backoff ?? ((n) => retryDelayMs(n));
    this.setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = deps.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  }

  /**
   * Load what is on the phone, then try to send anything unsynced. Launch
   * ignores old backoff: the agent just opened the app and may have signal now.
   */
  async init(): Promise<void> {
    this.loadState = 'loading';
    this.emit();
    try {
      const stored = await this.deps.store.loadAll();
      for (const visit of stored) this.visits.set(visit.id, visit);
      this.loadState = 'ready';
    } catch {
      // Show an error rather than an empty list, which would look like lost data.
      this.loadState = 'failed';
    }
    this.emit();
    if (this.loadState === 'ready') void this.syncNow({ force: true });
  }

  /** Until 'ready', an empty list means "not read yet", not "no visits". */
  getLoadState(): 'loading' | 'ready' | 'failed' {
    return this.loadState;
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = null;
    this.listeners.clear();
  }

  // ---- reading (shaped for React's useSyncExternalStore) ----

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): VisitView[] => this.snapshot;

  // ---- writing ----

  /**
   * Resolves only once the visit is saved on the phone. If saving fails this
   * rejects and nothing is shown as saved, so the form can keep the input.
   */
  async logVisit(draft: VisitDraft): Promise<Visit> {
    // Checked here as well as in the form: the photo may have aged since it was
    // taken, and the record must not depend on the screen getting it right.
    const problem = validateDraft(draft) ?? proofProblem(draft.proof, this.now());
    if (problem) throw new Error(problem);
    const proof = draft.proof!;

    const id = this.deps.newId();
    // Photo first: a saved record must never point at a file that is gone.
    const photoUri = this.deps.keepPhoto ? await this.deps.keepPhoto(proof.photoUri, id) : proof.photoUri;

    const visit: Visit = {
      id,
      shopName: draft.shopName.trim(),
      outcome: draft.outcome!,
      note: draft.note.trim(),
      photoUri,
      photoTakenAt: proof.photoTakenAt,
      location: { ...proof.location },
      createdAt: new Date(this.now()).toISOString(),
      syncedAt: null,
      failedAttempts: 0,
      lastError: null,
      nextAttemptAt: null,
    };

    await this.deps.store.save(visit);
    this.visits.set(id, visit);
    this.emit();
    void this.syncNow();
    return visit;
  }

  /**
   * Send every unsynced visit that is due. Calls made while a run is already
   * going don't start a second run (which could send a visit twice at once);
   * they make the current run go round once more when it finishes.
   */
  syncNow(options: SyncOptions = {}): Promise<void> {
    if (this.disposed) return Promise.resolve();
    if (this.running) {
      this.rerunRequested = true;
      this.rerunForced ||= options.force === true;
      return this.running;
    }
    this.running = this.runLoop(options.force === true).finally(() => {
      this.running = null;
      this.scheduleNextRetry();
    });
    return this.running;
  }

  private async runLoop(force: boolean): Promise<void> {
    let forceThisPass = force;
    do {
      this.rerunRequested = false;
      this.rerunForced = false;
      await this.syncPass(forceThisPass);
      forceThisPass = this.rerunForced;
    } while (this.rerunRequested && !this.disposed);
  }

  private async syncPass(force: boolean): Promise<void> {
    const due = [...this.visits.values()]
      .filter((v) => v.syncedAt === null && (force || this.isDue(v)))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)); // oldest first

    // One at a time: on a weak connection parallel uploads mostly just fail together.
    for (const visit of due) {
      if (this.disposed) return;
      await this.pushOne(visit.id);
    }
  }

  private async pushOne(id: string): Promise<void> {
    const before = this.visits.get(id);
    if (!before || before.syncedAt !== null) return;

    this.inFlight.add(id);
    this.emit();

    let after: Visit;
    try {
      await this.deps.api.pushVisit(before);
      after = { ...before, syncedAt: new Date(this.now()).toISOString(), lastError: null, nextAttemptAt: null };
    } catch (error) {
      const failedAttempts = before.failedAttempts + 1;
      after = {
        ...before,
        failedAttempts,
        lastError: error instanceof Error ? error.message : String(error),
        nextAttemptAt: new Date(this.now() + this.backoff(failedAttempts)).toISOString(),
      };
    } finally {
      this.inFlight.delete(id);
    }

    try {
      await this.deps.store.save(after);
    } catch {
      // The server may have the visit but the phone can't record that. Leave the
      // stored copy as unsynced: it will be sent again and the server dedupes by id.
    }
    this.visits.set(id, after);
    this.emit();
  }

  private isDue(visit: Visit): boolean {
    return visit.nextAttemptAt === null || Date.parse(visit.nextAttemptAt) <= this.now();
  }

  /** Arm a single timer for the earliest pending retry. */
  private scheduleNextRetry(): void {
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = null;
    if (this.disposed) return;

    let earliest = Infinity;
    for (const v of this.visits.values()) {
      if (v.syncedAt !== null) continue;
      const at = v.nextAttemptAt === null ? this.now() : Date.parse(v.nextAttemptAt);
      earliest = Math.min(earliest, at);
    }
    if (earliest === Infinity) return;

    const delay = Math.max(0, earliest - this.now());
    this.timer = this.setTimer(() => {
      this.timer = null;
      void this.syncNow();
    }, delay);
  }

  private emit(): void {
    this.snapshot = [...this.visits.values()]
      .map((v): VisitView => ({ ...v, status: this.statusOf(v) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)); // newest first
    for (const listener of this.listeners) listener();
  }

  private statusOf(v: Visit): VisitView['status'] {
    if (v.syncedAt !== null) return 'synced';
    if (this.inFlight.has(v.id)) return 'syncing';
    return v.failedAttempts > 0 ? 'retrying' : 'waiting';
  }
}
