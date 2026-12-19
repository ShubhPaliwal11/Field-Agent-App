# Field Visits

An offline-first mobile app for field agents who visit shops on patchy signal. Agents log a visit with a GPS-stamped shop photo and see whether each visit has reached the office. The app never loses a visit.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tests](https://img.shields.io/badge/tests-76%20unit%20%C2%B7%2012%20e2e-2ea44f)

- **Works offline.** Every visit is saved on the phone first, then sent when there is signal, with automatic retries.
- **Shows its status.** Each visit card shows **✓ Synced**, **Sending…**, or **Not sent · retrying in 20s**.
- **Proof of visit.** The photo must come from the in-app camera and is stamped with a fresh GPS fix. Fake GPS is rejected.

## Quick start

You need Node 22 (see `.nvmrc`). A phone is optional.

```sh
npm install
npm run dev
```

`dev` starts the Expo dev server, plus type-checking and unit tests in watch mode. In the terminal:

| To open the app on | Do this |
|---|---|
| Your phone | Scan the QR code with **Expo Go** |
| An Android device or emulator | Press `a` |
| A browser | Press `w` |

If something doesn't work, run `npm run doctor`. It checks Node, dependencies, the test browser, a connected Android device and free ports, and says how to fix each problem.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server, type-checker and unit tests together, in watch mode |
| `npm start` / `android` / `web` | Dev server only |
| `npm run doctor` | Checks this machine is ready |
| `npm run check` | Lint, type-check and unit tests in parallel (about 8s) |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright). Downloads Chromium on first run |
| `npm run verify` | `check`, then `test:e2e`: everything a reviewer needs |

To change the fake server's failure rate or latency, copy `.env.example` to `.env.local`.

## Architecture

Code is split into three kinds of file: `.tsx` files only render, styles live in `*.styles.ts`, and all logic is plain TypeScript. The sync engine has no React or Expo imports. The app passes in its clock, timers, storage and server, so the engine can be tested in Node.

```mermaid
flowchart TB
  subgraph UI["UI · src/ui (render only)"]
    Today[TodayScreen]
    Log[LogVisitScreen]
  end
  subgraph Hooks["Screen hooks · src/core/hooks"]
    useToday[useTodayScreen]
    useLog[useLogVisitForm]
  end
  subgraph Core["Core · plain TypeScript"]
    Repo["VisitRepository<br/>sync engine"]
    Proof[Proof-of-visit rules]
    Backoff[Retry backoff]
  end
  subgraph Edges["Device and I/O · swappable"]
    Store[("AsyncStorage<br/>one key per visit")]
    Api[Fake server]
    Device[Camera · GPS]
    Net[Network status]
  end

  Today --> useToday --> Repo
  Log --> useLog --> Repo
  useLog --> Device
  useLog --> Proof
  Repo --> Proof
  Repo --> Backoff
  Repo --> Store
  Repo --> Api
  Net -.->|back online, sync now| Repo
```

```
src/
├─ app/         Expo Router routes (one-line re-exports of src/ui)
├─ ui/          screens/ and components/ (.tsx, render only)
├─ styles/      theme.ts and one *.styles.ts per component
├─ core/
│  ├─ domain/   Visit model, validation, proof-of-visit rules
│  ├─ sync/     VisitRepository, backoff, fake server
│  ├─ storage/  visit store (AsyncStorage)
│  ├─ device/   camera, GPS, network, photo files (+ .web.ts variants)
│  ├─ services/ wiring and build-time config
│  └─ hooks/    one hook per screen: what it shows and what it does
└─ utils/       pure helpers: dates, text, location, sync messages
tests/          unit/ (Vitest) and e2e/ (Playwright)
scripts/        dev, doctor, Vitest launcher
```

## Logging a visit

```mermaid
sequenceDiagram
  actor Agent
  participant Form as Log visit form
  participant Device as Camera and GPS
  participant Repo as VisitRepository
  participant Phone as Phone storage
  participant Server

  Agent->>Form: Take photo
  Form->>Device: Location access on?
  Device-->>Form: Photo, then a fresh GPS fix
  Form->>Form: Check proof (fake GPS, age, accuracy)
  Agent->>Form: Save
  Form->>Repo: logVisit(draft)
  Repo->>Repo: Check proof again
  Repo->>Phone: Write this visit only
  Repo-->>Form: Saved, back to the list
  Repo->>Server: Send visit (its id is the idempotency key)
  alt Server accepts
    Repo->>Phone: Mark synced
  else No signal or error
    Repo->>Phone: Store the error and the next retry time
  end
```

The list shows a visit only once it is on disk. If the save fails, the form stays filled in.

