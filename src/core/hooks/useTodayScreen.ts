import { useCallback, useMemo, useState } from 'react';

import { countSyncStates, describeSyncSummary } from '../../utils/syncMessages';
import { buildVisitSections } from '../../utils/visitSections';
import { useNow } from './useNow';
import { useNetwork, useServices, useVisits } from './useServices';

/** Everything the Today screen shows and does, so the screen itself only renders. */
export function useTodayScreen() {
  const { repository, network } = useServices();
  const { visits, loadState } = useVisits();
  const { online, simulatedOffline } = useNetwork();
  const counts = countSyncStates(visits);

  // Tick every second while a retry countdown is on screen; otherwise just keep "today" current.
  const now = useNow(counts.retrying > 0 ? 1_000 : 30_000);
  const sections = useMemo(() => buildVisitSections(visits, now), [visits, now]);
  const summary = describeSyncSummary({ online, ...counts });

  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await repository.syncNow({ force: true });
    } finally {
      setRefreshing(false);
    }
  }, [repository]);

  const retryLoad = useCallback(() => void repository.init(), [repository]);
  const setSimulatedOffline = useCallback((value: boolean) => network.setSimulatedOffline(value), [network]);

  return {
    loadState,
    sections,
    summary,
    refreshing,
    refresh,
    retryLoad,
    simulatedOffline,
    setSimulatedOffline,
  };
}
