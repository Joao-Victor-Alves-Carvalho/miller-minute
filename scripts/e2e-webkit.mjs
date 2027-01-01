/**
 * O essencial no motor WebKit (o do Safari), por WebDriver: atualização, links, guardados, offline e
 * IndexedDB. É o WebKitGTK do Linux: mesmo motor, mas não é o Safari do iPhone. Não roda no CI.
 *
 *   apt install webkit2gtk-driver xvfb
 *   xvfb-run -a node scripts/e2e-webkit.mjs <dist da versão publicada> <dist da versão nova> [pasta das capturas]
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { host, report } from './e2e-comum.mjs';

const [oldDir, newDir, shots] = process.argv.slice(2);
if (!oldDir || !newDir) throw new Error('Informe as duas pastas de build.');
const { check, finish } = report();
const PORT = 4450;
const driver = spawn('WebKitWebDriver', [`--port=${PORT}`], { stdio: 'ignore' });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function call(method, path, body) {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, ...(body && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) });
  const { value } = await res.json();
  if (value?.error) throw new Error(`${value.error}: ${value.message}`);
  return value;
}

const KEY = 'loop-english:v1';
const N1 = '00000000-0000-4000-8000-000000000001';
const at = Date.now() - 864e5;
const seed = {
  version: 1, totalAnswers: 9, totalCorrect: 5, cards: { 'core1:yes': { box: 2, due: at + 9e8, correct: 2, wrong: 0, lastSeen: at } },
  custom: [{ id: 'mine:lighthouse-keeper', en: 'lighthouse keeper', pt: 'faroleiro', pos: 'frase' }],
  notes: [{ id: N1, text: 'Farol fictício', at, status: 'nova' }], campoDoFuturo: { a: 1 },
};

async function run() {
  await wait(700);
  const binary = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser';
  const { sessionId, capabilities } = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary, args: ['--automation'] } } } });
  const s = `/session/${sessionId}`;
  const js = (script, ...args) => call('POST', `${s}/execute/sync`, { script, args });
  const jsAsync = (script, ...args) => call('POST', `${s}/execute/async`, { script: `const done = arguments[arguments.length - 1]; (async () => { ${script} })().then(done, (e) => done('ERRO ' + e));`, args });
  const go = async (url) => { await call('POST', `${s}/url`, { url }); await wait(700); };
  const until = async (script, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(150)) if (await js(script).catch(() => false)) return true; return false; };
  const click = async (label) => {
    const ok = await js('const b = [...document.querySelectorAll("button")].find((x) => (x.ariaLabel || x.getAttribute("aria-label") || x.innerText).trim().startsWith(arguments[0])); b?.click(); return !!b;', label);
    if (!ok) throw new Error(`sem o botão ${label}`);
    await wait(350);
  };
  const title = () => js('return document.querySelector("h1")?.innerText');
  const data = () => js('return JSON.parse(localStorage.getItem(arguments[0]))', KEY);
  const shot = async (name) => shots && writeFileSync(join(shots, `webkit-${name}.png`), Buffer.from(await call('GET', `${s}/screenshot`), 'base64'));
  const scene = 'WebKit';
  const site = await host(oldDir);
  await call('POST', `${s}/window/rect`, { width: 393, height: 852 }).catch(() => undefined);

  await go(site.url);
  await js('localStorage.setItem(arguments[0], arguments[1])', KEY, JSON.stringify(seed));
  const controlled = await until('return !!navigator.serviceWorker?.controller', 10000);
  await go(site.url);
  const before = await js('return localStorage.getItem("alexandria:version")');
  site.use(newDir);
  await jsAsync('const r = await navigator.serviceWorker.getRegistration(); await r?.update(); return 1;');
  let updated = await until('return document.querySelectorAll(".hub-actions").length === 1', 12000);
  if (!updated) { await go('about:blank'); await go(site.url); updated = await until('return document.querySelectorAll(".hub-actions").length === 1'); }
  const now = await js('return localStorage.getItem("alexandria:version")');
  const p = await data();
  check(scene, 'atualiza pelo service worker e mantém os dados', controlled && updated && now !== before && p.totalAnswers === 9 && p.notes[0].id === N1 && p.campoDoFuturo.a === 1, `${before} → ${now}, versão do motor ${capabilities.browserVersion}`);
  await shot('central');

  await js('location.hash = arguments[0]', `#nota=${N1}`);
  await wait(400);
  check(scene, 'link com o aplicativo aberto', (await title()) === 'Farol fictício' && !(await js('return location.hash')));
  await click('Guardar para rever');
  check(scene, 'guardar', Number.isFinite((await data()).saved?.[`nota:${N1}`]?.at));
  await shot('ficha');
  await click('Voltar');
  await js('const i = document.querySelector("input[type=search]"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "FAROLEIRO"); i.dispatchEvent(new Event("input", { bubbles: true }));');
  await wait(500);
  check(scene, 'busca', (await js('return document.querySelector(".library-row")?.innerText ?? ""')).includes('lighthouse keeper'));
  await shot('busca');
  await js('document.querySelector(".library-row").click()');
  await wait(300);
  await click('Abrir no módulo');
  check(scene, 'abre no módulo', (await js('return document.querySelector("input[type=search]")?.value')) === 'lighthouse keeper');
  await js('location.hash = arguments[0]', `#nota=${N1}`);
  await wait(400);
  check(scene, 'com módulo aberto, pergunta antes', await js('return !!document.querySelector(".link-banner")'));

  const layout = await js('return { wide: document.documentElement.scrollWidth <= innerWidth + 1, width: innerWidth, serif: [...document.fonts].some((f) => f.family.includes("Marcellus") && f.status === "loaded"), mask: getComputedStyle(document.documentElement).getPropertyValue("--ren-accent").trim() }');
  check(scene, 'fontes e cores oficiais, sem passar da largura', layout.wide && layout.serif && !!layout.mask, `${layout.width} px`);

  const idb = await jsAsync(`
    const db = await new Promise((ok, no) => { const r = indexedDB.open('teste-ficticio', 1); r.onupgradeneeded = () => r.result.createObjectStore('e', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const tx = db.transaction('e', 'readwrite', { durability: 'strict' }); tx.objectStore('e').add({ id: 'a' });
    await new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = no; });
    db.close(); indexedDB.deleteDatabase('teste-ficticio'); return 'ok';`);
  check(scene, 'transação do IndexedDB com gravação estrita', idb === 'ok', String(idb));

  // Sem servidor no ar, com o aplicativo fechado: só o que está no aparelho.
  await go('about:blank');
  site.close();
  await wait(200);
  await call('POST', `${s}/url`, { url: `${site.url}#nota=${N1}` }).catch(() => undefined);
  await wait(900);
  check(scene, 'sem rede e com o aplicativo fechado, o link abre', (await title().catch(() => '')) === 'Farol fictício');
  await call('DELETE', s).catch(() => undefined);
}
await finish([run()], async () => void driver.kill());
