// The one record this app is about. Kept flat so it serialises to JSON as-is.

export const OUTCOMES = ['order_placed', 'follow_up', 'not_interested', 'shop_closed'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const OUTCOME_LABELS: Record<Outcome, string> = {
  order_placed: 'Order placed',
  follow_up: 'Follow-up needed',
  not_interested: 'Not interested',
  shop_closed: 'Shop closed',
};

/** The choices on the form, in display order. */
export const OUTCOME_OPTIONS: readonly { value: Outcome; label: string }[] = OUTCOMES.map((value) => ({
  value,
  label: OUTCOME_LABELS[value],
}));

export type Visit = {
  /** Generated on the phone. Also the idempotency key the server dedupes on. */
  id: string;
  shopName: string;
  outcome: Outcome;
  note: string;
  /** file:// URI inside the app's document directory, or null. */
  photoUri: string | null;
  /** ISO timestamp of when the agent logged the visit. */
  createdAt: string;

  // Sync bookkeeping. Persisted with the visit so it survives restarts.
  /** ISO timestamp the server accepted it; null until then. */
  syncedAt: string | null;
  /** How many sync attempts have failed so far. */
  failedAttempts: number;
  lastError: string | null;
  /** ISO timestamp of the next automatic retry; null means "due now". */
  nextAttemptAt: string | null;
};

/** What the agent typed into the form. */
export type VisitDraft = {
  shopName: string;
  outcome: Outcome | null;
  note: string;
  /** Temporary URI from the camera; copied somewhere durable on save. */
  photoUri?: string | null;
};

/**
 * What the UI shows. `syncing` is never persisted: if the app dies mid-request
 * the visit is simply still unsynced on next launch and gets sent again.
 */
export type SyncStatus = 'synced' | 'syncing' | 'waiting' | 'retrying';

export type VisitView = Visit & { status: SyncStatus };

export function validateDraft(draft: VisitDraft): string | null {
  if (draft.shopName.trim().length === 0) return 'Enter the shop name.';
  if (draft.outcome === null || !OUTCOMES.includes(draft.outcome)) return 'Pick an outcome.';
  return null;
}
