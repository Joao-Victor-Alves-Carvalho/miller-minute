export interface CaseChoice {
  label: string;
  next: string;
}

export type CaseNode =
  | { text: string; question: string; choices: readonly CaseChoice[] }
  | { text: string; takeaway: string };

export interface LearningCase {
  id: string;
  title: string;
  subtitle: string;
  start: string;
  nodes: Readonly<Record<string, CaseNode>>;
  reflection: { prompt: string; example: string };
}

export interface CaseArchive {
  title: string;
  intro: string;
  scenarios: readonly LearningCase[];
}

export interface CaseProgress {
  nodeId: string;
  response?: string;
  completed?: boolean;
}

/** Cópias antigas não têm casos. Descarte registros que não possam ser retomados. */
export function normalizeCases(value: unknown): Record<string, CaseProgress> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const entries = Object.entries(value).flatMap(([id, entry]) => {
    if (!entry || typeof entry !== 'object' || typeof entry.nodeId !== 'string') return [];
    // Campos de versões mais novas passam intactos (aqui e nos outros registros).
    const record: CaseProgress = { ...entry, nodeId: entry.nodeId, response: undefined, completed: undefined };
    if (typeof entry.response === 'string') record.response = entry.response;
    if (entry.completed === true) record.completed = true;
    return [[id, record] as const];
  });
  return Object.fromEntries(entries);
}

/** Um roteiro revisado pode retirar uma etapa que existia no progresso salvo. */
export function resumeCase(scenario: LearningCase, saved?: CaseProgress): CaseProgress {
  if (saved && Object.hasOwn(scenario.nodes, saved.nodeId)) return saved;
  return { nodeId: scenario.start };
}
