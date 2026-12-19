# Field Visits

A small Android/iOS app for a field agent who visits shops all day. Log a visit, see today's visits, and see for each one whether the office has it yet. It works with no signal: every visit is saved on the phone first and sent when it can be.

Each visit needs a photo of the shop front taken in the app, stamped with the phone's GPS position at that moment, so a visit can't be logged from somewhere else.

Expo SDK 58, React Native 0.88, TypeScript, Expo Router. Unit tests with Vitest, end-to-end tests with Playwright.

## Run it

You need Node 22.13+ and either an Android phone with USB debugging on, an Android emulator, or the **Expo Go** app on any phone.

```sh
npm install && npm run android
```

That starts the dev server and opens the app on the connected Android device or emulator; Expo installs Expo Go on it if needed. To use your own phone over Wi-Fi instead, run `npm start` and scan the QR code with Expo Go.

## Test it

```sh
npm test            # Vitest unit tests: sync, storage, proof of visit, utils (no device needed, about 1s)
npm run test:e2e    # Playwright: the whole app in a phone-sized browser (about 1 min, builds first)
npm run typecheck
```

Before the first `test:e2e`, install Playwright's browser once: `npx playwright install chromium`.

## Try the offline path

1. Log a visit: shop name, outcome, and **Take photo** (allow camera and location when asked). The form shows the photo with its coordinates and accuracy. Save, and it appears at the top of the list as **Sending…**, then **✓ Synced**.
2. Turn on **Simulate no signal** (the dashed box on the main screen), or put the phone in airplane mode.
3. Log another visit. It says **Not sent · retrying in 5s**, then 10s, 20s and so on, with the reason and the number of tries.
4. Close the app completely and reopen it. The visit is still there.
5. Turn the signal back on. It sends straight away, without waiting out the retry timer.

Even with signal, the fake server fails about 1 request in 4, like a patchy connection, so you will sometimes see a retry happen on its own.

## Project layout

UI, styles and logic are kept apart: `.tsx` files only render, every style lives in a `.styles.ts` file, and all logic is in plain `.ts`.

```
src/
  app/          Expo Router's route table: one-line files pointing into src/ui
  ui/           every .tsx file, rendering only
    screens/      TodayScreen, LogVisitScreen
    components/   VisitCard, SyncBadge, SyncSummary, DemoSwitch
  styles/       theme.ts plus one <Component>.styles.ts per screen or component
  core/         app logic (.ts, no JSX)
    domain/       the Visit record, validation, and the proof-of-visit rules
    storage/      saving visits on the phone (AsyncStorage)
    sync/         the sync engine, retry delays, the fake server
    device/       connectivity, camera, GPS, photo files (with .web.ts variants)
    services/     wiring, build-time config, React context
    hooks/        useTodayScreen, useLogVisitForm: what each screen shows and does
  utils/        small pure helpers: dates, text, location, timeouts, sync messages, list sections
scripts/        vitest.mjs: starts Vitest with a consistent drive letter on Windows (see Tests)
tests/
  unit/         Vitest: core/ and utils/
  e2e/          Playwright: the whole app
```

Expo Router needs route files in `src/app/`. Its option to move them is documented as "avoid using", so those files just re-export screens from `src/ui/`.

## Proof of visit

A visit can only be saved with a photo taken **in the app's camera**. There is no gallery option, because a gallery photo could be old or from somewhere else. Straight after the shutter, the app takes a fresh, high-accuracy GPS fix and keeps it with the photo. The rules live in `core/domain/proof.ts`:

| Check | Result |
|---|---|
| No photo | Can't save |
| The phone says the position is **mocked** (a fake GPS app, or a spoofing tool on iOS) | Photo rejected, must retake |
| Photo more than 10 minutes old by the time the visit is saved | Must retake at the shop |
| Photo time ahead of the phone's clock (clock wound back) | Must retake |
| GPS fix more than 2 minutes older than the photo (a stale cached position) | Must retake |
| Accuracy worse than ±100 m, or unknown | **Saved, but flagged** "low accuracy", with a hint to step outside and retake |
| Location permission refused, or GPS off | The camera doesn't open; the app says what to turn on |

