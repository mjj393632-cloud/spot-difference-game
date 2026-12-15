// Twin Lanterns — the hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/: plain HTML, CSS and ES
// modules that a browser loads offline, with every picture painted
// procedurally on canvas. This program copies game/ and the screenshots
// into the output directory and writes dossier.json, the summary the
// judge reads, using the vendored make.fun library.
//
// Screenshots are stored in the repository as single-line base64
// (*.jpg.b64) so the tree stays plain text; they are decoded back to
// JPEGs here. The first screenshot by name is the cover.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open the printed URL.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: dossier text budget, screenshot count
// and per-image size, and the game tree's entry count, total bytes and
// longest path. Mirroring them here means a local run refuses exactly
// what the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });

const shotsDir = join(here, 'screenshots');
if (existsSync(shotsDir)) {
  for (const name of readdirSync(shotsDir).sort()) {
    if (name.endsWith('.jpg.b64')) {
      const encoded = readFileSync(join(shotsDir, name), 'utf8').trim();
      writeFileSync(join(out, 'screenshots', name.slice(0, -'.b64'.length)), Buffer.from(encoded, 'base64'));
    } else if (!name.startsWith('.')) {
      cpSync(join(shotsDir, name), join(out, 'screenshots', name));
    }
  }
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('Run locally and fix the file named above, then submit again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
