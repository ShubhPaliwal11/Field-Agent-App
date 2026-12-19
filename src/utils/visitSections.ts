import { OUTCOME_LABELS, type VisitView } from '../core/domain/visit';
import { formatDayAndTime, formatDayHeading, formatTime, isSameLocalDay } from './dates';
import { describeLocation, type LocationText } from './location';
import { describeSyncStatus, type SyncStatusText } from './syncMessages';

/** Everything a visit card shows, already worked out, so the card only renders. */
export type VisitCardModel = {
  id: string;
  shopName: string;
  outcomeLabel: string;
  note: string;
  photoUri: string | null;
  whenLabel: string;
  /** Where the photo was taken, or a note that no location was recorded. */
  location: LocationText;
  sync: SyncStatusText;
};

export type VisitSection = {
  key: 'today' | 'earlier';
  title: string;
  data: VisitCardModel[];
  /** Shown under the heading when the section has no visits. */
  emptyText: string | null;
};

type Formatters = {
  dayHeading?: (date: Date) => string;
  time?: (iso: string) => string;
  dayAndTime?: (iso: string) => string;
};

/**
 * Today's visits, plus visits from earlier days that still haven't been sent.
 * Older visits leave the list once synced, but never while they're unsent.
 * Input is expected newest first (as the repository provides it).
 */
export function buildVisitSections(visits: readonly VisitView[], now: number, formatters: Formatters = {}): VisitSection[] {
  const dayHeading = formatters.dayHeading ?? ((d) => formatDayHeading(d));
  const time = formatters.time ?? ((iso) => formatTime(iso));
  const dayAndTime = formatters.dayAndTime ?? ((iso) => formatDayAndTime(iso));
  const today = new Date(now);

  const todays: VisitCardModel[] = [];
  const earlier: VisitCardModel[] = [];
  for (const v of visits) {
    if (isSameLocalDay(new Date(v.createdAt), today)) {
      todays.push(toCardModel(v, now, time(v.createdAt)));
    } else if (v.status !== 'synced') {
      earlier.push(toCardModel(v, now, dayAndTime(v.createdAt)));
    }
  }

  const sections: VisitSection[] = [
    {
      key: 'today',
      title: dayHeading(today),
      data: todays,
      emptyText: todays.length === 0 ? 'No visits logged today yet.' : null,
    },
  ];
  if (earlier.length > 0) {
    sections.push({ key: 'earlier', title: 'Earlier days · not sent yet', data: earlier, emptyText: null });
  }
  return sections;
}

function toCardModel(v: VisitView, now: number, whenLabel: string): VisitCardModel {
  return {
    id: v.id,
    shopName: v.shopName,
    outcomeLabel: OUTCOME_LABELS[v.outcome],
    note: v.note,
    photoUri: v.photoUri,
    whenLabel,
    location: describeLocation(v.location),
    sync: describeSyncStatus(v, now),
  };
}
