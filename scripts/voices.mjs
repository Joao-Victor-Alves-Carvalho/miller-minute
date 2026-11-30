// Gera as vozes da ElevenLabs para tudo o que o app fala e guarda em <out>/<idioma>/<hash>.mp3.
// Só gera o que ainda não existe (as já geradas ficam no branch "voices" do repositório).
// Uso: ELEVENLABS_API_KEY=... node scripts/voices.mjs --out .voices [--limit 5]
// A chave nunca vai para o app: só esta automação a usa (segredo do GitHub).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const out = resolve(arg('out', '.voices'));
const limit = Number(arg('limit', 'Infinity'));
const config = JSON.parse(readFileSync('voices.config.json', 'utf8'));
const key = process.env.ELEVENLABS_API_KEY;

// 1) Lista de textos: compila o código TypeScript do app (mesma lógica de hash do app).
const tmp = resolve('.voices-build');
await build({
  configFile: false,
  logLevel: 'warn',
  build: {
    ssr: true,
    outDir: tmp,
    emptyOutDir: true,
    rollupOptions: {
      input: { voiceTexts: 'src/lib/voiceTexts.ts', voiceKeys: 'src/lib/voiceKeys.ts' },
      output: { entryFileNames: '[name].mjs', format: 'es' },
    },
  },
});
const { voiceTexts } = await import(pathToFileURL(join(tmp, 'voiceTexts.mjs')).href);
const { voiceHash, ttsText, VOICE_KEYS } = await import(pathToFileURL(join(tmp, 'voiceKeys.mjs')).href);
rmSync(tmp, { recursive: true, force: true });

const texts = voiceTexts();
const missing = texts.filter((t) => !existsSync(join(out, t.key, `${voiceHash(t.text)}.mp3`)));
const chars = missing.reduce((n, t) => n + ttsText(t.key, t.text).length, 0);
console.log(`Vozes: ${texts.length} textos, ${missing.length} faltando (${chars} caracteres).`);

// 2) Gera o que falta.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let useLanguageCode = true;
let made = 0;
let failed = 0;

async function tts(item) {
  const voiceId = config.voices[item.key];
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=${config.outputFormat}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const body = { text: ttsText(item.key, item.text), model_id: config.model };
    // Fixa o idioma (palavras curtas como "No" ou "Sol" não saem em outra língua).
    if (useLanguageCode) body.language_code = item.key;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify(body),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const detail = (await res.text()).slice(0, 300);
    if ((res.status === 400 || res.status === 422) && useLanguageCode && /language/i.test(detail)) {
      console.log('O modelo não aceita fixar o idioma; seguindo sem language_code.');
      useLanguageCode = false;
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${detail}`);
  }
  throw new Error('muitas tentativas');
}

if (missing.length > 0 && !key) {
  console.log('::warning::ELEVENLABS_API_KEY não configurada: o app usa a voz do celular para o que não tem áudio.');
} else {
  const queue = missing.slice(0, limit);
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        const mp3 = await tts(item);
        mkdirSync(join(out, item.key), { recursive: true });
        writeFileSync(join(out, item.key, `${voiceHash(item.text)}.mp3`), mp3);
        made++;
      } catch (err) {
        failed++;
        if (failed <= 5) console.log(`Falhou "${item.text.slice(0, 40)}": ${err.message}`);
        // Erro de chave ou de cota: para logo, sem gastar tentativas.
        if (/HTTP 40[13]/.test(err.message) || (made === 0 && failed >= 10)) queue.length = 0;
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  console.log(`Vozes geradas agora: ${made}. Falhas: ${failed}.`);
  if (failed > 0) console.log(`::warning::${failed} vozes não foram geradas; esses textos usam a voz do celular.`);
}

// 3) Índice do que existe (o app só toca o que está aqui).
const files = {};
for (const k of VOICE_KEYS) {
  const dir = join(out, k);
  files[k] = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort() : [];
}
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.json'), JSON.stringify({ model: config.model, files }));
console.log(`Índice: ${VOICE_KEYS.map((k) => `${k}=${files[k].length}`).join(' ')}`);
