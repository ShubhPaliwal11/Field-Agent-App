import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { AppState } from 'react-native';

import { NetworkStatus } from '../device/networkStatus';
import { keepPhoto } from '../device/photos';
import { AsyncStorageVisitStore } from '../storage/visitStore';
import { FakeVisitApi } from '../sync/visitApi';
import { VisitRepository } from '../sync/visitRepository';
import { fakeServerConfig } from './config';

/** Everything the screens need, wired together once. */
export type AppServices = {
  repository: VisitRepository;
  network: NetworkStatus;
};

let services: AppServices | null = null;

/**
 * One instance for the app's lifetime, started on first use. Kept outside
 * React so effects running twice in development can't start sync twice.
 */
export function getAppServices(): AppServices {
  if (!services) {
    services = createAppServices();
    startServices(services);
  }
  return services;
}

function createAppServices(): AppServices {
  const network = new NetworkStatus();
  const repository = new VisitRepository({
    store: new AsyncStorageVisitStore(AsyncStorage),
    api: new FakeVisitApi({ isOnline: network.isOnline, ...fakeServerConfig }),
    newId: randomUUID,
    keepPhoto,
  });
  return { repository, network };
}

/**
 * When to try syncing, besides after each new visit and on retry timers:
 * at launch, when signal returns, and when the app comes back to the foreground.
 */
function startServices({ repository, network }: AppServices): void {
  network.start();
  void repository.init();

  let wasOnline = network.isOnline();
  network.subscribe(() => {
    const online = network.isOnline();
    if (online && !wasOnline) void repository.syncNow({ force: true });
    wasOnline = online;
  });

  AppState.addEventListener('change', (state) => {
    if (state === 'active') void repository.syncNow();
  });
}
