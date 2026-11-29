// main.ts — entrypoint Ember Clash untuk make.fun (Node 22, standard library only).
// Menyalin game/ dan screenshots/ dari repo ini ke direktori output
// (/output di grader, atau MAKEFUN_OUTPUT_DIR di luar grader) lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const src = join(REPO_ROOT, name);
  const dest = join(OUTPUT_DIR, name);
  if (!existsSync(src)) {
    throw new Error(`missing required directory in repo: ${name}`);
  }
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  // buildDossier membaca game/ dan screenshots/ dari OUTPUT_DIR dan menulis
  // dossier yang byte-identical dengan yang ditulis ulang oleh scorer.
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${OUTPUT_DIR}/dossier.json (${dossier.length} bytes)`);
}

main();
