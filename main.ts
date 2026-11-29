// Gobble Dash — a turkey escape game for make.fun's turkey-run-game-01.
// The entrypoint (Node 22, standard library only): it copies this
// repository's game/ and screenshots/ to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. The game itself is plain static files under game/ that
// a desktop browser loads offline: game/index.html and its ES modules, no
// library and no network request.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Make a path — and, for a directory, everything under it — writable.
// Files copied out of the read-only repository keep their 0444/0555 modes,
// and only their owner can change that, which this process is in the
// grader, so a later run can remove them again. Symlinks are left alone:
// only the link itself is ever removed.
const makeWritable = (path: string): void => {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) return;
  chmodSync(path, stat.isDirectory() ? 0o755 : 0o644);
  if (stat.isDirectory()) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      makeWritable(join(path, entry.name));
    }
  }
};

// Start from a clean output directory so a stale file from an earlier run
// can never survive into this one: two runs must write identical bytes.
// The output directory itself is a writable mount point under a read-only
// root in the grader, so it cannot be removed — clear its contents instead
// of the directory.
if (existsSync(out)) {
  for (const entry of readdirSync(out, { withFileTypes: true })) {
    const p = join(out, entry.name);
    makeWritable(p);
    rmSync(p, { recursive: true, force: true });
  }
}
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
