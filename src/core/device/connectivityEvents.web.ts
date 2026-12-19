/**
 * Browser: where navigator.connection exists (Chromium), NetInfo listens only
 * to its 'change' event, which does not fire when the browser goes offline.
 * The window's online/offline events do, so watch those too.
 * Found by the Playwright "real network drop" test.
 */
export function watchBrowserConnectivity(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}
