import { describe, expect, it } from 'vitest';

import type { VisitView } from '../../../src/core/domain/visit';
import { buildVisitSections } from '../../../src/utils/visitSections';

const NOW = Date.parse('2026-12-19T15:00:00.000Z'); // TZ is UTC in tests
const fmt = {
  dayHeading: () => 'TODAY',
  time: (iso: string) => `time(${iso.slice(11, 16)})`,
  dayAndTime: (iso: string) => `day(${iso.slice(5, 10)})`,
};

function visit(id: string, createdAt: string, status: VisitView['status'], extra: Partial<VisitView> = {}): VisitView {
  return {
    id,
    shopName: `Shop ${id}`,
    outcome: 'order_placed',
    note: '',
    photoUri: null,
    photoTakenAt: null,
    location: null,
    createdAt,
    syncedAt: status === 'synced' ? createdAt : null,
    failedAttempts: status === 'retrying' ? 1 : 0,
    lastError: null,
    nextAttemptAt: null,
    status,
    ...extra,
  };
}

describe('buildVisitSections', () => {
  it('shows where the photo was taken on the card', () => {
    const [today] = buildVisitSections(
      [
        visit('a', '2026-12-19T09:05:00.000Z', 'synced', {
          location: { latitude: 19.076, longitude: 72.8777, accuracyM: 8, capturedAt: '2026-12-19T09:05:00.000Z', mocked: false },
        }),
      ],
      NOW,
      fmt,
    );
    expect(today.data[0].location).toEqual({ text: '📍 19.07600, 72.87770 · ±8 m', tone: 'good', hint: null });
  });

  it("shows today's visits in the order given, as ready-to-render cards", () => {
    const sections = buildVisitSections(
      [
        visit('b', '2026-12-19T11:30:00.000Z', 'syncing', { note: 'Call back Monday', outcome: 'follow_up' }),
        visit('a', '2026-12-19T09:05:00.000Z', 'synced'),
      ],
      NOW,
      fmt,
    );

    expect(sections).toHaveLength(1);
    expect(sections[0]).toMatchObject({ key: 'today', title: 'TODAY', emptyText: null });
    expect(sections[0].data.map((c) => c.id)).toEqual(['b', 'a']);
    expect(sections[0].data[0]).toEqual({
      id: 'b',
      shopName: 'Shop b',
      outcomeLabel: 'Follow-up needed',
      note: 'Call back Monday',
      photoUri: null,
      whenLabel: 'time(11:30)',
      location: { text: 'No location recorded', tone: 'neutral', hint: null },
      sync: { label: 'Sending…', tone: 'busy', detail: null },
    });
  });

  it('keeps unsent visits from earlier days in their own section, with the date shown', () => {
    const sections = buildVisitSections(
      [
        visit('today', '2026-12-19T10:00:00.000Z', 'synced'),
        visit('old-unsent', '2026-12-18T16:00:00.000Z', 'retrying'),
        visit('old-synced', '2026-12-17T10:00:00.000Z', 'synced'),
      ],
      NOW,
      fmt,
    );

    expect(sections.map((s) => s.key)).toEqual(['today', 'earlier']);
    expect(sections[1].title).toBe('Earlier days · not sent yet');
    expect(sections[1].data.map((c) => c.id)).toEqual(['old-unsent']); // synced old visits drop off
    expect(sections[1].data[0].whenLabel).toBe('day(12-18)');
  });

  it('gives the empty today section a message, and no earlier section when nothing is pending', () => {
    const sections = buildVisitSections([visit('old', '2026-12-18T10:00:00.000Z', 'synced')], NOW, fmt);

    expect(sections).toHaveLength(1);
    expect(sections[0].data).toEqual([]);
    expect(sections[0].emptyText).toBe('No visits logged today yet.');
  });

  it('treats a visit from just before midnight as yesterday', () => {
    const sections = buildVisitSections(
      [visit('late', '2026-12-18T23:59:00.000Z', 'waiting')],
      Date.parse('2026-12-19T00:01:00.000Z'),
      fmt,
    );
    expect(sections[0].data).toEqual([]);
    expect(sections[1].data.map((c) => c.id)).toEqual(['late']);
  });
});
