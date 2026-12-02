import 'dotenv/config';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

function portAvailable(port) {
  return new Promise(resolve => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '0.0.0.0', () => server.close(() => resolve(true)));
  });
}
async function choosePort(preferred) {
  for (let port = preferred; port < preferred + 20; port++) {
    if (await portAvailable(port)) return port;
  }
  throw new Error(`No available port near ${preferred}`);
}

const root = process.cwd();
const apiPort = await choosePort(Number(process.env.API_PORT || 3001));
const webPort = await choosePort(Number(process.env.WEB_PORT || 5173));
writeFileSync(join(root, '.dev-ports.json'), JSON.stringify({ apiPort, webPort }));
const env = {
  ...process.env,
  API_PORT: String(apiPort),
  WEB_PORT: String(webPort),
  WEB_ORIGIN: `http://localhost:${webPort}`,
  VITE_API_URL: `http://localhost:${apiPort}`,
};
console.log(`OpenLunk: web http://localhost:${webPort} · API http://localhost:${apiPort}`);
const cli = join(root, 'node_modules', 'concurrently', 'dist', 'bin', 'concurrently.js');
const child = spawn(process.execPath, [cli, '-k', '-n', 'api,web', 'npm run dev -w @openlunk/api', 'npm run dev -w @openlunk/web'], {
  cwd: root, env, stdio: 'inherit',
});
child.on('error', error => { console.error(error); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
