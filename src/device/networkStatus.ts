import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

/**
 * Real connectivity from NetInfo, combined with a "simulate no signal"
 * switch so the failure path can be shown on an emulator that is always online.
 */
export class NetworkStatus {
  private deviceOnline = true;
  private simulatedOffline = false;
  private readonly listeners = new Set<() => void>();
  private unsubscribe: (() => void) | null = null;

  start(): void {
    this.unsubscribe = NetInfo.addEventListener((state) => this.setDeviceOnline(isOnline(state)));
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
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
