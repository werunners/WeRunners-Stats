// Deletes the local Strava response cache (apps/web/.cache/strava).
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../.cache/strava', import.meta.url));
rmSync(dir, { recursive: true, force: true });
console.log(`Strava cache deleted: ${dir}`);
