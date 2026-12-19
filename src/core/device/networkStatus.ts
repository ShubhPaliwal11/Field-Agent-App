import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

import { watchBrowserConnectivity } from './connectivityEvents';

/**
 * Real connectivity from NetInfo, combined with a "simulate no signal"
 * switch so the failure path can be shown on an emulator that is always online.
 */
export class NetworkStatus {
  private deviceOnline = true;
  private simulatedOffline = false;
  private readonly listeners = new Set<() => void>();
  private stopWatching: (() => void)[] = [];

  start(): void {
    const update = (state: NetInfoState) => this.setDeviceOnline(isOnline(state));
    this.stopWatching = [
      NetInfo.addEventListener(update),
      watchBrowserConnectivity(() => void NetInfo.refresh().then(update)),
    ];
  }

  stop(): void {
    for (const stop of this.stopWatching) stop();
    this.stopWatching = [];
  }

  isOnline = (): boolean => this.deviceOnline && !this.simulatedOffline;

  isSimulatedOffline = (): boolean => this.simulatedOffline;

  setSimulatedOffline(value: boolean): void {
    this.update(() => {
      this.simulatedOffline = value;
    });
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Snapshot for useSyncExternalStore; a string so it compares by value. */
  getSnapshot = (): string => `${this.deviceOnline}|${this.simulatedOffline}`;

  private setDeviceOnline(value: boolean): void {
    this.update(() => {
      this.deviceOnline = value;
    });
  }

  private update(change: () => void): void {
    const before = this.getSnapshot();
    change();
    if (this.getSnapshot() !== before) for (const l of this.listeners) l();
  }
}

function isOnline(state: NetInfoState): boolean {
  // isInternetReachable is null while unknown; only treat an explicit false as offline.
  return state.isConnected !== false && state.isInternetReachable !== false;
}
