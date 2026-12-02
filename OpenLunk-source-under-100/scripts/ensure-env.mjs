import { existsSync, copyFileSync } from 'node:fs';
const target = new URL('../openlunk/.env', import.meta.url);
if (!existsSync(target)) {
  copyFileSync(new URL('../openlunk/.env.example', import.meta.url), target);
  console.log('Created openlunk/.env from .env.example');
}
