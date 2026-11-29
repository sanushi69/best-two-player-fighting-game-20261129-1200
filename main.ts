// Ember & Tide - Rooftop Rivals: the entry program.
// One clear job: hand the game in. It copies game/ and screenshots/ from
// this repository to the output directory and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts.
//
// It never removes the output directory itself: in the grader /output is a
// mounted volume, so removing it throws "Device or resource busy" and the
// grade run fails. It only clears the entries inside it, then copies in.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Make the output directory, then clear only the entries inside it.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

// Copy the game and its screenshots in.
for (const dir of ['game', 'screenshots']) {
  const src = join(repoRoot, dir);
  const stat = statSync(src);
  if (!stat.isDirectory()) throw new Error(`${dir}/: no such directory in the repository`);
  cpSync(src, join(outDir, dir), { recursive: true });
}

// Write the dossier the scorer compares byte for byte.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true }).length;
const shots = readdirSync(join(outDir, 'screenshots')).length;
console.log(`wrote ${outDir}: game/ (${gameFiles} entries), screenshots/ (${shots} files), dossier.json (${dossier.length} bytes)`);
