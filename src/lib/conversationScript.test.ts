import { describe, expect, it } from 'vitest';
import { scriptRoles, startingScripts } from '../data/conversationScripts';
import { modules } from '../data/modules';
import { rowsToItems, type Pack } from '../data/types';
import type { Situation } from './chat';
import { buildConversationScript } from './conversationScript';
import { normalizeProgress } from './progress';
import { DAY, newCard } from './srs';
import { cleanText, voiceKeyFor } from './voiceKeys';
import { voiceTexts } from './voiceTexts';

const now = Date.now();
const scene: Situation = {
  id: 'trem', title: 'Estação', subtitle: '', emoji: '🚉', unlockAt: 0,
  partner: { name: 'Alex', role: 'Atendente' },
  steps: [{
    kind: 'choose', goal: 'Pergunte sobre a passagem',
    options: [{ text: 'Where can I buy a ticket?', pt: 'Onde posso comprar uma passagem?', ok: true }],
  }],
};
const pack: Pack = {
  id: 'conversa', title: 'Conversa', subtitle: '', kind: 'theme',
  items: rowsToItems('conversa', [['Could you repeat that?', 'Você poderia repetir?', 'frase']]),
};

describe('roteiro de conversa', () => {
  it('monta os cinco papéis e usa seus cartões, o pacote Conversa e situações já feitas', () => {
    const custom = rowsToItems('mine', [
      ['I work for a small company.', 'Eu trabalho para uma empresa pequena.', 'frase'],
      ['I work from home.', 'Eu trabalho em casa.', 'frase'],
    ]);
    const progress = normalizeProgress({
      custom, situations: { [scene.id]: { done: 1, best: 3 } },
      cards: {
        [custom[0]!.id]: { ...newCard(now), due: now + 20 * DAY },
        [custom[1]!.id]: { ...newCard(now - DAY), due: now + DAY },
      },
    });
    const unseen: Situation = { ...scene, id: 'outra', title: 'Viagem antiga' };
    const defaults = startingScripts.en!;
    const lines = buildConversationScript(progress, [pack], [unseen, scene], defaults, now, 'Minhas frases');
    expect(lines.map(({ id }) => id)).toEqual(scriptRoles.map(({ id }) => id));
    expect(lines[1]).toMatchObject({ en: 'I work from home.', source: 'Minhas frases' });
    expect(lines[2]).toMatchObject({ en: 'Where can I buy a ticket?', source: scene.title });
    expect(lines[3]).toMatchObject({ en: 'Could you repeat that?', source: pack.title });
    expect(lines[4]?.en).toBe(defaults.close.en);
    expect(new Set(lines.map(({ en }) => en)).size).toBe(5);
  });

  it('cataloga a gravação de todas as alternativas de partida nos três idiomas', () => {
    const scriptModules = modules.filter((module) => module.features.includes('conversation-script'));
    expect(scriptModules.map((module) => module.speechLang)).toEqual(['en-US', 'fr-FR', 'it-IT']);
    const spoken = new Set(voiceTexts().map(({ key, text }) => `${key}|${text}`));
    for (const module of scriptModules) {
      const key = voiceKeyFor(module.speechLang)!;
      const lines = buildConversationScript(normalizeProgress({}), [], [], startingScripts[key]!, now, module.mineTitle);
      expect(lines).toHaveLength(5);
      for (const line of lines) expect(spoken.has(`${key}|${cleanText(line.en)}`)).toBe(true);
    }
  });
});
