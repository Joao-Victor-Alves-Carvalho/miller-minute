import { DICTIONARY_VERSION, isDictionaryLang, parseDictionary, type Dictionary } from './dictionary';

/**
 * Baixa o dicionário do idioma uma vez (cache "alexandria-dict" do service worker, ver vite.config.ts)
 * e guarda na memória enquanto o app estiver aberto. Sem internet e sem cópia guardada, devolve null.
 */
const loaded = new Map<string, Promise<Dictionary | null>>();

async function fetchText(path: string): Promise<string> {
  const res = await fetch(`${import.meta.env.BASE_URL}dict/${path}?v=${DICTIONARY_VERSION}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.text();
}

export function loadDictionary(lang: string): Promise<Dictionary | null> {
  if (!isDictionaryLang(lang)) return Promise.resolve(null);
  const cached = loaded.get(lang);
  if (cached) return cached;
  const promise = Promise.all([fetchText(`${lang}.wikt.txt`), fetchText(`${lang}.muse.txt`)])
    .then(([wikt, muse]) => parseDictionary(wikt, muse) as Dictionary)
    .catch(() => {
      loaded.delete(lang); // tenta de novo na próxima vez (por exemplo, quando voltar a internet)
      return null;
    });
  loaded.set(lang, promise);
  return promise;
}
