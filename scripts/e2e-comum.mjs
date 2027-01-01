/** Peças comuns às conferências no navegador (scripts/e2e-*.mjs). */
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const load = createRequire(import.meta.url);
let playwright;
try {
  playwright = load('playwright');
} catch {
  playwright = load(join(execSync('npm root -g').toString().trim(), 'playwright'));
}
export const { chromium, devices } = playwright;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

/** O app fica numa subpasta, como no GitHub Pages: caminho absoluto esquecido no código aparece aqui como 404. */
const BASE = '/miller-minute/';

/** Servidor que pode trocar de versão no meio, como numa publicação. */
export async function host(dir) {
  const state = { dir };
  const server = createServer((req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (!path.startsWith(BASE)) return void res.writeHead(404).end();
    let file = join(state.dir, path.slice(BASE.length - 1));
    if (file.endsWith('/')) file += 'index.html';
    if (!existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}${BASE}`, use: (d) => (state.dir = d), close: () => server.close() };
}

export function report() {
  const log = [];
  let failures = 0;
  const check = (scene, what, ok, detail = '') => {
    if (!ok) failures++;
    log.push(`${ok ? '✓' : '✗'} [${scene}] ${what}${detail ? ` (${detail})` : ''}`);
  };
  /** Roda as cenas em paralelo, mostra o resultado e termina o processo. */
  const finish = async (scenes, close) => {
    for (const r of await Promise.allSettled(scenes)) if (r.status === 'rejected') check('roteiro', String(r.reason?.message ?? r.reason).split('\n').slice(0, 3).join(' '), false);
    await close();
    console.log(log.sort().join('\n'));
    console.log(failures ? `\n${failures} problema(s).` : '\nTudo certo.');
    process.exit(failures ? 1 : 0);
  };
  return { log, check, finish };
}