Location access is checked *before* the camera opens, so an agent is never asked for a photo that can't be used. The same rules run again when the visit is saved, so the record doesn't rely on the screen getting it right. The visit stores raw facts (coordinates, accuracy, fix time, mock flag, photo time), and the judgements are made from them, so they can be re-checked later. Each card shows the location, for example `📍 19.07600, 72.87770 · ±12 m`. Visits logged before this feature show "No location recorded".

**What this doesn't stop.** A rooted phone or a modified app can still fake all of it, and the mock-location flag is a signal, not proof. Real protection needs the server to re-check each visit against the shop's registered coordinates (a geofence), plus device attestation (Play Integrity / App Attest). See "What I'd do next".

## How it works

The parts that matter for "nothing is lost":

- **Saved before it is shown as saved.** `logVisit` resolves only after the visit is written to the phone. If that write fails the form stays filled in and shows an error, and nothing appears in the list.
- **One storage key per visit.** Saving a visit never rewrites the others, so a crash mid-write can only affect the record being written.
- **Sync state is stored with the visit** (`syncedAt`, `failedAttempts`, `lastError`, `nextAttemptAt`), so it survives restarts. "Sending…" is never stored: if the app dies mid-request, the visit is still unsent on the next launch and gets sent again.
- **Sending twice is safe.** Each visit gets a UUID on the phone, and the fake server stores visits by that id. A retry after a lost response cannot create a duplicate. A real backend would need the same rule.
- **Retries never give up.** The delay doubles from 5 seconds up to a 5-minute cap, with ±20% jitter so phones that lose signal together don't all retry at once. There is no attempt limit.
- **Sync runs when it is likely to work:** after each new visit, on the retry timer, at launch, when the app returns to the foreground, when the connection comes back, and on pull-to-refresh. Overlapping triggers share one run, so a visit is never sent twice at the same time.
- **Old unsent visits stay visible.** The list shows today's visits plus any from earlier days that still haven't been sent, so nothing quietly drops off the screen.
- **Photos are copied out of the camera cache** into the app's documents folder *before* the visit is saved, so a saved visit never points at a file the OS has cleaned up.

The sync engine (`core/sync/visitRepository.ts`) is plain TypeScript with no React or Expo imports. The clock, timers, storage and server are all passed in, which is what makes it easy to test.

## Tests

**Unit tests (Vitest, 76 tests).** These run in Node, so they only cover code with no React Native imports, which is why the logic is kept out of the `.tsx` files.

- `core/visitRepository.test.ts`: the visit is written before it is sent; a failed save shows nothing as logged; a failure is stored and retried at 5s, then 10s, and goes through once signal returns; pull-to-refresh skips the backoff; overlapping syncs never send a visit twice; an unsent visit survives a restart and is sent on launch; backoff numbers and jitter; the server dedupes a repeated visit.
- `core/visitStore.test.ts`: data survives a new store instance; one key per visit; saving again replaces; an unreadable record is skipped but not deleted.
- `core/proof.test.ts`: every proof rule and its edges (fake GPS, 10-minute limit, clock wound back, stale fix, accuracy), and the capture order: location access before the camera, GPS straight after the shot.
- `core/visitRepository.test.ts` also checks that a visit stores its location, and that fake GPS, a missing photo or a stale photo is refused at save time even if the screen let it through.
- `core/visit.test.ts`: form validation, the outcome options, and loading visits saved before the photo was required.
- `utils/*.test.ts`: every helper, including midnight boundaries, retry countdown wording, the summary banner, the location line, and the GPS timeout.

To check the tests catch real bugs, I broke the code on purpose and confirmed tests failed:
- Removing the guard against overlapping syncs failed 2 tests.
- Ignoring the backoff failed 1.
- Ignoring the fake-GPS flag failed 3: at the rule, at capture, and at save.
- Letting a missing photo through the proof rules failed 1. The form's own check still blocks it, which is the intended second layer.

All breaks were reverted.

`npm test` runs `scripts/vitest.mjs` rather than Vitest directly. On Windows, a terminal opened at `d:\ID8` (lower-case drive, as VS Code does) makes Vitest 5 load itself twice, and every file then fails with "Cannot read properties of undefined (reading 'config')". The script starts Vitest with the drive letter upper-cased. It changes nothing on macOS or Linux.

