// npm run doctor: checks this machine can run the app and its tests, and says
// how to fix anything that's missing. Uses only Node built-ins (plus Playwright
// if installed), so it also works before `npm install`.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as util from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

const paint = (style, text) => (util.styleText ? util.styleText(style, text) : text);
const MARK = { ok: paint('green', '✓'), warn: paint('yellow', '!'), fail: paint('red', '✗'), info: paint('gray', '·') };

let failed = false;
function report(status, label, detail) {
  if (status === 'fail') failed = true;
  console.log(`  ${MARK[status]} ${label.padEnd(18)} ${detail}`);
}

// ^22.13.0 || >=26.0.0 style ranges, as used by Expo and React Native.
function satisfies(version, range) {
  const parse = (v) => v.replace(/^v/, '').split('.').map(Number);
  const atLeast = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const have = parse(version);
  return range.split('||').some((part) => {
    const m = part.trim().match(/^(\^|>=)\s*(\d+\.\d+\.\d+)$/);
    if (!m) return false;
    const want = parse(m[2]);
    return atLeast(have, want) >= 0 && (m[1] === '>=' || have[0] === want[0]);
  });
}

function checkNode() {
  const range = pkg.engines.node;
  if (satisfies(process.version, range)) report('ok', 'Node', `${process.version}`);
  else report('fail', 'Node', `${process.version} is not supported (needs ${range}). See .nvmrc, or install Node 22 LTS.`);
}

function checkDependencies() {
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const missing = names.filter((name) => !existsSync(path.join(root, 'node_modules', name, 'package.json')));
  if (missing.length > 0) {
    report('fail', 'Dependencies', `${missing.length} of ${names.length} missing. Run: npm install`);
    return false;
  }
  const installed = path.join(root, 'node_modules', '.package-lock.json');
  const lock = path.join(root, 'package-lock.json');
  if (existsSync(installed) && statSync(lock).mtimeMs > statSync(installed).mtimeMs + 1000) {
    report('warn', 'Dependencies', 'package-lock.json changed since the last install. Run: npm install');
  } else {
    report('ok', 'Dependencies', `${names.length} packages installed`);
  }
  return true;
}

async function checkPlaywright() {
  try {
    const { chromium } = await import('@playwright/test');
    if (existsSync(chromium.executablePath())) report('ok', 'Playwright browser', 'Chromium installed');
    else report('info', 'Playwright browser', 'not installed yet; `npm run test:e2e` downloads it on first run');
  } catch {
    report('info', 'Playwright browser', 'skipped (run npm install first)');
  }
}

function checkAndroid() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const candidates = ['adb', ...(sdk ? [path.join(sdk, 'platform-tools', 'adb')] : [])];
  for (const adb of candidates) {
    const run = spawnSync(adb, ['devices'], { encoding: 'utf8', timeout: 10_000 });
    if (run.error || run.status !== 0) continue;
    const devices = run.stdout
      .split('\n')
      .slice(1)
      .map((line) => line.trim().split(/\s+/))
      .filter(([serial, state]) => serial && state);
    const ready = devices.filter(([, state]) => state === 'device');
    const unauthorized = devices.filter(([, state]) => state === 'unauthorized');
    if (ready.length > 0) report('ok', 'Android device', `${ready.length} connected: \`npm run android\` opens the app on it`);
    else if (unauthorized.length > 0) report('warn', 'Android device', 'connected but not authorised: accept "Allow USB debugging" on the phone');
    else report('info', 'Android device', 'none connected: use Expo Go and the QR code, or the browser (press w)');
    return;
  }
  report('info', 'Android device', 'adb not found: use Expo Go and the QR code, or the browser (press w)');
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = createServer()
      .once('error', () => resolve(false))
      .once('listening', () => server.close(() => resolve(true)))
      .listen(port);
  });
}

async function checkPorts() {
  if (await portIsFree(8081)) report('ok', 'Port 8081', 'free (dev server)');
  else report('warn', 'Port 8081', 'in use, probably another dev server. Expo will offer the next free port.');
  if (await portIsFree(8090)) report('ok', 'Port 8090', 'free (end-to-end tests)');
  else report('warn', 'Port 8090', 'in use: `npm run test:e2e` needs it. Stop whatever is using it.');
}

function readEnvFile(name) {
  const file = path.join(root, name);
  if (!existsSync(file)) return {};
  const entries = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*(EXPO_PUBLIC_FAKE_\w+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, { value, from: name }]);
  return Object.fromEntries(entries);
}

function checkFakeServer() {
  // Same precedence as Expo: the shell, then .env.local, then .env.
  const fromFiles = { ...readEnvFile('.env'), ...readEnvFile('.env.local') };
  const keys = ['EXPO_PUBLIC_FAKE_FAILURE_RATE', 'EXPO_PUBLIC_FAKE_LATENCY_MIN_MS', 'EXPO_PUBLIC_FAKE_LATENCY_MAX_MS'];
  const set = keys
    .map((key) => [key, process.env[key] !== undefined ? { value: process.env[key], from: 'shell' } : fromFiles[key]])
    .filter(([, found]) => found);
  if (set.length === 0) {
    report('info', 'Fake server', 'defaults (1 in 4 requests fail). To change: copy .env.example to .env.local');
  } else {
    report('info', 'Fake server', set.map(([key, { value, from }]) => `${key.replace('EXPO_PUBLIC_FAKE_', '')}=${value} (${from})`).join(', '));
  }
}

console.log(`\n${paint('bold', 'Field Visits')} · environment check\n`);
checkNode();
const installed = checkDependencies();
if (installed) await checkPlaywright();
checkAndroid();
await checkPorts();
checkFakeServer();

if (failed) {
  console.log(`\n${paint('red', 'Fix the ✗ items above, then run `npm run doctor` again.')}\n`);
  process.exit(1);
}
console.log(`\nReady. Next: ${paint('bold', 'npm run dev')}\n`);