## Sync lifecycle

```mermaid
stateDiagram-v2
  direction LR
  state "Saved, not sent" as Waiting
  state "Sending…" as Syncing
  state "Not sent · retrying" as Retrying
  state "✓ Synced" as Synced

  [*] --> Waiting: saved on phone
  Waiting --> Syncing: sync run
  Syncing --> Synced: accepted
  Syncing --> Retrying: failed
  Retrying --> Syncing: retry timer, reconnect, pull to refresh, app opened
  Syncing --> Waiting: app killed mid-request
```

- **Retries never stop.** The wait starts at 5s and doubles up to 5 min, with ±20% jitter so phones don't all retry at once.
- **Duplicates are impossible.** The phone gives each visit a UUID, and the server ignores a repeat.
- **One sync at a time.** Overlapping triggers share a single run, so a visit is never sent twice at once.
- **Restarts are safe.** Sync state is stored with each visit. "Sending…" is never stored, so an interrupted send is retried.
- **Nothing disappears.** Unsent visits from earlier days stay on the list until they are sent.

## Proof of visit

| Check | Result |
|---|---|
| No photo, or location off or refused | Can't save. The camera won't open without location. |
| Phone reports a mocked (fake) location | Rejected, retake |
| Photo more than 10 min old when saved, or dated ahead of the phone's clock | Rejected, retake |
| GPS fix more than 2 min older than the photo | Rejected, retake |
| Accuracy worse than ±100 m | Saved, but flagged "low accuracy" |

The rules run when the photo is taken and again when the visit is saved. They live in [`core/domain/proof.ts`](src/core/domain/proof.ts). A rooted phone or a modified app can still fake a visit. Closing that gap needs a check on the server: compare the position with the shop's location, and verify the device with Play Integrity or App Attest.

## Try the offline path

1. Log a visit. It shows **Sending…**, then **✓ Synced**.
2. Turn on **Simulate no signal**, or use airplane mode, and log another. It shows **Not sent · retrying in 5s**, then 10s, then 20s.
3. Close the app completely and reopen it. The visit is still there.
4. Turn the signal back on. The visit sends straight away.

The fake server also fails 1 request in 4, so retries happen even with signal.

## Testing

| | Tool | Tests | What it covers |
|---|---|---|---|
| Unit | Vitest, in Node | 76 | Sync engine, retries and backoff, storage, proof rules, every helper |
| End-to-end | Playwright, phone-sized Chromium | 12 | Logging, validation, simulated and real network loss, restarts, proof of visit with a faked GPS position and camera |

The tests were checked by breaking the code on purpose: removing the one-sync-at-a-time guard, ignoring the backoff, ignoring fake GPS, or allowing a missing photo. Each break made tests fail.

The end-to-end tests run the web build, because Playwright can't drive a native app. The native app was tested by hand on a Samsung Galaxy M54 (Android 16).

<details>
<summary>Bugs the tests found (all fixed)</summary>

1. While the first send was still running, the banner said "Retrying" although nothing had failed.
2. The web build didn't notice the browser going offline. NetInfo on Chromium listens only to `navigator.connection`, so the app now also listens to the window's `online` and `offline` events.
3. With no network, the form wouldn't open, because its screen was loaded as a separate file. Async routes are now off.
4. **Retake** reused a cached GPS position on web. The app now asks for a fresh fix (`maximumAge: 0`).
5. On Windows, Vitest loaded itself twice when the drive letter was lower-case (`d:\`). [`scripts/vitest.mjs`](scripts/vitest.mjs) fixes this.

</details>

## Decisions

- **AsyncStorage, not SQLite.** A day is tens of visits, and one key per visit makes each write atomic.
- **The fake server runs in the app.** You only need one command, and failures can be shown even on an emulator that is always online.
- **Visits are sent one at a time, oldest first.** On a weak connection, parallel sends tend to fail together.

## What I'd do next

- **One thing I'd change:** replace the in-app fake with a real HTTP client and a mock server (MSW in tests). Today the fake decides whether it failed by asking the app's own network status, which is circular. A real HTTP layer would bring real failures, such as timeouts, 5xx errors and conflicts, into the tests.
- Server-side proof checks (geofence and device attestation), and a hash of each photo.
- Upload photo files separately, with resumable uploads. Today only the location is sent.
- SQLite as an outbox table, removing old synced visits.
- Native end-to-end tests with Maestro, run in CI.

## Status

- **Done:** the core brief, plus two stretches: the shop photo (now a GPS-stamped proof of visit) and tests for sync and retry.
- **Not done:** the screen recording.
- **Not yet tested by hand:** the camera and GPS flow, on a phone.
