// Gobble Break: The Great Thanksgiving Escape — Competition Entrypoint (Node 22, stdlib only)
// Stages static 100% offline game/ modules and 4 live-engine screenshots/ into /output
// (or MAKEFUN_OUTPUT_DIR) and writes canonical /output/dossier.json via vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GOBBLE_BREAK_DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function stageGobbleBreakArtifact(sourceRoot: string, destinationRoot: string): void {
  const gameTarget = join(destinationRoot, 'game');
  const screenshotsTarget = join(destinationRoot, 'screenshots');
  const screenshotsSource = join(sourceRoot, 'screenshots');

  mkdirSync(destinationRoot, { recursive: true });
  cpSync(join(sourceRoot, 'game'), gameTarget, { recursive: true });

  mkdirSync(screenshotsTarget, { recursive: true });
  if (existsSync(screenshotsSource)) {
    cpSync(screenshotsSource, screenshotsTarget, { recursive: true });
  }

  const dossierPayload = buildDossier(destinationRoot, GOBBLE_BREAK_DOSSIER_CAPS);
  writeFileSync(join(destinationRoot, 'dossier.json'), dossierPayload);
}

stageGobbleBreakArtifact(REPO_ROOT, OUTPUT_ROOT);
