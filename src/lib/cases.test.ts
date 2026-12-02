import { describe, expect, it } from 'vitest';
import { moduleById } from '../data/modules';
import { normalizeProgress } from './progress';
import { applySave, collectSave, describeSave, hasProgress, parseSave } from './saves';
import { resumeCase } from './cases';

const modules = ['estrategia', 'comunicacao', 'psicologia'].map((id) => moduleById(id)!);

describe('casos interativos', () => {
  it('cada módulo tem cinco casos e cada escolha chega a um desfecho próprio', () => {
    for (const module of modules) {
      expect(module.caseArchive?.scenarios).toHaveLength(5);
      for (const scenario of module.caseArchive!.scenarios) {
        const visited = new Set<string>();
        const visit = (nodeId: string) => {
          expect(Object.hasOwn(scenario.nodes, nodeId), nodeId).toBe(true);
          expect(visited.has(nodeId), nodeId).toBe(false);
          visited.add(nodeId);
          const node = scenario.nodes[nodeId]!;
          if ('choices' in node) {
            expect(node.choices.length).toBeGreaterThan(1);
            for (const choice of node.choices) visit(choice.next);
          } else {
            expect(node.takeaway.length).toBeGreaterThan(0);
          }
        };
        visit(scenario.start);
        expect(visited.size).toBe(Object.keys(scenario.nodes).length);
      }
    }
  });

  it('inclui no backup o progresso de quem só praticou casos e restaura a resposta', () => {
    const module = modules[0]!;
    const scenario = module.caseArchive!.scenarios[0]!;
    const nodeId = 'pista-0-fim-0';
    const record = { nodeId, response: 'Eu testaria com dados fictícios.' };
    const older = normalizeProgress({});
    expect(older.cases).toEqual({});
    const storage = new Map([[module.storageKey, JSON.stringify({ ...older, cases: { [scenario.id]: record } })]]);
    const save = collectSave({ getItem: (key) => storage.get(key) ?? null }, 0);
    expect(hasProgress(save)).toBe(true);
    expect(describeSave(save)).toBe('Estratégia: 1 caso');
    const parsed = parseSave(JSON.stringify(save), 1);
    if (!parsed.ok) throw new Error(parsed.error);
    storage.clear();
    applySave(parsed.data, { setItem: (key, value) => { storage.set(key, value); } });
    const restored = normalizeProgress(JSON.parse(storage.get(module.storageKey)!));
    expect(resumeCase(scenario, restored.cases[scenario.id])).toEqual(record);
    expect(resumeCase(scenario, { nodeId: 'antigo' })).toEqual({ nodeId: scenario.start });
  });
});
