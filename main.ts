// LUMEN DRIFT hand-in: copies game/ and screenshots/ beside this file into
// the output directory and writes dossier.json with the kit's vendored
// buildDossier. Node 22, standard library only. The dossier the scorer
// rebuilds from the same library must match this file byte for byte.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The scorer's caps for this competition: the text cap shapes the dossier's
// bytes; the rest refuse an entry the scorer would refuse.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const SHOT_LIMIT = 262144;
const INDEX_LIMIT = 1048576;

class Packager {
  private readonly root: string;
  private readonly out: string;

  constructor() {
    this.root = fileURLToPath(new URL('.', import.meta.url));
    this.out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  }

  run(): void {
    this.prepareDirs();
    this.copyTree('game');
    this.copyTree('screenshots');
    const bytes = this.emitDossier();
    console.log(`main.ts: wrote ${join(this.out, 'dossier.json')} (${bytes.toLocaleString('en-US')} bytes)`);
    console.log(`main.ts: game/ holds ${this.countGameFiles()} files, screenshots/ holds ${this.countShots()} images`);
  }

  private countGameFiles(): number {
    let n = 0;
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        n += 1;
        if (entry.isDirectory()) walk(join(dir, entry.name));
      }
    };
    walk(join(this.out, 'game'));
    return n;
  }

  private countShots(): number {
    try {
      return readdirSync(join(this.out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
    } catch {
      return 0;
    }
  }

  private prepareDirs(): void {
    mkdirSync(this.out, { recursive: true });
    mkdirSync(join(this.out, 'game'), { recursive: true });
    mkdirSync(join(this.out, 'screenshots'), { recursive: true });
  }

  private copyTree(name: string): void {
    const src = join(this.root, name);
    if (!existsSync(src)) {
      throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
    }
    cpSync(src, join(this.out, name), { recursive: true });
  }

  private emitDossier(): number {
    let dossier: Uint8Array;
    try {
      dossier = buildDossier(this.out, CAPS);
    } catch (err) {
      if (!(err instanceof DossierError)) throw err;
      console.error('main.ts: no dossier.json written — buildDossier refused this entry:');
      for (const problem of this.auditOutput()) console.error(`  ${problem}`);
      console.error(`(buildDossier stopped at the first it met: ${err.message})`);
      process.exitCode = 1;
      return 0;
    }
    writeFileSync(join(this.out, 'dossier.json'), dossier);
    return dossier.length;
  }

  // My own walk of the output tree, listing every cap the entry breaks, so
  // a local run names all of them at once instead of one at a time.
  private auditOutput(): string[] {
    const problems: string[] = [];
    const fmt = (v: number) => v.toLocaleString('en-US');
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const walk = (dir: string, rel: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        entries += 1;
        if (Buffer.byteLength(childRel) > CAPS.game_path_max_bytes!) {
          problems.push(`dossier cap: game/${childRel} is a path of ${fmt(Buffer.byteLength(childRel))} bytes (max ${fmt(CAPS.game_path_max_bytes!)})`);
        }
        const stat = lstatSync(join(dir, entry.name));
        if (entry.isDirectory()) walk(join(dir, entry.name), childRel);
        else if (entry.isFile()) {
          bytes += stat.size;
          if (childRel === 'index.html') indexBytes = stat.size;
        } else {
          problems.push(`dossier: game/${childRel} is not a plain file`);
        }
      }
    };
    try {
      walk(join(this.out, 'game'), '');
    } catch {
      problems.push('dossier: game/ is missing or not a directory');
    }
    if (entries > CAPS.game_max_files!) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(CAPS.game_max_files!)})`);
    if (bytes > CAPS.game_max_bytes!) problems.push(`dossier cap: game/ files come to ${fmt(bytes)} bytes (max ${fmt(CAPS.game_max_bytes!)})`);
    if (indexBytes === -1) problems.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_LIMIT) problems.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_LIMIT)})`);

    let shots: string[] = [];
    try {
      shots = readdirSync(join(this.out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
    } catch {
      problems.push('dossier: screenshots/ is missing or not a directory');
    }
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(this.out, 'screenshots', name)).size;
      if (size > SHOT_LIMIT) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(SHOT_LIMIT)})`);
    }
    if (problems.length === 0) problems.push('dossier: buildDossier refused, but this audit found nothing over a cap');
    return problems;
  }
}

new Packager().run();
