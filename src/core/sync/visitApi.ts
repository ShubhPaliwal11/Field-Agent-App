import type { Visit } from '../domain/visit';

/** The server, as the sync engine sees it. Throws if the visit was not accepted. */
export interface VisitApi {
  pushVisit(visit: Visit): Promise<void>;
}

export class SyncError extends Error {}

type FakeOptions = {
  /** Whether the phone currently has signal (real or simulated). */
  isOnline: () => boolean;
  /** Chance a request fails even with signal, like a patchy 2G connection. */
  failureRate?: number;
  latencyMs?: { min: number; max: number };
  random?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

/**
 * Stand-in for a real endpoint, running inside the app. It behaves like a
 * server over bad signal: slow, sometimes fails, always fails offline.
 *
 * It stores visits by id, so sending the same visit twice (for example after
 * a timeout where the server did get the first request) creates no duplicate.
 */
export class FakeVisitApi implements VisitApi {
  readonly received = new Map<string, Visit>();
  private readonly failureRate: number;
  private readonly latency: { min: number; max: number };
  private readonly random: () => number;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(private readonly options: FakeOptions) {
    this.failureRate = options.failureRate ?? 0.25;
    this.latency = options.latencyMs ?? { min: 300, max: 1200 };
    this.random = options.random ?? Math.random;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  async pushVisit(visit: Visit): Promise<void> {
    if (!this.options.isOnline()) {
      throw new SyncError('No signal');
    }
    const { min, max } = this.latency;
    await this.sleep(min + (max - min) * this.random());
    if (!this.options.isOnline()) {
      throw new SyncError('Connection lost');
    }
    if (this.random() < this.failureRate) {
      throw new SyncError('Request timed out');
    }
    this.received.set(visit.id, { ...visit });
  }
}
