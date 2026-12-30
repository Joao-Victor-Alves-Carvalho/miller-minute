import type { Situation } from '../../lib/chat';
import { scenes } from '../scenes';
import { situations } from '../situations';
import { stories, type Story } from '../stories';
import { frances4, frances5, frances6 } from './francesExtra';
import { italiano4, italiano5, italiano6 } from './italianoExtra';
import { travelSituations, travelStories } from './romanceContent';
import type { CaseArchive } from '../../lib/cases';
import type { Mode } from '../../lib/modes';
import type { MissionKind } from '../../lib/mission';
import { ENGLISH, type Subject } from '../../lib/subject';
import { packs as englishPacks } from '../packs';
import type { Pack } from '../types';
import { frances1, frances2, frances3 } from './frances';
import { italiano1, italiano2, italiano3 } from './italiano';
import { leisDoPoder, manualPersuasaoFbi } from './livros';
import { musica1, musica2 } from './musica';
import { comunicacao1, comunicacaoCasos, estrategia1, estrategiaCasos, psicologia1, psicologiaCasos } from './casos';

/**
 * Central de aprendizado: cada disciplina é um módulo que usa o MESMO motor do Miller Minute
 * (revisão espaçada, recuperação ativa, formatos variados, viagens, galáxia, hangar).
 * Melhoria de metodologia entra no motor e vale para todos os módulos.
 */
export type Feature =
  | 'notes'
  /** Treino de pronúncia com pares parecidos (ship × sheep). */
  | 'pronunciation'
  /** Participa da viagem mista (revisões de vários módulos em sequência). */
  | 'mixed'
  | 'note-process'
  | 'note-context'
  | 'phrase-needs'
  | 'notebook-import'
  | 'daily-writing'
  | 'conversation-script'
  | 'translation-script'
  | 'lyrics'
  /** Dicionário offline do idioma (public/dict/). */
  | 'dictionary'
  /** Nivelamento: testa itens sem cartão e pula o que já sabe. */
  | 'placement'
  /** Explique com suas palavras: conceitos com referência e pontos (src/data/explain.ts). */
  | 'explain'
  /** Missão final do planeta (o tipo vem de `mission` no registro). */
  | 'mission'
  /** Pode entrar na rota de 4 semanas da central. */
  | 'route'
  /** Voo de teste: falar sem preparo, reparar as travas e falar de novo. */
  | 'test-flight'
  | 'repeat-lines'
  | 'music-ear'
  | 'radio'
  | 'galaxy'
  | 'crew'
  | 'hangar'
  | 'cards'
  | 'endurance'
  | 'journal'
  | 'situations'
  | 'scenes'
  | 'stories'
  | 'ear'
  | 'mistakes'
  | 'metro'
  | 'capsule'
  | 'progress'
  /** Casos interativos (decisões com consequências) dos módulos de estratégia, comunicação e psicologia. */
  | 'cases';

export interface LearningModule extends Subject {
  name: string;
  /** Disciplina, em uma palavra ("Inglês"). */
  area: string;
  emoji: string;
  tagline: string;
  /** ativo: módulo completo; construcao: já dá para estudar, mas ainda está crescendo. */
  status: 'ativo' | 'construcao';
  /** Começa fora da central (o João liga em "Escolher módulos"; ver `src/lib/shownModules.ts`). */
  hidden?: true;
  /** Cores do planeta do módulo na central. */
  colors: [string, string];
  /** Onde o progresso do módulo fica salvo no aparelho. */
  storageKey: string;
  packs: Pack[];
  caseArchive?: CaseArchive;
  situations?: Situation[];
  scenes?: Situation[];
  stories?: Story[];
  features: readonly Feature[];
  /** Tipo da missão final do planeta (recurso `mission`). */
  mission?: MissionKind;
  /** Nome do pacote com os cartões criados por você. */
  mineTitle: string;
}

