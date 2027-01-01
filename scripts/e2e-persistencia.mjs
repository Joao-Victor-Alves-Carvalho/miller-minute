/**
 * Conferência da persistência no navegador de verdade, com duas versões do app no MESMO endereço.
 * Não roda no CI (precisa do Playwright e de duas pastas de build). Não usa dados reais.
 *
 *   node scripts/e2e-persistencia.mjs <dist da versão publicada> <dist da versão nova>
 */
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const load = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = load('playwright'));
} catch {
  ({ chromium } = load(join(execSync('npm root -g').toString().trim(), 'playwright')));
}
const [oldDir, newDir] = process.argv.slice(2);
if (!oldDir || !newDir) throw new Error('Informe as duas pastas de build.');

const KEY = 'loop-english:v1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
let failures = 0;
const log = [];
const check = (scene, what, ok, detail = '') => {
  if (!ok) failures++;
  log.push(`${ok ? '✓' : '✗'} [${scene}] ${what}${detail ? ` (${detail})` : ''}`);
};

/** Servidor que pode trocar de versão no meio, como numa publicação. */
async function host(dir) {
  const state = { dir };
  const server = createServer((req, res) => {
    let file = join(state.dir, decodeURIComponent(req.url.split('?')[0]));
    if (file.endsWith('/')) file += 'index.html';
    if (!existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, use: (d) => (state.dir = d), close: () => server.close() };
}

const card = (at) => ({ box: 2, due: at + 9e8, correct: 2, wrong: 0, lastSeen: at, stability: 5, difficulty: 5, reps: 2, lapses: 0, state: 2 });
const seed = () => {
  const at = Date.now() - 864e5;
  return {
    version: 1, totalAnswers: 2, totalCorrect: 2, totalMs: 60000, cards: { 'core1:hello': card(at), 'core1:yes': card(at) },
    custom: [{ id: 'mine:my-bad', en: 'my bad', pt: 'foi mal', pos: 'frase' }],
    notes: [{ id: 'antiga', text: 'nota antiga', at, status: 'arquivada' }],
    lyrics: [{ id: 'm1', title: 'Minha música', createdAt: at, lines: [{ text: 'my own line', translation: 'meu verso', marked: true }] }],
  };
};
const data = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const texts = (p) => (p.notes ?? []).map((n) => n.text);
const openPage = async (context) => {
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => check('erros', e.message, false));
  return page;
};
const fill = async (page, url, value) => {
  await page.goto(url);
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, value]);
  await page.reload();
};
const openEnglish = async (page) => {
  await page.locator('button:has(.hub-area)').first().click();
  await page.getByRole('button', { name: /Ajustes/ }).first().waitFor();
};
const note = async (page, url, text) => {
  await page.goto('about:blank');
  await page.goto(`${url}#${new URLSearchParams({ anotar: text })}`);
  await page.locator('#capture-module').selectOption('ingles');
  await page.getByRole('button', { name: 'Salvar anotação' }).click();
  await page.getByText('Anotação salva.').waitFor();
};
const toggle = async (page) => {
  if ((await page.locator('[role=switch]').count()) === 0) await page.getByRole('button', { name: /Ajustes/ }).first().click();
  await page.locator('[role=switch]').first().click();
  await page.waitForTimeout(300);
};
const kept = (p) => !!p.cards?.['core1:hello'] && p.custom?.[0]?.en === 'my bad' && texts(p).includes('nota antiga') && p.lyrics?.[0]?.lines[0]?.marked === true && p.totalAnswers >= 2;

async function twoTabs(browser, name, dir) {
  const site = await host(dir);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const [a, b] = [await openPage(context), await openPage(context)];
  await fill(a, site.url, seed());
  await openEnglish(a);
  await note(b, site.url, 'escrita na outra aba');
  await toggle(a);
  const p = await data(b);
  const ok = texts(p).includes('escrita na outra aba') && kept(p);
  if (dir === oldDir) log.push(`• [${name}] a anotação da outra aba ${ok ? 'sobreviveu' : 'SUMIU (defeito reproduzido)'}`);
  else {
    check(name, 'anotação da outra aba preservada', ok);
    await openEnglish(b);
    await toggle(a);
    await b.waitForTimeout(300);
    const before = await data(b);
    await b.waitForTimeout(1000);
    check(name, 'as duas abas param de gravar quando estão iguais', JSON.stringify(before) === JSON.stringify(await data(b)));
    check(name, 'nada mudou no resto do progresso', kept(before) && texts(before).length === 2);
  }
  await context.close();
  site.close();
}

