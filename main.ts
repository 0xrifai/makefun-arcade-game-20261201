// Lumen Drift — the hand-in program.
//
// Copies the game and its screenshots next to this file into the output
// directory and writes the dossier the scorer rebuilds: dossier.json from
// the kit's buildDossier, over the same caps the gate uses.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output; on the
// grader the variable is unset and /output is used. Standard library only,
// no network, no build step.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));

// The absolute output directory: the grader's /output, or the caller's
// stand-in. Never a relative path, and never delete anything inside it.
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// A dossier refusal names the cap or the file at fault; print every one
// the library reports, then stop with a failing exit code.
function reportRefusals(error: unknown): never {
  const refusals = error instanceof DossierError ? [error] : [error];
  for (const refusal of refusals) {
    const limit = refusal instanceof DossierError && refusal.limit
      ? ` [${refusal.limit}]`
      : '';
    console.error(`dossier refused${limit}: ${refusal instanceof Error ? refusal.message : String(refusal)}`);
  }
  process.exit(1);
}

function handIn() {
  mkdirSync(out, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    const source = join(repoRoot, folder);
    if (!existsSync(source)) {
      throw new Error(`hand-in: ${folder}/ is missing beside main.ts`);
    }
    cpSync(source, join(out, folder), { recursive: true });
  }
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, caps);
  } catch (error) {
    reportRefusals(error);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`hand-in wrote ${out}/dossier.json (${dossier.byteLength} bytes)`);
}

try {
  handIn();
} catch (error) {
  reportRefusals(error);
}
