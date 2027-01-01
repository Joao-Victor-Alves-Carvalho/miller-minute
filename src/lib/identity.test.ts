import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { decide, receive, validReceived, type Received } from './captureInbox';
import { STORAGE_KEY } from './progress';

const sources = import.meta.glob(['/src/**/*.{ts,tsx,css}', '/index.html', '/vite.config.ts', '/public/push-sw.js'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const code = Object.entries(sources).filter(([path]) => !path.includes('.test.'));

describe('identidade Alexandria', () => {
  it('as chaves de armazenamento não mudaram com o nome', () => {
    expect(STORAGE_KEY).toBe('loop-english:v1');
    for (const m of modules) expect(m.storageKey).toBe(m.id === 'ingles' ? 'loop-english:v1' : `miller-hub:${m.id}:v1`);
  });

  it('o estilo usa as cores do Design System, não as antigas', () => {
    const css = sources['/src/styles.css'] as string;
    expect(css).not.toMatch(/--violet|--cyan|#8b5cf6|#22d3ee/);
    expect(sources['/index.html']).toContain('data-ren-app="alexandria"');
  });

  it('Miller Minute é o módulo de inglês, não o aplicativo', () => {
    expect(modules.find((m) => m.id === 'ingles')?.name).toBe('Miller Minute');
    expect(sources['/public/push-sw.js']).toContain("|| 'Alexandria'");
    expect(sources['/public/push-sw.js']).not.toContain('Miller');
  });
});

describe('caixa de recebidos (preparação)', () => {
  const item: Received = { id: 'e1', text: 'Texto fictício', from: 'teste', sentAt: 1, receivedAt: 2 };

  it('não está ligada: nenhum arquivo do aplicativo a importa, e não há endereço de recebimento', () => {
    for (const [path, text] of code) {
      if (path.endsWith('/captureInbox.ts')) continue;
      expect(text, path).not.toMatch(/captureInbox|alexandria-recebidos|#receber/);
    }
  });

  it('repetir a mesma entrega não duplica, e outra com o mesmo id não apaga a primeira', () => {
    expect(decide(undefined, item)).toBe('created');
    expect(decide(item, { ...item, receivedAt: 99 })).toBe('existing');
    expect(decide(item, { ...item, text: 'outro' })).toBe('conflict');
  });

  it('recusa entrega malformada antes de abrir o banco', async () => {
    for (const bad of [null, 'x', {}, { ...item, id: '' }, { ...item, text: '  ' }, { ...item, text: 'x'.repeat(20_001) }, { ...item, sentAt: NaN }]) {
      expect(validReceived(bad)).toBe(false);
      await expect(receive(bad)).resolves.toBe('invalid');
    }
  });
});
