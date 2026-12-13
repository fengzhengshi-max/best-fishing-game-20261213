// Emberlake hand-in program (Node 22+, standard library only).
//
// The game itself is plain static files under game/ — open game/index.html in a
// desktop browser and it plays offline, no build step and no network request.
// This program is only the courier: it copies game/ and screenshots/ from
// beside itself into the output directory (/output in the grader, or
// MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json there with the
// vendored make.fun library, so the dossier matches the files byte for byte.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty's gate applies: dossier text, screenshot count and
// size, and the game tree's file/byte/path limits. Passing them to
// buildDossier keeps the written dossier inside the same bounds the gate
// rebuilds it under.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(here, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(src, join(outDir, name), { recursive: true });
}

// Fail loudly before copying anything if the entry is incomplete: the gate
// wants game/index.html plus three or four screenshots, and a half-copied
// output directory would only hide which piece was missing.
if (!existsSync(join(here, 'game', 'index.html'))) throw new Error('game/index.html is missing');
const shots = readdirSync(join(here, 'screenshots')).filter((n) => /\.(png|jpe?g)$/i.test(n));
if (shots.length < 3 || shots.length > 4) throw new Error(`screenshots/ holds ${shots.length} images, want 3 or 4`);

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Emberlake handed in: game/ + screenshots/ copied, dossier.json ${dossier.length} bytes -> ${outDir}`);
