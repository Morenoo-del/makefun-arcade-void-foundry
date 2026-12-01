// VOID FOUNDRY — the entry program (Node 22, standard library only).
// It hands the game in: copies this repository's game/ and screenshots/
// to /output and writes /output/dossier.json with the vendored make.fun
// library, exactly as the kit's starter does. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, as the kit's gate states them: the dossier text
// is capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at
// most 993 entries and 48 MiB, and no path under game/ over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('main.ts: wrote dossier.json');
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; its message names the file
    // and the cap it broke, which is what a local run is for — the grader
    // keeps a run's output from the entrant, so read it here first.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(
      `caps: text ${caps.text_max_bytes} bytes, screenshots max ${DOSSIER_MAX_IMAGES} x ${DOSSIER_MAX_BYTES} bytes`,
    );
    process.exitCode = 1;
  } else {
    throw err;
  }
}
