// Meridian Rush GP — hand-in program (Node 22, standard library only).
//
// The playable game is the static site under game/ (open game/index.html in a
// desktop browser; it needs no network). This program hands the entry in: it
// copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, $MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json there with the vendored make.fun library, which is the
// summary the judge reads. Run it locally with:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game for play-testing with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses exactly what the gate
// would refuse: game/ within 993 entries and 48 MiB, paths within 1000
// bytes, at most 4 screenshots of at most 256 KiB, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('Meridian Rush GP: dossier.json written to ' + outputDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('Meridian Rush GP: buildDossier refused this entry: ' + err.message);
  for (const line of explainRefusal(outputDir)) console.error('  ' + line);
  process.exitCode = 1;
}

// Lists the concrete cap violations buildDossier stops at the first of, so a
// local run shows every fix at once instead of one per attempt.
function explainRefusal(out: string): string[] {
  const problems: string[] = [];
  const gameDir = join(out, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string): void => {
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      problems.push('game/' + rel + ' cannot be read');
      return;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : rel + '/' + entry.name;
      entries++;
      if (Buffer.byteLength(path) > 1000) problems.push('game/' + path + ' has a path over 1000 bytes');
      const st = lstatSync(join(dir, entry.name));
      if (st.isDirectory()) walk(join(dir, entry.name), path);
      else if (st.isFile()) bytes += st.size;
      else problems.push('game/' + path + ' is a link or special file; game/ holds plain files only');
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  else problems.push('game/ is missing');
  if (entries > 993) problems.push('game/ has ' + entries + ' entries (max 993)');
  if (bytes > 50331648) problems.push('game/ files total ' + bytes + ' bytes (max 50331648)');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');

  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > 4) problems.push('screenshots/ has ' + shots.length + ' files (max 4): ' + shots.join(', '));
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push('screenshots/' + name + ': names are letters, digits and . _ -, 1-128 characters');
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push('screenshots/' + name + ' is ' + size + ' bytes (max 262144)');
    }
  }
  return problems;
}
