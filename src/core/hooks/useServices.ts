import { useContext, useSyncExternalStore } from 'react';

import type { VisitView } from '../domain/visit';
import type { AppServices } from '../services/appServices';
import { ServicesContext } from '../services/servicesContext';

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside <ServicesProvider>');
  return services;
}

/** All visits on the phone, newest first, re-rendering on every change. */
export function useVisits(): { visits: VisitView[]; loadState: 'loading' | 'ready' | 'failed' } {
  const { repository } = useServices();
  const visits = useSyncExternalStore(repository.subscribe, repository.getSnapshot);
  // Every change, including load state, produces a new snapshot, so this stays current.
  return { visits, loadState: repository.getLoadState() };
}

export function useNetwork(): { online: boolean; simulatedOffline: boolean } {
  const { network } = useServices();
  useSyncExternalStore(network.subscribe, network.getSnapshot);
  return { online: network.isOnline(), simulatedOffline: network.isSimulatedOffline() };
}
