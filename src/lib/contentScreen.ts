import { crewChapters } from '../data/crew';
import type { Feature, LearningModule } from '../data/modules';
import { experimentEnabled, type ExperimentId } from './beta';
import type { ContentRef } from './links';
import type { Progress } from './progress';

/** Tela do módulo em que um conteúdo abre. */
export type ContentScreen =
  | { name: 'words'; query?: string }
  | { name: 'note-process'; first?: string }
  | { name: 'phrase-needs'; first?: string }
  | { name: 'lyrics'; open?: string }
  | { name: 'daily-writing' }
  | { name: 'journal' }
  | { name: 'explain'; open?: string }
  | { name: 'story'; id: string; key: number; from: 'stories' | 'crew' }
  | { name: 'chat'; id: string; key: number; from: 'situations' | 'scenes' }
  | { name: 'translation-script'; open?: string }
  | { name: 'cases'; open?: string };

/** null = não há tela para ele agora (recurso desligado em Ajustes ou anotação já tratada). */
export function contentScreen({ kind, id }: ContentRef, title: string, module: LearningModule, progress: Progress, key: number): ContentScreen | null {
  const on = (feature: Feature & ExperimentId) => module.features.includes(feature) && experimentEnabled(feature);
  switch (kind) {
    case 'cartao':
      return { name: 'words', query: title };
    case 'nota': {
      const note = progress.notes?.find((n) => n.id === id);
      if (note?.status !== 'nova') return null;
      const name = note.kind === 'phrase' ? 'phrase-needs' : 'note-process';
      return on(name) ? { name, first: id } : null;
    }
    case 'musica':
      return on('lyrics') ? { name: 'lyrics', open: id } : null;
    case 'escrita':
      if (progress.aiQueue.some((job) => job.id === id)) return module.features.includes('journal') ? { name: 'journal' } : null;
      return on('daily-writing') ? { name: 'daily-writing' } : null;
    case 'conceito':
      return on('explain') ? { name: 'explain', open: id } : null;
    case 'historia':
      return { name: 'story', id, key, from: crewChapters.some((c) => c.id === id) ? 'crew' : 'stories' };
    case 'conversa':
      return { name: 'chat', id, key, from: module.scenes?.some((s) => s.id === id) ? 'scenes' : 'situations' };
    case 'roteiro':
      return on('translation-script') ? { name: 'translation-script', open: id } : null;
    case 'caso':
      return { name: 'cases', open: id };
  }
}
