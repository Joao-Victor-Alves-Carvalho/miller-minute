/**
 * Recursos em teste (beta). Para tirar do app de vez, troque MEMORY_BETA_AVAILABLE para false:
 * a Estação da Memória, os ganchos e as salas de gênero somem de todas as telas, e os dados que o
 * João criou continuam guardados no progresso (voltam se ligar de novo).
 */
export const MEMORY_BETA_AVAILABLE = true;

const KEY = 'alexandria:beta-memoria';

/** Técnicas de memória ligadas? (interruptor do código + escolha do João em Ajustes). */
export function memoryEnabled(): boolean {
  if (!MEMORY_BETA_AVAILABLE) return false;
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setMemoryEnabled(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // ignora
  }
}

export const RADIO_BETA_AVAILABLE = true;
export const MUSIC_EAR_BETA_AVAILABLE = true;
export const REPEAT_LINES_BETA_AVAILABLE = true;

export const NOTES_BETA_AVAILABLE = true;

export const NOTE_PROCESS_BETA_AVAILABLE = true;

export const NOTE_CONTEXT_BETA_AVAILABLE = true;

export const PHRASE_NEEDS_BETA_AVAILABLE = true;

export const NOTEBOOK_IMPORT_BETA_AVAILABLE = true;

export const DAILY_WRITING_BETA_AVAILABLE = true;

export const CONVERSATION_SCRIPT_BETA_AVAILABLE = true;
export const PRONUNCIATION_BETA_AVAILABLE = true;
export const MIXED_BETA_AVAILABLE = true;

export const TRANSLATION_SCRIPT_BETA_AVAILABLE = true;

export const LYRICS_BETA_AVAILABLE = true;

export const DICTIONARY_BETA_AVAILABLE = true;

export const PLACEMENT_BETA_AVAILABLE = true;

export const EXPLAIN_BETA_AVAILABLE = true;

export const MISSION_BETA_AVAILABLE = true;

export const ROUTE_BETA_AVAILABLE = true;

export const TEST_FLIGHT_BETA_AVAILABLE = true;

export const SYNC_BETA_AVAILABLE = true;

