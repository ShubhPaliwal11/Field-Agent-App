// Starts Vitest from the project folder with an upper-case drive letter.
//
// On Windows, a terminal opened at "d:\ID8" (lower case, as VS Code does) makes
// Vitest 5 load itself twice under two spellings of the same path. Every test
// file then fails with "Cannot read properties of undefined (reading 'config')".
// On macOS and Linux this changes nothing.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = path.resolve(here).replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const cli = path.join(root, 'node_modules', 'vitest', 'vitest.mjs');

const { status } = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
process.exit(status ?? 1);