async function updateAndOffline(browser) {
  const name = 'atualização e offline';
  const site = await host(oldDir);
  const context = await browser.newContext();
  const a = await openPage(context);
  await fill(a, site.url, seed());
  await a.evaluate(() => navigator.serviceWorker.ready);
  // Segunda visita: a página já é controlada pelo service worker, como no uso diário.
  await a.waitForFunction(() => navigator.serviceWorker.controller);
  await a.reload();
  await openEnglish(a);
  await toggle(a);
  const before = await data(a);
  site.use(newDir);
  const reloaded = a.waitForEvent('load', { timeout: 12000 });
  await a.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())?.update()));
  await reloaded.then(() => true, () => false);
  await a.waitForTimeout(1000);
  const version = await a.evaluate(() => localStorage.getItem('alexandria:version'));
  const expected = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  check(name, 'a aba aberta passou para a versão nova', version === expected, `versão ${version}`);
  check(name, 'progresso preservado na atualização', kept(await data(a)) && (await data(a)).totalAnswers === before.totalAnswers);

  await context.setOffline(true);
  await a.reload();
  check(name, 'abre sem internet', (await a.locator('button:has(.hub-area)').count()) === 5);
  await note(a, site.url, 'sem internet');
  await openEnglish(a);
  await toggle(a);
  await a.reload();
  check(name, 'anotação e ajuste feitos offline ficam', texts(await data(a)).includes('sem internet') && kept(await data(a)));

  // Rollback: a versão antiga volta ao ar com os dados já gravados pela nova.
  await context.setOffline(false);
  site.use(oldDir);
  const back = a.waitForEvent('load', { timeout: 12000 });
  await a.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())?.update()));
  await back.then(() => true, () => false);
  await a.waitForTimeout(1000);
  await openEnglish(a);
  await toggle(a);
  const after = await data(a);
  check('rollback', 'a aba voltou para a versão anterior', (await a.evaluate(() => localStorage.getItem('alexandria:version'))) !== expected);
  check('rollback', 'a versão anterior abre, grava e mantém tudo', kept(after) && texts(after).includes('sem internet'));
  await context.close();
  site.close();
}

async function crash() {
  const name = 'fechamento inesperado';
  const site = await host(newDir);
  const profile = mkdtempSync(join(tmpdir(), 'alexandria-e2e-'));
  const start = () => chromium.launchPersistentContext(profile, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  let context = await start();
  let page = await openPage(context);
  await fill(page, site.url, seed());
  await openEnglish(page);
  const before = (await data(page)).totalAnswers;
  await page.locator('main .btn-primary').first().click();
  const next = page.getByRole('button', { name: /^(Decolar|Entendi|Continuar)$/ }).or(page.getByRole('button', { name: /^1 / })).first();
  for (let i = 0; i < 12 && (await data(page)).totalAnswers === before; i++) {
    await next.click({ timeout: 1500 }).catch(() => undefined);
    await page.waitForTimeout(300);
  }
  const saved = await data(page);
  // O Chromium leva alguns segundos para passar o localStorage ao disco (limite do navegador, não do app).
  await page.waitForTimeout(6000);
  // Mata o navegador inteiro, no meio da sessão, sem nenhum evento de saída.
  const closed = context.waitForEvent('close');
  const pids = execSync(`pgrep -f -- "--user-data-dir=${profile}"`).toString().trim().split('\n').map(Number).filter((pid) => pid !== process.pid);
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // já saiu
    }
  }
  await closed;
  context = await start();
  page = await openPage(context);
  await page.goto(site.url);
  await openEnglish(page);
  const after = await data(page);
  check(name, 'respostas dadas antes da queda continuam', saved.totalAnswers > before && after.totalAnswers === saved.totalAnswers && kept(after), `${before} → ${saved.totalAnswers} → ${after.totalAnswers}`);
  await context.close();
  site.close();
}