export const EXPERIMENTS = [
  {
    id: 'sync',
    available: SYNC_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-sincronizacao',
    label: 'Sincronização entre aparelhos',
    description: 'Junta o progresso do celular e do tablet pelo seu servidor. Precisa do mesmo endereço e código de acesso nos dois aparelhos.',
  },
  {
    id: 'test-flight',
    available: TEST_FLIGHT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-voo-de-teste',
    label: 'Voo de teste',
    description: 'Fale até 2 minutos sem preparo, marque onde travou, repare cada trava e voe de novo no mesmo tema.',
  },
  {
    id: 'route',
    available: ROUTE_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-rota',
    label: 'Rota de 4 semanas',
    description: 'Escolha na central um módulo principal, até dois secundários e um objetivo. A central destaca esses módulos e sugere o próximo passo; as revisões de todos continuam.',
  },
  {
    id: 'mission',
    available: MISSION_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-missao-final',
    label: 'Missão final do planeta',
    description: 'Com 80% de um planeta visto, use o que aprendeu numa missão opcional. Concluir marca o planeta na Galáxia e rende achados no hangar.',
  },
  {
    id: 'explain',
    available: EXPLAIN_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-explique',
    label: 'Explique com suas palavras',
    description: 'Escreva o que lembra de um conceito, compare com os pontos essenciais e transforme o que faltou em cartões.',
  },
  {
    id: 'placement',
    available: PLACEMENT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-nivelamento',
    label: 'Já sei isso? (nivelamento)',
    description: 'Teste os itens novos de um pacote: o que você acertar de primeira vai direto para a revisão, sem gastar o limite do dia.',
  },
  {
    id: 'dictionary',
    available: DICTIONARY_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-dicionario',
    label: 'Dicionário offline',
    description: 'Consulte palavras sem internet e receba sugestões de tradução nas letras de música.',
  },
  {
    id: 'lyrics',
    available: LYRICS_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-letras-de-musica',
    label: 'Letras de música',
    description: 'Cole uma letra, traduza os versos e leve os que marcar para a revisão.',
  },
  {
    id: 'translation-script',
    available: TRANSLATION_SCRIPT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-completar-roteiros',
    label: 'Completar roteiros',
    description: 'Traduza diálogos nos dois sentidos e ouça as falas de referência.',
  },
  {
    id: 'mixed',
    available: MIXED_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-viagem-mista',
    label: 'Viagem mista',
    description: 'Na galeria: revisões de vários módulos numa sequência só, em blocos curtos de cada um.',
  },
  {
    id: 'pronunciation',
    available: PRONUNCIATION_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-pares-pronuncia',
    label: 'Pares de pronúncia',
    description: 'Ouça uma palavra e escolha entre duas parecidas (ship × sheep). Os pares que você erra voltam antes.',
  },
  {
    id: 'conversation-script',
    available: CONVERSATION_SCRIPT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-roteiro-conversa',
    label: 'Preparar roteiro',
    description: 'Ensaie cinco frases úteis antes de conversar, com áudio e opção de repetir em voz alta.',
  },
  {
    id: 'daily-writing',
    available: DAILY_WRITING_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-desafio-escrita',
    label: 'Desafio do dia',
    description: 'Escreva sobre um tema do cotidiano e tente usar o vocabulário que está estudando.',
  },
  {
    id: 'notebook-import',
    available: NOTEBOOK_IMPORT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-colar-caderno',
    label: 'Colar do caderno',
    description: 'Cole frases e traduções em lote, com prévia e verificação de repetições.',
  },
  {
    id: 'phrase-needs',
    available: PHRASE_NEEDS_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-procurar-frases',
    label: 'Frases que preciso dizer',
    description: 'Anote em português o que quis dizer, procure frases parecidas e crie um cartão no idioma que estuda.',
  },
  {
    id: 'note-context',
    available: NOTE_CONTEXT_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-contexto-anotacoes',
    label: 'Contexto e uso real',
    description: 'Relembre a origem de um cartão e registre quando usou o que aprendeu.',
  },
  {
    id: 'note-process',
    available: NOTE_PROCESS_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-processar-anotacoes',
    label: 'Processar anotações',
    description: 'Transforme as anotações da caixa de entrada em cartões da revisão espaçada.',
  },
  {
    id: 'notes',
    available: NOTES_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-anotacoes',
    label: 'Captura de anotações',
    description: 'Anote uma ideia na galeria e guarde no módulo que escolher, mesmo offline.',
  },
  {
    id: 'radio',
    available: RADIO_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-radio',
    label: 'Rádio Miller',
    description: 'Faça revisões com áudio, pausa para lembrar e resposta automática. As falas em português precisam da voz offline do celular.',
  },
  {
    id: 'music-ear',
    available: MUSIC_EAR_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-ouvido-musical',
    label: 'Treino de ouvido',
    description: 'Identifique intervalos e acordes em rodadas de dez. Os sons são gerados no celular e funcionam offline.',
  },
  {
    id: 'repeat-lines',
    available: REPEAT_LINES_BETA_AVAILABLE,
    storageKey: 'alexandria:beta-repetir-falas',
    label: 'Repetir as falas das situações',
    description: 'Ouça a gravação e pratique cada fala. Com o microfone disponível, veja quais palavras o aparelho reconheceu.',
  },
] as const;

export type ExperimentId = (typeof EXPERIMENTS)[number]['id'];

/** Recurso beta nasce LIGADO (com selo "beta"); o João desliga em Ajustes → Recursos em teste. */
export function experimentEnabled(id: ExperimentId): boolean {
  const experiment = EXPERIMENTS.find((option) => option.id === id);
  if (!experiment?.available) return false;
  try {
    return localStorage.getItem(experiment.storageKey) !== 'off';
  } catch {
    return true;
  }
}

export function setExperimentEnabled(id: ExperimentId, on: boolean): void {
  const experiment = EXPERIMENTS.find((option) => option.id === id);
  if (!experiment?.available) return;
  try {
    localStorage.setItem(experiment.storageKey, on ? 'on' : 'off');
  } catch {
    // O navegador pode bloquear armazenamento.
  }
}