const CORE: readonly Feature[] = ['galaxy', 'hangar', 'cards', 'mistakes', 'progress', 'radio', 'notes', 'note-process', 'note-context', 'mixed', 'placement', 'mission', 'route'];
const LANGUAGE_FEATURES: readonly Feature[] = ['phrase-needs', 'notebook-import', 'daily-writing', 'conversation-script', 'translation-script', 'lyrics', 'dictionary'];
const CONCEPT_MODES: readonly Mode[] = ['en-pt-choice', 'pt-en-choice', 'pt-en-type', 'cloze-choice'];

const CASE_MODULE = {
  // Como os outros módulos novos: "ativo" só quando o João aprovar.
  status: 'construcao',
  hidden: true,
  // Como música, livros e trabalho: os cartões são lidos em português.
  speechLang: 'pt-BR',
  target: null,
  greeting: ['Bom dia', 'Boa tarde', 'Boa noite'],
  modes: CONCEPT_MODES,
  features: [...CORE, 'cases', 'explain'],
  mission: 'concept',
  mineTitle: 'Meus cartões',
} as const satisfies Partial<LearningModule>;

export const modules: LearningModule[] = [
  {
    ...ENGLISH,
    name: 'Miller Minute',
    area: 'Inglês',
    emoji: '🇺🇸',
    tagline: 'Conversar com estrangeiros em qualquer lugar',
    status: 'ativo',
    colors: ['#8b5cf6', '#22d3ee'],
    // Chave antiga: não mudar, senão o progresso do inglês se perde.
    storageKey: 'loop-english:v1',
    packs: englishPacks,
    situations,
    scenes,
    stories,
    features: ['galaxy', 'crew', 'hangar', 'cards', 'endurance', 'journal', 'situations', 'scenes', 'stories', 'ear', 'mistakes', 'metro', 'capsule', 'progress', 'radio', 'notes', 'note-process', 'note-context', 'repeat-lines', 'pronunciation', 'mixed', 'placement', 'mission', 'route', 'test-flight', ...LANGUAGE_FEATURES],
    mission: 'language',
    mineTitle: 'Minhas frases',
  },
  {
    id: 'frances',
    name: 'Minute Paris',
    area: 'Francês',
    emoji: '🇫🇷',
    tagline: 'Primeiros passos em francês',
    status: 'construcao',
    colors: ['#3b82f6', '#f43f5e'],
    storageKey: 'miller-hub:frances:v1',
    speechLang: 'fr-FR',
    target: 'francês',
    greeting: ['Bonjour', 'Bon après-midi', 'Bonsoir'],
    modes: null,
    flavor: 'miller',
    packs: [frances1, frances2, frances3, frances4, frances5, frances6],
    situations: travelSituations('fr'),
    stories: travelStories('fr'),
    features: [...CORE, 'ear', 'situations', 'stories', ...LANGUAGE_FEATURES],
    mission: 'language',
    mineTitle: 'Minhas frases',
  },
  {
    id: 'italiano',
    name: 'Minute Roma',
    area: 'Italiano',
    emoji: '🇮🇹',
    tagline: 'Primeiros passos em italiano',
    status: 'construcao',
    colors: ['#22c55e', '#ef4444'],
    storageKey: 'miller-hub:italiano:v1',
    speechLang: 'it-IT',
    target: 'italiano',
    greeting: ['Buongiorno', 'Buon pomeriggio', 'Buonasera'],
    modes: null,
    flavor: 'miller',
    packs: [italiano1, italiano2, italiano3, italiano4, italiano5, italiano6],
    situations: travelSituations('it'),
    stories: travelStories('it'),
    features: [...CORE, 'ear', 'situations', 'stories', ...LANGUAGE_FEATURES],
    mission: 'language',
    mineTitle: 'Minhas frases',
  },
  {
    id: 'musica',
    name: 'Minute Harmonia',
    area: 'Música',
    emoji: '🎼',
    tagline: 'Teoria musical: notas, ritmo, intervalos e acordes',
    status: 'construcao',
    colors: ['#f59e0b', '#a855f7'],
    storageKey: 'miller-hub:musica:v1',
    // Os cartões são lidos em português (voz da ElevenLabs, com a do celular como reserva).
    speechLang: 'pt-BR',
    target: null,
    greeting: ['Bom dia', 'Boa tarde', 'Boa noite'],
    modes: CONCEPT_MODES,
    flavor: 'musica',
    packs: [musica1, musica2],
    features: [...CORE, 'music-ear'],
    mission: 'music',
    mineTitle: 'Meus cartões',
  },
  {
    id: 'livros',
    name: 'Minute Biblioteca',
    area: 'Livros',
    emoji: '📚',
    tagline: 'Ideias de livros sobre poder, persuasão e comunicação',
    status: 'construcao',
    colors: ['#b45309', '#1e3a8a'],
    storageKey: 'miller-hub:livros:v1',
    // Os cartões são lidos em português (voz da ElevenLabs, com a do celular como reserva).
    speechLang: 'pt-BR',
    target: null,
    greeting: ['Bom dia', 'Boa tarde', 'Boa noite'],
    // Leis são frases longas: escolher (nos dois sentidos) em vez de digitar.
    modes: ['en-pt-choice', 'pt-en-choice'],
    flavor: 'livros',
    packs: [leisDoPoder, manualPersuasaoFbi],
    features: [...CORE, 'explain'],
    mission: 'concept',
    mineTitle: 'Meus cartões',
  },
  {
    id: 'trabalho',
    hidden: true,
    name: 'Minute Manual',
    area: 'Trabalho',
    emoji: '🗂️',
    tagline: 'Manuais e documentos do trabalho, em cartões que você cria',
    status: 'construcao',
    colors: ['#0ea5e9', '#64748b'],
    storageKey: 'miller-hub:trabalho:v1',
    // Os cartões são lidos em português (voz da ElevenLabs, com a do celular como reserva).
    speechLang: 'pt-BR',
    target: null,
    greeting: ['Bom dia', 'Boa tarde', 'Boa noite'],
    modes: CONCEPT_MODES,
    flavor: 'trabalho',
    packs: [],
    features: CORE,
    mission: 'work',
    mineTitle: 'Meus cartões',
  },
  {
    ...CASE_MODULE,
    id: 'estrategia',
    name: 'Minute Bússola',
    area: 'Estratégia',
    emoji: '🧭',
    tagline: 'Trace rotas e tome decisões com mapas incompletos',
    colors: ['#164e63', '#0891b2'],
    storageKey: 'miller-hub:estrategia:v1',
    flavor: 'estrategia',
    packs: [estrategia1],
    caseArchive: {
      title: 'Despachos de navegação',
      intro: 'Em Meridiano, o posto de navegação da Alexandria, você recebe missões com mapas incompletos. Escolha qual pista investigar e mude de rota quando a informação mudar.',
      scenarios: estrategiaCasos,
    },
  },
  {
    ...CASE_MODULE,
    id: 'comunicacao',
    name: 'Minute Ágora',
    area: 'Comunicação',
    emoji: '💬',
    tagline: 'Abra canais de diálogo e negocie entre tripulações',
    colors: ['#6d28d9', '#a855f7'],
    storageKey: 'miller-hub:comunicacao:v1',
    flavor: 'comunicacao',
    packs: [comunicacao1],
    caseArchive: {
      title: 'Canal de negociações',
      intro: 'Em Pórtico, tripulações de várias rotas dividem o mesmo porto orbital. Ensaie conversas difíceis para esclarecer erros, negociar prazos e chegar a acordos.',
      scenarios: comunicacaoCasos,
    },
  },
  {
    ...CASE_MODULE,
    id: 'psicologia',
    name: 'Minute Prisma',
    area: 'Psicologia',
    emoji: '🔎',
    tagline: 'Cruze pistas e investigue versões contraditórias',
    colors: ['#92400e', '#d97706'],
    storageKey: 'miller-hub:psicologia:v1',
    flavor: 'psicologia',
    packs: [psicologia1],
    caseArchive: {
      title: 'Arquivos de investigação',
      intro: 'Em Paralaxe, a equipe do observatório compara registros de diferentes postos. Investigue o que aconteceu, teste suas hipóteses e descubra o que as pistas ainda deixam em aberto.',
      scenarios: psicologiaCasos,
    },
  },
];

export function moduleById(id: string): LearningModule | undefined {
  return modules.find((m) => m.id === id);
}
