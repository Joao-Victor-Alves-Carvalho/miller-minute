/**
 * Conferência da identidade, da biblioteca (busca, links, guardados) e da caixa de recebidos isolada.
 * Não roda no CI (precisa do Playwright e de duas pastas de build). Só dados fictícios.
 *
 *   node scripts/e2e-identidade.mjs <dist da versão publicada> <dist da versão nova> [pasta das capturas]
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as createVite } from 'vite';
import { chromium, devices, host, report } from './e2e-comum.mjs';

const [oldDir, newDir, shots] = process.argv.slice(2);
if (!oldDir || !newDir) throw new Error('Informe as duas pastas de build.');
const { check, finish } = report();

const EN = 'loop-english:v1';
const IDS = ['frances', 'italiano', 'musica', 'livros', 'trabalho', 'estrategia', 'comunicacao', 'psicologia'];
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const at = Date.now() - 864e5;
const card = { box: 2, due: at + 9e8, correct: 2, wrong: 0, lastSeen: at, stability: 5, difficulty: 5, reps: 2, lapses: 0, state: 2 };

/** Um pouco de cada coisa, em todos os módulos, com campos que nenhuma versão conhece. */
const store = () => {
  const english = {
    version: 1, totalAnswers: 40, totalCorrect: 30, totalMs: 9e5, cards: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`core1:ficticio-${i}`, card])),
    custom: [{ id: 'mine:lighthouse-keeper', en: 'lighthouse keeper', pt: 'faroleiro', pos: 'frase' }],
    notes: [
      { id: uuid(1), text: 'Farol fictício\nA maré acende a lâmpada.', at, status: 'nova' },
      { id: uuid(2), text: `Arquivada que cita https://x.test/#nota=${uuid(1)}`, at, status: 'arquivada' },
      { id: uuid(3), text: 'Como se diz lâmpada fraca?', at, status: 'nova', kind: 'phrase' },
    ],
    lyrics: [{ id: 'musica-1', title: 'Canção inventada', createdAt: at, lines: [{ text: 'The lighthouse keeper sleeps', translation: 'O faroleiro dorme', marked: true }] }],
    writing: { '2026-12-30': { topic: 'Um dia no cais', words: [], text: 'O cais estava vazio.' } },
    aiQueue: [{ id: 'diario-1', kind: 'diary', text: 'Today I saw a boat.', at, status: 'pending' }],
    campoDoFuturo: { a: 1 },
  };
  const out = { [EN]: english };
  for (const [i, id] of IDS.entries()) out[`miller-hub:${id}:v1`] = { version: 1, cards: {}, custom: [{ id: `mine:proprio-${i}`, en: `cartão próprio ${i}`, pt: `resposta ${i}`, pos: 'frase' }], notes: [{ id: uuid(100 + i), text: `nota do módulo ${id}`, at, status: 'nova' }] };
  return out;
};
const read = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^(loop-english|miller-hub:\w+):v1$/.test(k)).map(([k, v]) => [k, JSON.parse(v)])));
/** Tudo o que existia antes continua igual (campos novos podem aparecer). */
const contains = (now, before) => {
  if (typeof before !== 'object' || before === null) return now === before;
  return typeof now === 'object' && now !== null && Object.entries(before).every(([k, v]) => contains(now[k], v));
};
const page = async (context, url, seeded = true) => {
  const p = await context.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => check('erros', e.message, false));
  // Sem servidor configurado, o app não fala com ninguém de fora; e nada próprio pode faltar na subpasta.
  p.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(url).origin)) check('rede', `pedido para fora: ${r.url()}`, false); });
  p.on('response', (r) => { if (r.status() >= 400 && !/\/(voices|dict)\//.test(r.url())) check('rede', `faltou ${r.url()}`, false); });
  if (seeded) {
    await p.goto(url);
    await p.evaluate((all) => Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), store());
    await p.reload();
  }
  return p;
};
const title = (p) => p.locator('h1').first().innerText();
const swap = async (p, site, dir) => {
  site.use(dir);
  const loaded = p.waitForEvent('load', { timeout: 15000 }).then(() => true, () => false);
  await p.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())?.update()));
  await loaded;
  await p.waitForTimeout(800);
};

