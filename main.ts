// Moonreed Cove — entry program for the make.fun fishing game competition.
// Copies the static game and its screenshots into the output directory and
// writes dossier.json with the kit's buildDossier, byte for byte as the
// grader rebuilds it. Run locally with MAKEFUN_OUTPUT_DIR=out node main.ts.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = import.meta.dirname;
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_SHOT_BYTES = 256 * 1024;

function fail(message: string): never {
  console.error(`moonreed-cove preflight: ${message}`);
  process.exit(1);
}

function listFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) found.push(...listFiles(full, rel));
    else found.push(rel);
  }
  return found;
}

// --- preflight: the deliverables must be present and offline ---------------
const gameDir = join(ROOT, 'game');
const shotsDir = join(ROOT, 'screenshots');
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
if (!existsSync(shotsDir)) fail('screenshots/ is missing');

const shots = readdirSync(shotsDir).filter((n) => /\.(jpe?g|png)$/i.test(n)).sort();
if (shots.length < 3 || shots.length > 4) fail(`expected 3 or 4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  const size = statSync(join(shotsDir, shot)).size;
  if (size > MAX_SHOT_BYTES) fail(`screenshot ${shot} is ${size} bytes, over the 256 KiB cap`);
}

const gameFiles = listFiles(gameDir);
if (gameFiles.length === 0) fail('game/ is empty');
for (const rel of gameFiles) {
  if (!/\.(html|js|mjs|css|json)$/i.test(rel)) continue;
  const text = readFileSync(join(gameDir, rel), 'utf8');
  if (/https?:\/\//.test(text)) fail(`game/${rel} references the network`);
  if (/\bfetch\s*\(/.test(text)) fail(`game/${rel} calls fetch`);
}

// --- hand in: copy game/ and screenshots/, then write the dossier ---------
mkdirSync(OUT, { recursive: true });
cpSync(gameDir, join(OUT, 'game'), { recursive: true });
cpSync(shotsDir, join(OUT, 'screenshots'), { recursive: true });

const dossier = buildDossier(OUT, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(OUT, 'dossier.json'), dossier);
console.log(`moonreed-cove: handed in ${gameFiles.length} game files, ${shots.length} screenshots, dossier ${dossier.length} bytes`);
