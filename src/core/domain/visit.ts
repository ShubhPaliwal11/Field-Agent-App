// The one record this app is about. Kept flat so it serialises to JSON as-is.

import type { VisitLocation, VisitProof } from './proof';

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
  /** The shop-front photo, inside the app's own storage. Null only for visits from before photos were required. */
  photoUri: string | null;
  /** When the photo was taken (ISO). */
  photoTakenAt: string | null;
  /** Where the phone was when the photo was taken. */
  location: VisitLocation | null;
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

/** What the agent entered on the form. */
export type VisitDraft = {
  shopName: string;
  outcome: Outcome | null;
  note: string;
  /** Photo plus location, taken in the app. Required. */
  proof: VisitProof | null;
};

/**
 * What the UI shows. `syncing` is never persisted: if the app dies mid-request
 * the visit is simply still unsynced on next launch and gets sent again.
 */
export type SyncStatus = 'synced' | 'syncing' | 'waiting' | 'retrying';

export type VisitView = Visit & { status: SyncStatus };

/** Checks the form fields. The proof's own rules (age, fake GPS) are in proof.ts. */
export function validateDraft(draft: VisitDraft): string | null {
  if (draft.shopName.trim().length === 0) return 'Enter the shop name.';
  if (draft.outcome === null || !OUTCOMES.includes(draft.outcome)) return 'Pick an outcome.';
  if (!draft.proof) return 'Take a photo of the shop front. It records where you are, to verify the visit.';
  return null;
}

/** Fill in fields added after a record was saved, so older visits still load. */
export function normalizeVisit(stored: Partial<Visit> & Pick<Visit, 'id'>): Visit {
  return {
    shopName: '',
    outcome: 'follow_up',
    note: '',
    photoUri: null,
    photoTakenAt: null,
    location: null,
    createdAt: new Date(0).toISOString(),
    syncedAt: null,
    failedAttempts: 0,
    lastError: null,
    nextAttemptAt: null,
    ...stored,
  };
}
