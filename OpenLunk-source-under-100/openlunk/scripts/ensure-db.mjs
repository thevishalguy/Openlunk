import { existsSync, mkdirSync, closeSync, openSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { readFileSync } from 'node:fs';
const env = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
const match = env.match(/^DATABASE_URL\s*=\s*["']?(file:[^"'\r\n]+)/m);
const source = match?.[1] ?? 'file:./dev.db';
if (source.startsWith('file:')) {
  const target = source.slice(5);
  const path = isAbsolute(target) ? target : join(process.cwd(), 'apps', 'api', 'prisma', target);
  mkdirSync(dirname(path), { recursive: true });
  if (!existsSync(path)) closeSync(openSync(path, 'w'));
}
