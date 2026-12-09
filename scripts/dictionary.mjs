#!/usr/bin/env node
// Gera o dicionário offline dos idiomas (inglês, francês e italiano → português) em public/dict/.
//
// Fontes abertas (ver public/dict/CREDITOS.md):
// - MUSE (Facebook Research), CC BY-NC 4.0: pares de tradução palavra a palavra.
// - Wiktionary em português, extraído pelo wiktextract (kaikki.org), CC BY-SA 4.0: definições em
//   português, formas flexionadas ("went" é forma de "go") e traduções dos verbetes em português.
//
// As licenças não podem ser misturadas num arquivo só; por isso cada fonte gera o seu arquivo
// (<lang>.muse.txt e <lang>.wikt.txt) e o app junta os dois no aparelho, na hora da consulta.
//
// Uso: node scripts/dictionary.mjs   (baixa as fontes para .dict-cache/ se ainda não estiverem lá)
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';

const LANGS = ['en', 'fr', 'it'];
const CACHE = '.dict-cache';
const OUT = 'public/dict';
const SOURCES = {
  ...Object.fromEntries(LANGS.map((l) => [`${l}-pt.txt`, `https://dl.fbaipublicfiles.com/arrival/dictionaries/${l}-pt.txt`])),
  'ptwikt.jsonl.gz': 'https://kaikki.org/ptwiktionary/raw-wiktextract-data.jsonl.gz',
};
const MAX = 4;
const WORD = /^\p{L}+(?:['’-]\p{L}+)*$/u;

const key = (text) => text.normalize('NFC').toLowerCase().replace(/[’`´]/g, "'").trim();
const clean = (text) => text.normalize('NFC').replace(/[\t\n|]+/g, ' ').replace(/\s+/g, ' ').trim();

async function download() {
  mkdirSync(CACHE, { recursive: true });
  for (const [file, url] of Object.entries(SOURCES)) {
    const path = `${CACHE}/${file}`;
    if (existsSync(path)) continue;
    console.log(`baixando ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
}

function push(map, word, value) {
  const list = map.get(word) ?? [];
  if (!list.includes(value) && list.length < MAX) list.push(value);
  map.set(word, list);
}

async function buildMuse(lang) {
  const out = new Map();
  for (const line of (await readFile(`${CACHE}/${lang}-pt.txt`, 'utf8')).split('\n')) {
    const [src, pt] = line.split(/\s+/);
    if (!src || !pt) continue;
    const word = key(src);
    const target = clean(pt);
    // O MUSE repete a própria palavra como "tradução" (love → love); isso não ajuda.
    if (!WORD.test(word) || key(target) === word) continue;
    push(out, word, target);
  }
  return out;
}

/** Glosa curta ("ir", "amor, paixão") vira tradução; longa vira definição. */
function splitGloss(gloss) {
  const text = clean(gloss).replace(/[:.]+$/u, '');
  if (!text) return { short: [] };
  // Interjeições ("vai!") não servem de tradução de uma palavra solta.
  const parts = text.split(/\s*[;,]\s*/u).filter((p) => p && !p.endsWith('!'));
  const short = parts.length <= 4 && parts.every((p) => p.length <= 30 && p.split(' ').length <= 4);
  return short ? { short: parts } : { short: [], def: text.length <= 140 ? text : `${text.slice(0, 137)}...` };
}

async function buildWikt() {
  const entries = Object.fromEntries(LANGS.map((l) => [l, new Map()]));
  const lines = createInterface({ input: createReadStream(`${CACHE}/ptwikt.jsonl.gz`).pipe(createGunzip()), crlfDelay: Infinity });
  for await (const line of lines) {
    let d;
    try { d = JSON.parse(line); } catch { continue; }
    const lang = d.lang_code;
    if (LANGS.includes(lang)) {
      const word = key(d.word ?? '');
      if (!WORD.test(word)) continue;
      const e = entries[lang].get(word) ?? { short: [], rev: [], lemma: [], def: '' };
      for (const sense of d.senses ?? []) {
        const gloss = sense.glosses?.at(-1);
        if (sense.form_of?.length) {
          for (const f of sense.form_of) if (f.word && WORD.test(key(f.word)) && e.lemma.length < 2 && !e.lemma.includes(key(f.word))) e.lemma.push(key(f.word));
          if (!e.def && gloss) e.def = splitGloss(gloss).def ?? clean(gloss).replace(/[:.]+$/u, '');
          continue;
        }
        if (!gloss) continue;
        const { short, def } = splitGloss(gloss);
        for (const s of short) if (!e.short.includes(s) && e.short.length < MAX) e.short.push(s);
        if (def && !e.def) e.def = def;
      }
      entries[lang].set(word, e);
    } else if (lang === 'pt') {
      const pt = clean(d.word ?? '');
      if (!pt || pt.split(' ').length > 3) continue;
      for (const t of d.translations ?? []) {
        if (!LANGS.includes(t.lang_code) || !t.word) continue;
        const word = key(t.word);
        if (!WORD.test(word)) continue;
        const e = entries[t.lang_code].get(word) ?? { short: [], rev: [], lemma: [], def: '' };
        if (!e.rev.includes(pt) && e.rev.length < MAX) e.rev.push(pt);
        entries[t.lang_code].set(word, e);
      }
    }
  }
  // Forma flexionada só aponta para um verbete que existe no mesmo idioma.
  for (const map of Object.values(entries)) {
    for (const e of map.values()) e.lemma = e.lemma.filter((l) => map.has(l));
  }
  return entries;
}

function write(file, header, rows) {
  const body = [...rows].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((r) => r.join('\t')).join('\n');
  writeFileSync(`${OUT}/${file}`, `${header}\n${body}\n`);
  console.log(`${file}: ${rows.length} palavras`);
}

await download();
mkdirSync(OUT, { recursive: true });
const wikt = await buildWikt();
for (const lang of LANGS) {
  const muse = await buildMuse(lang);
  write(`${lang}.muse.txt`, '#MUSE (Facebook Research) · CC BY-NC 4.0 · palavra\ttraduções',
    [...muse].filter(([, list]) => list.length).map(([w, list]) => [w, list.join('|')]));
  write(`${lang}.wikt.txt`, '#Wiktionary em português (wiktextract/kaikki.org) · CC BY-SA 4.0 · palavra\ttraduções\ttraduções inversas\tforma de\tdefinição',
    [...wikt[lang]].filter(([, e]) => e.short.length || e.rev.length || e.lemma.length || e.def)
      .map(([w, e]) => [w, e.short.join('|'), e.rev.join('|'), e.lemma.join('|'), e.def]));
}
