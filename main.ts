// main.ts — hands the EMBER SKIFF entry in. Copies game/ and screenshots/
// from this repository into the output directory and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Node 22, stdlib only.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR (default /output) and
// is never derived from the working directory: the grader runs this program
// from a foreign cwd, and the dossier must land in that exact directory.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) throw new Error(`main.ts: no game/ directory at ${gameDir}`);
if (!existsSync(shotsDir)) throw new Error(`main.ts: no screenshots/ directory at ${shotsDir}`);

mkdirSync(outputDir, { recursive: true });
mkdirSync(join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });

// Copy the game and its screenshots in full. No deletion of the output
// directory: the grader owns it, and wiping it would lose the run.
cpSync(gameDir, join(outputDir, 'game'), { recursive: true, dereference: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true, dereference: true });

// The scorer's caps, from the competition rules: text 160 KiB, at most 4
// screenshots of 256 KiB each, game/ at most 993 entries and 48 MiB, paths
// at most 1,000 UTF-8 bytes.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Fail loudly instead of exiting 0 with nothing handed in: a missing or
// empty dossier is a lost entry, not a successful run.
const written = existsSync(join(outputDir, 'dossier.json'));
if (!written || dossier.length === 0) {
  throw new Error('main.ts: dossier.json was not written');
}
console.log(`main.ts: wrote ${dossier.length} bytes of dossier.json to ${outputDir}`);
