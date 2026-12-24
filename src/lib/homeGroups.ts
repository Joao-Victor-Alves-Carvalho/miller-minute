/**
 * Tela inicial: as ferramentas ficam em 4 grupos, em vez de uma parede de cartões. Ferramentas que
 * fazem quase o mesmo abrem de dentro de uma tela principal (`HOSTS`) e só ganham cartão próprio
 * quando o módulo não tem essa tela. Ferramenta nova precisa entrar aqui (cobrado em teste).
 */
export type HomeGroupId = 'speak' | 'input' | 'phrases' | 'explore';

export const HOME_GROUPS: readonly { id: HomeGroupId; emoji: string; tiles: readonly string[] }[] = [
  { id: 'speak', emoji: '🗣️', tiles: ['cases', 'situations', 'test-flight', 'endurance', 'scenes', 'conversation-script', 'translation-script', 'explain', 'mission', 'capsule'] },
  { id: 'input', emoji: '🎧', tiles: ['stories', 'ear', 'lyrics', 'radio', 'pronunciation', 'crew', 'music-ear'] },
  { id: 'phrases', emoji: '✍️', tiles: ['cards', 'note-process', 'phrase-needs', 'notebook-import', 'journal', 'daily-writing', 'mistakes', 'dictionary', 'placement'] },
  { id: 'explore', emoji: '🌌', tiles: ['galaxy', 'hangar', 'memory', 'progress'] },
];

/** Ferramenta → tela que a contém. */
export const HOSTS: Readonly<Record<string, string>> = {
  'conversation-script': 'situations',
  'translation-script': 'situations',
  'note-process': 'cards',
  'phrase-needs': 'cards',
  'notebook-import': 'cards',
  'daily-writing': 'journal',
};

/** Grupos com as ferramentas disponíveis no módulo; grupo vazio some. */
export function homeGroups(available: ReadonlySet<string>): { id: HomeGroupId; emoji: string; tiles: string[] }[] {
  return HOME_GROUPS
    .map((g) => ({ id: g.id, emoji: g.emoji, tiles: g.tiles.filter((t) => available.has(t) && !available.has(HOSTS[t] ?? '')) }))
    .filter((g) => g.tiles.length > 0);
}