**End-to-end tests (Playwright, 12 tests).** These run the web build of the whole app (screens, sync engine, storage, fake server) in a phone-sized Chromium. That build turns off the fake server's random failures, so every failure in a test is one the test caused. The tests cover: logging a visit and seeing it sync; form validation; newest-first order; the no-signal switch, including an automatic retry and sending on reconnect; a **real** network drop (`context.setOffline`); visits surviving a reload, both unsent and synced; and proof of visit. For proof of visit, the browser's GPS is set with `setGeolocation` and the camera is answered with a test image. Those tests cover the photo and coordinates on the form and the card, both surviving a reload, a weak fix being flagged and then fixed by a retake, and refused location access explaining itself without opening the camera.

Playwright can't drive a native Android app, so these tests use the browser build. They test the app's behaviour, not the native layer. The native app was checked by hand on a Samsung Galaxy M54 (Android 16) in Expo Go. For native end-to-end tests I'd add Maestro (see below).

**Bugs the testing found, all fixed:**

1. On the phone, while the first send was in progress, the banner said "Retrying automatically" although nothing had failed. It now says "Sending 1 visit…". A unit test covers this.
2. Playwright, real network drop: the web build didn't notice when the browser went offline. On Chromium, NetInfo listens only to `navigator.connection` events, which don't fire for that. The app now also listens to the window's `online`/`offline` events (`core/device/connectivityEvents.web.ts`).
3. Playwright, same test: with no network, the form wouldn't open. The web build loaded each screen as a separate file on first use, which can't happen offline. Async routes are now turned off, so the whole app is one bundle.
4. Playwright, weak-GPS test: **Retake** kept the old position. expo-location's web build asks the browser with `maximumAge: Infinity`, which accepts any cached position. It now asks for a fresh fix only. On Android, expo-location already requests a fresh fix; the 2-minute staleness rule covers both.
5. The intermittent "no tests" Vitest failure turned out to be the Windows drive-letter issue described above.

## Decisions and trade-offs

- **AsyncStorage over SQLite.** A day is tens of visits, and one key per visit gives atomic writes per record with the simplest code. SQLite is what I'd move to for history and queries (see below).
- **The fake server runs inside the app.** It adds latency, fails at random, and fails when the phone has no connection (real or simulated). That makes the app run with one command, with nothing else to start, and lets the failure path be shown on an emulator that is always online.
- **Visits are sent one at a time, oldest first.** On a weak connection, parallel uploads mostly fail together, and in-order delivery is easier for a backend to reason about.

## What I'd do next

- **Server-side proof checks:** compare each visit's coordinates with the shop's registered location (reject or flag anything outside, say, 150 m), and add device attestation (Play Integrity / App Attest) so a modified app can't send made-up visits. Also hash the photo at capture time so the server can tell if the image was swapped before upload.
- **One thing I'd change:** replace the in-app fake with a real HTTP client talking to a mock server (MSW in tests, a tiny local server for the demo). Right now the fake decides it has failed by asking the app's own network status, which is a little circular. A real HTTP layer would show real failure modes (timeouts, 5xx, 409 conflicts) and test the request code too.
- Native end-to-end tests with Maestro, on an emulator in CI, alongside the Playwright ones.
- Upload photos separately from the visit record, with their own sync state and resumable uploads. Today the photo and its location are saved on the phone and the location is sent with the visit, but no image bytes are uploaded.
- Move storage to SQLite (`expo-sqlite`) as an outbox table, and prune synced visits older than a few weeks.
- Tell the agent when something has failed for a long time (for example, unsent for over a day), and let them edit or delete a visit that hasn't been sent.

## Where I stopped

- Core and two stretches done: the shop photo (now a required, GPS-stamped proof of visit) and tests for the sync and retry logic (plus end-to-end tests).
- Not done: the screen recording.
- Checked on: a Samsung Galaxy M54 (Android 16) in Expo Go 58 for logging, sync and offline, plus Chromium via Playwright for everything including proof of visit. The camera-plus-GPS flow still needs a hand check on the phone.
