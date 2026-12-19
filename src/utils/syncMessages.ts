import type { VisitView } from '../core/domain/visit';
import { formatWait, pluralize } from './text';

/** How a message should look. The styles map each tone to colours. */
export type Tone = 'good' | 'busy' | 'neutral' | 'warning' | 'offline';

export type SyncStatusText = { label: string; tone: Tone; detail: string | null };

type StatusInput = Pick<VisitView, 'status' | 'nextAttemptAt' | 'lastError' | 'failedAttempts'>;

/** The badge on one visit: does the office have it yet? */
export function describeSyncStatus(visit: StatusInput, now: number): SyncStatusText {
  switch (visit.status) {
    case 'synced':
      return { label: '✓ Synced', tone: 'good', detail: null };
    case 'syncing':
      return { label: 'Sending…', tone: 'busy', detail: null };
    case 'waiting':
      return { label: 'Saved on phone · not sent yet', tone: 'neutral', detail: null };
    case 'retrying': {
      const wait = visit.nextAttemptAt ? Date.parse(visit.nextAttemptAt) - now : 0;
      return {
        label: `Not sent · retrying ${formatWait(wait)}`,
        tone: 'warning',
        detail: `${visit.lastError ?? 'Failed'} · ${pluralize(visit.failedAttempts, 'try', 'tries')} so far · saved on phone`,
      };
    }
  }
}

export type SyncCounts = { total: number; unsent: number; retrying: number };

export function countSyncStates(visits: readonly Pick<VisitView, 'status'>[]): SyncCounts {
  let unsent = 0;
  let retrying = 0;
  for (const v of visits) {
    if (v.status !== 'synced') unsent++;
    if (v.status === 'retrying') retrying++;
  }
  return { total: visits.length, unsent, retrying };
}

/** The banner at the top of the list: the state of everything at a glance. */
export function describeSyncSummary({ online, total, unsent, retrying }: SyncCounts & { online: boolean }): {
  text: string;
  tone: Tone;
} {
  if (!online) {
    return {
      text:
        unsent > 0
          ? `No signal. ${pluralize(unsent, 'visit')} saved on this phone will send when signal returns.`
          : 'No signal. New visits are saved on this phone and sent later.',
      tone: 'offline',
    };
  }
  if (retrying > 0) {
    return {
      text: `${pluralize(unsent, 'visit')} not sent yet. Retrying automatically. Pull down to retry now.`,
      tone: 'warning',
    };
  }
  if (unsent > 0) {
    // Nothing has failed: these are on their way (first attempt in progress or queued).
    return { text: `Sending ${pluralize(unsent, 'visit')}…`, tone: 'busy' };
  }
  return { text: total === 0 ? 'Online. Nothing waiting to send.' : 'All visits sent.', tone: 'good' };
}