async function update(browser) {
  const scene = 'atualização';
  const site = await host(oldDir);
  const context = await browser.newContext();
  const p = await page(context, site.url);
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.reload();
  const before = await read(p);
  await swap(p, site, newDir);
  check(scene, 'a versão nova assumiu', (await p.locator('.hub-actions').count()) === 1);
  check(scene, 'os 9 módulos continuam iguais, campo a campo', contains(await read(p), before) && Object.keys(before).length === 9);

  await context.setOffline(true);
  await p.goto('about:blank');
  await p.goto(`${site.url}#nota=${uuid(1)}`);
  check('offline', 'link com o aplicativo fechado abre a anotação', (await title(p)) === 'Farol fictício');
  await p.getByRole('button', { name: 'Guardar para rever' }).click();
  await p.getByText('Guardado para rever.').waitFor();
  const look = await p.evaluate(async () => {
    await document.fonts.ready;
    return { loaded: [...document.fonts].some((f) => f.family.includes('Marcellus') && f.status === 'loaded'), ink: getComputedStyle(document.documentElement).getPropertyValue('--ren-accent').trim() };
  });
  check('offline', 'fontes e cores oficiais vêm do aparelho', look.loaded && look.ink !== '', look.ink);
  await context.setOffline(false);

  await swap(p, site, oldDir);
  check('rollback', 'a versão anterior abre', (await p.locator('.hub-actions').count()) === 0 && (await p.locator('.hub-card').count()) === 5);
  await p.locator('.hub-card').first().click();
  await p.getByRole('button', { name: /Ajustes/ }).first().click();
  await p.locator('[role=switch]').first().click();
  await p.waitForTimeout(300);
  const after = await read(p);
  check('rollback', 'ela grava e mantém tudo, inclusive o guardado', Number.isFinite(after[EN].saved?.[`nota:${uuid(1)}`]?.at) && contains({ ...after, [EN]: { ...after[EN], settings: null } }, { ...before, [EN]: { ...before[EN], settings: null } }));
  await context.close();
  site.close();
}

