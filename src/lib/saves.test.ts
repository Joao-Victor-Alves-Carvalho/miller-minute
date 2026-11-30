import { describe, expect, it } from 'vitest';
import { emptyProgress } from './progress';
import { applySave, collectSave, daysSinceExport, describeSave, hasProgress, parseSave, sameContent, snapshotsToDrop, type Snapshot } from './saves';
import { newCard } from './srs';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 1, 15);

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
}

function progressWith(words: string[]) {
  const p = emptyProgress();
  for (const w of words) p.cards[`p1:${w}`] = newCard(NOW);
  return p;
}

describe('salvamentos', () => {
  it('junta todos os módulos e ignora o que não é progresso', () => {
    const store = memory({
      'loop-english:v1': JSON.stringify(progressWith(['hello', 'yes'])),
      'miller-hub:frances:v1': JSON.stringify(progressWith(['bonjour'])),
      'miller-hub:appearance': 'light',
      'outra-coisa': 'x',
      'miller-hub:italiano:v1': '{quebrado',
    });
    const save = collectSave(store, NOW);
    expect(Object.keys(save.modules).sort()).toEqual(['loop-english:v1', 'miller-hub:frances:v1']);
    expect(save.appearance).toBe('light');
    expect(describeSave(save)).toBe('Inglês: 2 palavras · Francês: 1 palavra');
    expect(hasProgress(save)).toBe(true);
    expect(hasProgress(collectSave(memory(), NOW))).toBe(false);
  });

  it('arquivo salvo volta igual e restaura só os módulos que ele tem', () => {
    const save = collectSave(memory({ 'loop-english:v1': JSON.stringify(progressWith(['hello'])) }), NOW);
    const parsed = parseSave(JSON.stringify(save), NOW + DAY);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(sameContent(parsed.data, save)).toBe(true);
    const target = memory({ 'miller-hub:musica:v1': JSON.stringify(progressWith(['do'])) });
    applySave(parsed.data, target);
    expect(JSON.parse(target.data.get('loop-english:v1') ?? '{}').cards['p1:hello']).toBeDefined();
    expect(target.data.get('miller-hub:musica:v1')).toContain('p1:do'); // intocado
  });

  it('aceita o backup antigo do Miller Minute (volta para o inglês)', () => {
    const old = JSON.stringify({ app: 'miller-minute', exportedAt: '2026-11-20', progress: progressWith(['hello']) });
    const r = parseSave(old, NOW);
    expect(r.ok && Object.keys(r.data.modules)).toEqual(['loop-english:v1']);
    expect(parseSave('não é um backup', NOW).ok).toBe(false);
    expect(parseSave(JSON.stringify({ app: 'alexandria', modules: { 'chave-estranha': {} } }), NOW)).toMatchObject({ ok: true, data: { modules: {} } });
  });

  it('mantém os 10 mais recentes e um por dia dos últimos 30 dias', () => {
    const list: Snapshot[] = [];
    let id = 1;
    for (let d = 0; d < 40; d++) for (let h = 0; h < 3; h++) list.push({ id: id++, at: NOW - d * DAY - h * 3_600_000, reason: 'x', data: { app: 'alexandria', v: 1, at: 0, modules: {} } });
    const drop = new Set(snapshotsToDrop(list, NOW));
    const kept = list.filter((s) => !drop.has(s.id as number));
    expect(kept.slice(0, 10).map((s) => s.id)).toEqual(list.slice(0, 10).map((s) => s.id));
    const keptDays = new Set(kept.map((s) => Math.floor(s.at / DAY)));
    expect(keptDays.size).toBeGreaterThanOrEqual(30);
    expect(kept.every((s) => NOW - s.at <= 31 * DAY)).toBe(true);
  });

  it('dias desde a última cópia', () => {
    expect(daysSinceExport(null, NOW)).toBeNull();
    expect(daysSinceExport(NOW - 8 * DAY, NOW)).toBe(8);
  });
});
