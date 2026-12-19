import { describe, expect, it } from 'vitest';

import type { VisitView } from '../../../src/core/domain/visit';
import { countSyncStates, describeSyncStatus, describeSyncSummary } from '../../../src/utils/syncMessages';

const NOW = Date.parse('2026-12-19T09:00:00.000Z');

function status(s: VisitView['status'], extra: Partial<VisitView> = {}) {
  return { status: s, nextAttemptAt: null, lastError: null, failedAttempts: 0, ...extra };
}

describe('describeSyncStatus', () => {
  it('labels synced, sending and not-yet-sent visits', () => {
    expect(describeSyncStatus(status('synced'), NOW)).toEqual({ label: '✓ Synced', tone: 'good', detail: null });
    expect(describeSyncStatus(status('syncing'), NOW)).toEqual({ label: 'Sending…', tone: 'busy', detail: null });
    expect(describeSyncStatus(status('waiting'), NOW)).toMatchObject({
      label: 'Saved on phone · not sent yet',
      tone: 'neutral',
    });
  });

  it('shows the countdown, the reason and the number of tries for a failed visit', () => {
    const text = describeSyncStatus(
      status('retrying', {
        nextAttemptAt: new Date(NOW + 12_000).toISOString(),
        lastError: 'No signal',
        failedAttempts: 3,
      }),
      NOW,
    );
    expect(text).toEqual({
      label: 'Not sent · retrying in 12s',
      tone: 'warning',
      detail: 'No signal · 3 tries so far · saved on phone',
    });
  });

  it('uses the singular for one try and a generic reason when none was recorded', () => {
    const text = describeSyncStatus(status('retrying', { failedAttempts: 1 }), NOW);
    expect(text.label).toBe('Not sent · retrying any moment');
    expect(text.detail).toBe('Failed · 1 try so far · saved on phone');
  });
});

describe('countSyncStates', () => {
  it('counts everything not synced as unsent, and failures separately', () => {
    const counts = countSyncStates([
      status('synced'),
      status('syncing'),
      status('waiting'),
      status('retrying'),
      status('retrying'),
    ]);
    expect(counts).toEqual({ total: 5, unsent: 4, retrying: 2 });
  });
});

describe('describeSyncSummary', () => {
  it('leads with "No signal" when offline, whatever else is going on', () => {
    expect(describeSyncSummary({ online: false, total: 3, unsent: 2, retrying: 1 })).toEqual({
      text: 'No signal. 2 visits saved on this phone will send when signal returns.',
      tone: 'offline',
    });
    expect(describeSyncSummary({ online: false, total: 0, unsent: 0, retrying: 0 }).text).toBe(
      'No signal. New visits are saved on this phone and sent later.',
    );
  });

  it('says it is retrying only when something has actually failed', () => {
    expect(describeSyncSummary({ online: true, total: 2, unsent: 2, retrying: 1 })).toEqual({
      text: '2 visits not sent yet. Retrying automatically. Pull down to retry now.',
      tone: 'warning',
    });
  });

  it('says "Sending" while a first attempt is under way (bug seen on the phone: it said "Retrying")', () => {
    expect(describeSyncSummary({ online: true, total: 1, unsent: 1, retrying: 0 })).toEqual({
      text: 'Sending 1 visit…',
      tone: 'busy',
    });
  });

  it('confirms when everything is sent, or nothing is waiting', () => {
    expect(describeSyncSummary({ online: true, total: 4, unsent: 0, retrying: 0 }).text).toBe('All visits sent.');
    expect(describeSyncSummary({ online: true, total: 0, unsent: 0, retrying: 0 }).text).toBe(
      'Online. Nothing waiting to send.',
    );
  });
});