async function links(browser) {
  const scene = 'links';
  const site = await host(newDir);
  const context = await browser.newContext({ serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' });
  const p = await page(context, site.url);
  const before = await read(p);
  const go = async (hash) => {
    await p.evaluate((h) => { location.hash = h; }, hash);
    await p.waitForTimeout(250);
  };
  await go(`#nota=${uuid(2)}`);
  check(scene, 'aplicativo aberto na central: abre a ficha e limpa o endereço', (await title(p)).startsWith('Arquivada') && !p.url().includes('#'));
  check(scene, 'a anotação citada vira referência', (await p.getByRole('region', { name: 'Citados nesta anotação' }).innerText()).includes('Farol fictício'));
  await p.getByRole('button', { name: /Farol fictício/ }).click();
  check(scene, 'e a citada mostra quem a cita', (await p.getByRole('region', { name: 'Anotações que citam isto' }).count()) === 1);
  await p.getByRole('button', { name: 'Abrir no módulo' }).click();
  check(scene, 'abrir no módulo mostra aquela anotação', (await p.getByText('A maré acende a lâmpada.').count()) > 0);
  await go(`#cartao=${encodeURIComponent('ingles/core1:hello')}`);
  const banner = p.getByRole('group', { name: 'Link recebido' });
  check(scene, 'com um módulo aberto, pergunta antes de sair', (await banner.count()) === 1 && (await p.getByText('A maré acende a lâmpada.').count()) > 0);
  await banner.getByRole('button', { name: 'Agora não' }).click();
  check(scene, '"Agora não" deixa tudo como estava', (await banner.count()) === 0 && (await p.getByText('A maré acende a lâmpada.').count()) > 0);
  await go(`#nota=${uuid(103)}`);
  await banner.getByRole('button', { name: 'Abrir' }).click();
  check(scene, '"Abrir" troca para a ficha, em outro módulo', (await title(p)) === 'nota do módulo livros');
  await go('#nota=nao-existe');
  check(scene, 'conteúdo que não existe é avisado', (await title(p)) === 'Conteúdo não encontrado');

  await p.goto('about:blank');
  await p.goto(site.url);
  await p.getByRole('button', { name: 'Anotar' }).click();
  await p.locator('#capture-text').fill('rascunho meu');
  await go(`#nota=${uuid(1)}`);
  check(scene, 'um rascunho de anotação não é interrompido', (await banner.count()) === 1 && (await p.locator('#capture-text').inputValue()) === 'rascunho meu');

  // Um de cada tipo: pesquisa, copia o link e abre de novo a partir dele.
  for (const [kind, query] of [['cartao', 'lighthouse keeper'], ['musica', 'cancao inventada'], ['escrita', 'dia no cais'], ['escrita', 'saw a boat'], ['historia', 'the new pilot'], ['conversa', 'jantar no restaurante'], ['roteiro', 'hotel'], ['conceito', 'a'], ['caso', 'a']]) {
    await p.goto('about:blank');
    await p.goto(site.url);
    await p.getByRole('button', { name: 'Buscar', exact: true }).click();
    await p.getByLabel('Tipo').selectOption(kind);
    if (query.length === 1) await p.getByLabel('Módulo').selectOption(kind === 'caso' ? 'estrategia' : 'livros');
    await p.getByRole('searchbox').fill(query.length === 1 ? (kind === 'caso' ? 'equipe' : 'poder') : query);
    const row = p.locator('.library-row').first();
    if (!(await row.waitFor({ timeout: 2000 }).then(() => true, () => false))) { check(scene, `achou ${kind}`, false, query); continue; }
    await row.click();
    const name = await title(p);
    await p.getByRole('button', { name: 'Copiar link' }).click();
    await p.getByText('Link copiado').waitFor();
    const url = await p.evaluate(() => navigator.clipboard.readText());
    await p.goto('about:blank');
    await p.goto(url);
    const same = (await title(p)) === name;
    const button = p.getByRole('button', { name: 'Abrir no módulo' });
    const opened = (await button.count()) === 1 && (await button.click().then(() => p.waitForTimeout(300)), (await p.locator('main').innerText()).length > 20);
    check(scene, `${kind}: busca → link copiado → ficha → módulo`, same && (opened || (await p.getByText('🔒').count()) > 0) && !/lighthouse/.test(url), decodeURIComponent(new URL(url).hash));
  }
  check(scene, 'pesquisar e navegar não mudou nenhum dado de estudo', contains(JSON.parse(JSON.stringify(await read(p), (k, v) => (k === 'cases' ? undefined : v))), before));
  await context.close();
  site.close();
}

async function tabs(browser) {
  const site = await host(newDir);
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const a = await page(context, site.url);
  const b = await page(context, site.url, false);
  const save = async (p, n) => {
    await p.goto('about:blank');
    await p.goto(`${site.url}#nota=${uuid(n)}`);
    return p.getByRole('button', { name: 'Guardar para rever' });
  };
  const [one, two] = [await save(a, 1), await save(b, 2)];
  await Promise.all([one.click(), two.click()]);
  await a.waitForTimeout(400);
  const kept = Object.keys((await read(a))[EN].saved ?? {}).sort();
  check('duas abas', 'guardar ao mesmo tempo mantém os dois', kept.length === 2, kept.length + ' guardados');
  // Uma aba estudando (com o módulo aberto) e a outra tirando um guardado.
  await a.goto('about:blank');
  await a.goto(site.url);
  await a.locator('.hub-card').first().click();
  await b.getByRole('button', { name: 'Guardado ✓' }).click();
  await a.getByRole('button', { name: /Ajustes/ }).first().click();
  await a.locator('[role=switch]').first().click();
  await a.waitForTimeout(400);
  const left = Object.keys((await read(a))[EN].saved ?? {});
  check('duas abas', 'tirar numa aba não volta quando a outra grava', left.length === 1 && left[0] === `nota:${uuid(1)}`);
  await context.close();
  site.close();
}

/** Apagar de verdade: com outra aba estudando, depois de recarregar, sem internet e nas cópias. */
async function removal(browser) {
  const scene = 'exclusões';
  const site = await host(newDir);
  const context = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
  const a = await page(context, site.url);
  await a.evaluate(([k, id]) => { const p = JSON.parse(localStorage.getItem(k)); p.saved = { 'cartao:mine:lighthouse-keeper': { at: 1 }, [`nota:${id}`]: { at: 2 } }; localStorage.setItem(k, JSON.stringify(p)); }, [EN, uuid(1)]);
  await a.reload();
  const copy = async () => {
    await a.goto('about:blank');
    await a.goto(site.url);
    await a.getByRole('button', { name: 'Salvamentos' }).click();
    const download = a.waitForEvent('download');
    await a.getByRole('button', { name: /Salvar cópia agora/ }).click();
    return readFileSync(await (await download).path(), 'utf8');
  };
  const before = await copy();
  await a.goto('about:blank');
  await a.goto(site.url);
  await a.waitForFunction(() => navigator.serviceWorker.controller);

  const b = await page(context, site.url, false);
  await b.goto(site.url);
  await b.locator('.hub-card').first().click();
  const stir = async () => {
    if ((await b.locator('[role=switch]').count()) === 0) await b.getByRole('button', { name: /Ajustes/ }).first().click();
    await b.locator('[role=switch]').first().click();
    await b.waitForTimeout(300);
  };
  await stir();
  await a.locator('.hub-card').first().click();
  await a.getByRole('button', { name: /^.*Frases e escrita/ }).first().click();
  await a.getByRole('button', { name: /Minhas frases/ }).last().click();
  await a.getByRole('button', { name: 'Apagar o cartão lighthouse keeper' }).click();
  await a.waitForTimeout(300);
  await stir();
  await a.goto('about:blank');
  await a.goto(site.url);
  await a.locator('.hub-card').first().click();
  await a.getByRole('button', { name: /^.*Ouvir e ler/ }).first().click();
  await a.getByRole('button', { name: /Letras de música/ }).last().click();
  await a.getByRole('button', { name: /Canção inventada/ }).first().click();
  await a.getByRole('button', { name: 'Apagar música' }).click();
  await a.getByRole('button', { name: 'Confirmar exclusão' }).click();
  await a.waitForTimeout(300);
  await stir();
  const gone = async () => { const p = (await read(a))[EN]; return p.custom.length === 0 && p.lyrics.length === 0 && p.notes.length === 3 && p.totalAnswers === 40; };
  check(scene, 'cartão e música apagados não voltam quando a outra aba grava', await gone());

  await context.setOffline(true);
  await a.goto('about:blank');
  await a.goto(site.url);
  await stir();
  await a.getByRole('button', { name: 'Buscar', exact: true }).click();
  await a.getByRole('searchbox').fill('lighthouse');
  await a.getByText('Nada encontrado').waitFor();
  check(scene, 'sem internet e depois de reabrir, continuam apagados e fora da busca', await gone());
  await a.getByRole('button', { name: /^Guardados/ }).click();
  await a.getByRole('button', { name: /^Já revi Conteúdo que não está/ }).click();
  await a.waitForTimeout(300);
  check(scene, 'o guardado de um item apagado é avisado e sai da lista; o outro fica', Object.keys((await read(a))[EN].saved).join() === `nota:${uuid(1)}`);
  await context.setOffline(false);

  const after = await copy();
  check('cópias', 'a cópia nova não traz o que foi apagado, e a antiga ainda tem', !/lighthouse|inventada/.test(after) && /lighthouse/.test(before) && /inventada/.test(before));
  await b.close();
  const restore = async (text) => {
    const path = join(mkdtempSync(join(tmpdir(), 'alexandria-e2e-')), 'copia.json');
    writeFileSync(path, text);
    await a.goto('about:blank');
    await a.goto(site.url);
    await a.getByRole('button', { name: 'Salvamentos' }).click();
    await a.locator('input[type=file]').setInputFiles(path);
    const done = a.waitForEvent('load');
    await a.getByRole('button', { name: 'Substituir' }).click();
    await done;
    await a.waitForTimeout(500);
    return read(a);
  };
  check('cópias', 'Substituir pela antiga traz tudo de volta, com os guardados', contains(await restore(before), JSON.parse(before).modules));
  const last = await restore(after);
  check('cópias', 'Substituir pela nova volta ao estado depois das exclusões', (await gone()) && contains(last, JSON.parse(after).modules));
  await context.close();
  site.close();
}

/** Contraste do texto visível com o fundo sólido mais próximo (WCAG AA). */
const contrast = () => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bad = [];
  for (const el of document.querySelectorAll('main *')) {
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    const box = el.getBoundingClientRect();
    if (!/\p{L}/u.test(text) || box.width === 0 || el.closest('[disabled],[aria-hidden=true],.locked')) continue;
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 255) break; }
    let bg = layers.pop() ?? rgba(getComputedStyle(document.body).backgroundColor);
    for (const c of layers.reverse()) bg = bg.map((v, i) => (i < 3 ? c[i] * (c[3] / 255) + v * (1 - c[3] / 255) : 255));
    const style = getComputedStyle(el);
    const [x, y] = [lum(rgba(style.color)), lum(bg)].sort((m, n) => n - m);
    const size = parseFloat(style.fontSize);
    const need = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
    const ratio = (x + 0.05) / (y + 0.05);
    if (ratio < need) bad.push(`${text.slice(0, 24)} ${ratio.toFixed(1)}`);
  }
  return bad;
};

