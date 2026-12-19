// npm run dev: the Expo dev server, plus type-checking and unit tests in watch mode.
//
// Expo gets the real terminal, so its QR code and keys (a = Android, i = iOS,
// w = web, r = reload) work exactly as with `npm start`. The two watchers print
// prefixed lines underneath. Quitting Expo (Ctrl+C) stops the watchers too.
//
// Extra arguments go to Expo: `npm run dev -- --android`, `npm run dev -- --clear`.
import { concurrently } from 'concurrently';

const expoArgs = process.argv
  .slice(2)
  .map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg))
  .join(' ');

const { result } = concurrently(
  [
    // raw: Expo only shows its QR code and shortcuts when attached to a terminal.
    { name: 'app', command: `npx expo start ${expoArgs}`.trim(), raw: true },
    // --preserveWatchOutput: otherwise tsc clears the screen, QR code included.
    { name: 'types', command: 'npx tsc --noEmit --watch --preserveWatchOutput', prefixColor: 'blue' },
    { name: 'tests', command: 'node scripts/vitest.mjs watch --reporter=dot', prefixColor: 'green' },
  ],
  { prefix: 'name', killOthersOn: ['success', 'failure'], successCondition: 'command-app' },
);

result.then(
  () => process.exit(0),
  () => process.exit(1),
);
