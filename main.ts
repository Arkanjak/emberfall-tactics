// Emberfall Tactics — make.fun entry point (Node 22, standard library only).
// The playable game lives in game/ beside this file as plain static files a
// browser loads fully offline (game/index.html plus its local scripts and
// stylesheet, no library, no network request). This program hands the entry
// in: it copies game/ and screenshots/ next to itself into the output
// directory and writes dossier.json there with the vendored make.fun library.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play:       open game/index.html in a browser, or serve the folder statically.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY_TITLE = 'Emberfall Tactics';
const ENTRY_TAGLINE = 'turn-based grid tactics: five heroes, one burning ford';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's limits: dossier text budget, at most four
// screenshots of 256 KiB each, and the game tree's file/byte/path ceilings.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  const shots = join(here, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(out, 'screenshots'), { recursive: true });
  }
}

function main(): void {
  copyEntry();
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`${ENTRY_TITLE} (${ENTRY_TAGLINE}): dossier.json written to ${out}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`${ENTRY_TITLE}: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
