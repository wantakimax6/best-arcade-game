// LANTERNFALL — main.ts
// The entry program (Node 22, standard library only). It hands the game
// in: it copies this repository's game/ and screenshots/ beside it to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: the dossier text is capped at
// 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993
// files and directories and 48 MiB in all.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error(checkEntry(out));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// A plain-English pre-flight report, so a local run names what is wrong
// instead of only the first refusal buildDossier stopped at.
function checkEntry(dir: string): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) return 'game/ is missing';
  let files = 0;
  let bytes = 0;
  const walk = (path: string): void => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        files++;
        bytes += statSync(full).size;
      } else {
        lines.push(`game/${full.slice(gameDir.length + 1)} is not a plain file`);
      }
    }
  };
  walk(gameDir);
  lines.push(`game/: ${files} files, ${bytes} bytes`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) lines.push('game/index.html is missing');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    lines.push(`screenshots/: ${shots.length} files (${shots.join(', ') || 'none'})`);
    if (shots.length > DOSSIER_MAX_IMAGES) lines.push(`too many screenshots (max ${DOSSIER_MAX_IMAGES})`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > DOSSIER_MAX_BYTES) lines.push(`screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
    }
  }
  return lines.join('\n');
}