async function files(browser) {
  const name = 'importar e exportar';
  const exportFrom = async (page) => {
    await page.getByRole('button', { name: 'Salvamentos' }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /Salvar cópia agora/ }).click();
    return readFileSync(await (await download).path(), 'utf8');
  };
  const importInto = async (page, text, button) => {
    const path = join(mkdtempSync(join(tmpdir(), 'alexandria-e2e-')), 'copia.json');
    writeFileSync(path, text);
    await page.locator('input[type=file]').setInputFiles(path);
    const choice = page.getByRole('button', { name: button });
    await choice.or(page.getByText(/versão mais nova/)).first().waitFor();
    if ((await choice.count()) === 0) return false;
    const done = page.waitForEvent('load');
    await choice.click();
    await done;
    await page.waitForTimeout(400);
    return true;
  };
  const sites = { old: await host(oldDir), new: await host(newDir) };
  const pageOn = async (site, value) => {
    const context = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true });
    const page = await openPage(context);
    if (value) await fill(page, site.url, value);
    else await page.goto(site.url);
    return page;
  };
  const oldFile = await exportFrom(await pageOn(sites.old, seed()));
  const p = await pageOn(sites.new, { ...seed(), notes: [{ id: 'daqui', text: 'só daqui', at: 5, status: 'nova' }] });
  await p.getByRole('button', { name: 'Salvamentos' }).click();
  await importInto(p, oldFile, /Juntar/);
  check(name, 'cópia da versão publicada: Juntar mantém os dois lados', kept(await data(p)) && texts(await data(p)).includes('só daqui'));

  const future = JSON.parse(oldFile);
  future.modules['miller-hub:novo:v1'] = { cards: {}, so: 1 };
  future.campoNovo = { a: 1 };
  await p.getByRole('button', { name: 'Salvamentos' }).click();
  await importInto(p, JSON.stringify(future), 'Substituir');
  check(name, 'Substituir troca o progresso', !texts(await data(p)).includes('só daqui') && kept(await data(p)));
  const out = await exportFrom(p);
  const again = JSON.parse(out);
  check(name, 'módulo e campo desconhecidos saem na nova cópia', again.modules['miller-hub:novo:v1']?.so === 1 && again.campoNovo?.a === 1);
  check(name, 'dados internos ficam fora da cópia', !/linhagem|ilegivel/.test(out));
  const before = JSON.stringify(await data(p));
  const refused = !(await importInto(p, JSON.stringify({ ...future, v: 2 }), /Juntar/));
  check(name, 'formato futuro é recusado sem mudar nada', refused && before === JSON.stringify(await data(p)));

  const q = await pageOn(sites.old);
  await q.getByRole('button', { name: 'Salvamentos' }).click();
  await importInto(q, out, 'Substituir');
  check('rollback', 'a versão anterior lê a cópia feita pela nova', kept(await data(q)));
  for (const s of Object.values(sites)) s.close();
}

async function damaged(browser) {
  const site = await host(newDir);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await openPage(context);
  await page.goto(site.url);
  await page.evaluate((k) => localStorage.setItem(k, '{"cards":{"core1:hello"'), KEY);
  await page.reload();
  await openEnglish(page);
  const original = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('alexandria:ilegivel:')).map((k) => localStorage.getItem(k)));
  check('dado ilegível', 'avisa e guarda o original', (await page.getByRole('alert').count()) === 1 && original[0] === '{"cards":{"core1:hello"');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await context.close();
  site.close();
}

const browser = await chromium.launch();
const timed = (name, run) => {
  const start = Date.now();
  return run.finally(() => process.env.TEMPO && console.error(name, Date.now() - start, 'ms'));
};
const scenes = [
  timed('abas antiga', twoTabs(browser, 'duas abas, versão publicada', oldDir)), timed('abas nova', twoTabs(browser, 'duas abas, versão nova', newDir)),
  timed('atualização', updateAndOffline(browser)), timed('queda', crash()), timed('arquivos', files(browser)), timed('ilegível', damaged(browser)),
];
for (const r of await Promise.allSettled(scenes)) if (r.status === 'rejected') check('roteiro', String(r.reason?.message ?? r.reason).split('\n').slice(0, 3).join(' '), false);
await browser.close();
console.log(log.sort().join('\n'));
console.log(failures ? `\n${failures} problema(s).` : '\nTudo certo.');
process.exit(failures ? 1 : 0);
