import { spawnSync } from 'node:child_process';
import { existsSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';

const root = process.cwd();
const engine = join(root, 'node_modules', '.prisma', 'client', 'query_engine-windows.dll.node');
const backup = `${engine}.${randomUUID()}.backup`;
let moved = false;
if (process.platform === 'win32' && existsSync(engine)) {
  try { renameSync(engine, backup); moved = true; }
  catch (error) {
    console.error('Stop the OpenLunk dev server before generating the Prisma client.');
    throw error;
  }
}
const cli = join(root, 'node_modules', 'prisma', 'build', 'index.js');
const result = spawnSync(process.execPath, [cli, 'generate', '--schema', 'apps/api/prisma/schema.prisma'], { stdio: 'inherit', cwd: root });
if (result.status === 0) {
  if (moved) {
    let removed = false;
    for (let attempt = 0; attempt < 12 && !removed; attempt++) {
      try { rmSync(backup, { force: true }); removed = true; }
      catch (error) {
        if (attempt === 11) console.warn(`Prisma client generated; Windows deferred cleanup of ${backup}: ${String(error)}`);
        else await setTimeout(250);
      }
    }
  }
} else if (moved && !existsSync(engine)) {
  renameSync(backup, engine);
}
process.exit(result.status ?? 1);
