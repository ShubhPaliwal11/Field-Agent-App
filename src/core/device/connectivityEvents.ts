/**
 * Native: NetInfo already hears connectivity changes from the OS, so there is
 * nothing extra to watch. (The web build uses connectivityEvents.web.ts.)
 */
export function watchBrowserConnectivity(_onChange: () => void): () => void {
  return () => {};
}