async function device(browser, name, options, theme) {
  const scene = `${name}, ${theme === 'dark' ? 'escuro' : 'claro'}`;
  const site = await host(newDir);
  const context = await browser.newContext({ ...options, defaultBrowserType: undefined, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await context.addInitScript((t) => localStorage.setItem('miller-hub:appearance', t), theme);
  const p = await page(context, site.url);
  const problems = { largura: [], contraste: [], toque: [] };
  const look = async (where, touch) => {
    await p.waitForTimeout(450);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) problems.largura.push(where);
    problems.contraste.push(...(await p.evaluate(contrast)).map((t) => `${where}: ${t}`));
    if (touch) problems.toque.push(...(await p.evaluate(() => [...document.querySelectorAll('main button, main select, main input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 43.5 || r.width < 43.5); }).map((e) => e.innerText.slice(0, 20) || e.ariaLabel))).map((t) => `${where}: ${t}`));
    if (shots) await p.screenshot({ path: join(shots, `${name}-${theme}-${where}.png`.replaceAll(' ', '-')) });
  };
  await look('central');
  await p.getByRole('button', { name: 'Buscar', exact: true }).click();
  await p.getByRole('searchbox').fill('lighthouse');
  await look('busca', true);
  await p.locator('.library-row').first().click();
  await p.getByRole('button', { name: 'Guardar para rever' }).click();
  await look('ficha', true);
  await p.getByRole('button', { name: 'Voltar' }).click();
  check(scene, 'voltar da ficha mantém a busca', (await p.getByRole('searchbox').inputValue()) === 'lighthouse');
  await p.getByRole('button', { name: /^Guardados/ }).click();
  await look('guardados', true);
  await p.getByRole('button', { name: 'Voltar' }).click();
  await p.locator('.hub-card').first().click();
  await look('modulo');
  for (const i of [0, 1, 2, 3]) { await p.locator('.group-tile').nth(i).click(); await look(`grupo ${i + 1}`); }
  await p.getByRole('button', { name: /Ajustes/ }).first().click();
  await look('ajustes');
  for (const [what, list] of Object.entries(problems)) check(scene, { largura: 'nada passa da largura da tela', contraste: 'contraste AA nos textos', toque: 'alvos de toque de 44 px na biblioteca' }[what], list.length === 0, [...new Set(list)].slice(0, 12).join('; '));
  await context.close();
  site.close();
}

async function inbox(browser) {
  const scene = 'caixa de recebidos';
  const vite = await createVite({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0, hmr: false }, optimizeDeps: { noDiscovery: true } });
  await vite.listen();
  const url = `http://127.0.0.1:${vite.httpServer.address().port}/`;
  const p = await (await browser.newContext()).newPage();
  // Uma página vazia do mesmo endereço: o módulo é testado sozinho, sem o aplicativo.
  await p.goto(`${url}renaissance/renaissance.lock.json`);
  const r = await p.evaluate(async () => {
    const box = await import('/src/lib/captureInbox.ts');
    const item = { id: 'e1', text: 'fictício', from: 'teste', sentAt: 1, receivedAt: 2 };
    const same = (await Promise.all([box.receive(item), box.receive(item), box.receive(item)])).sort();
    const conflict = await box.receive({ ...item, text: 'outro' });
    // A transação cancelada no meio (falta de espaço, aba morta) não pode virar recibo.
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (value) { const req = add.call(this, value); this.transaction.abort(); return req; };
    const failed = await box.receive({ ...item, id: 'e2' }).then(() => 'recibo', () => 'erro');
    IDBObjectStore.prototype.add = add;
    const middle = (await box.listReceived()).map((x) => x.id);
    const retry = await box.receive({ ...item, id: 'e2', receivedAt: 3 });
    const all = await box.listReceived();
    return { same, conflict, failed, middle, retry, all, local: localStorage.length, dbs: (await indexedDB.databases()).map((d) => d.name) };
  });
  check(scene, 'três entregas iguais ao mesmo tempo viram uma', r.same.join() === 'created,existing,existing');
  check(scene, 'conteúdo diferente com o mesmo id é recusado e o primeiro fica', r.conflict === 'conflict' && r.all[0].text === 'fictício');
  check(scene, 'transação cancelada não dá recibo nem deixa resto; repetir funciona', r.failed === 'erro' && r.middle.join() === 'e1' && r.retry === 'created' && r.all.length === 2);
  check(scene, 'não toca no progresso nem nos salvamentos', r.local === 0 && r.dbs.join() === 'alexandria-recebidos');
  await vite.close();
}

const browser = await chromium.launch();
const iphone = devices['iPhone 15'];
const landscape = devices['iPhone 15 landscape'];
const tab = { viewport: { width: 800, height: 1200 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true };
await finish([
  update(browser), links(browser), tabs(browser), removal(browser), inbox(browser),
  device(browser, 'iPhone 15', iphone, 'dark'), device(browser, 'iPhone 15', iphone, 'light'), device(browser, 'iPhone 15 deitado', landscape, 'light'),
  device(browser, 'Tab S6 Lite', tab, 'dark'), device(browser, 'Tab S6 Lite deitado', { ...tab, viewport: { width: 1200, height: 800 } }, 'light'),
], () => browser.close());
