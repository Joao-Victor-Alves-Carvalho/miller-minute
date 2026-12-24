import type { FlavorId } from './flavor';
import type { HomeGroupId } from './homeGroups';
import type { Mode } from './modes';

/**
 * Disciplina ativa. O motor de aprendizado (repetição espaçada, formatos, viagens, galáxia,
 * hangar) é o mesmo para todos os módulos; aqui ficam só as diferenças de cada disciplina:
 * idioma da voz, como as perguntas chamam a resposta e quais formatos fazem sentido.
 */
export interface Subject {
  id: string;
  /** Idioma da voz e do microfone (BCP 47). null = disciplina de conceitos, sem áudio. */
  speechLang: string | null;
  /** Nome do idioma nas perguntas ("inglês"). null = conceitos ("o termo"). */
  target: string | null;
  /** Saudação de manhã, de tarde e de noite. */
  greeting: readonly [string, string, string];
  /** Formatos permitidos (null = todos). */
  modes: readonly Mode[] | null;
  /** Tema das curiosidades (tempo de estudo, pouso, medalhas de tempo). */
  flavor: FlavorId;
}

export const ENGLISH: Subject = {
  id: 'ingles',
  speechLang: 'en-US',
  target: 'inglês',
  greeting: ['Good morning', 'Good afternoon', 'Good evening'],
  modes: null,
  flavor: 'miller',
};

let current: Subject = ENGLISH;

export function subject(): Subject {
  return current;
}

export function setSubject(next: Subject): void {
  current = next;
}

export function greetingFor(hour: number, s: Subject = current): string {
  return s.greeting[hour < 12 ? 0 : hour < 18 ? 1 : 2];
}

/** Texto curto de cada formato ("Como se diz em francês?"). */
export function labelFor(mode: Mode, s: Subject = current): string {
  const t = s.target;
  switch (mode) {
    case 'en-pt-choice':
      return t ? 'O que significa?' : 'Qual é o significado?';
    case 'pt-en-choice':
      return t ? `Como se diz em ${t}?` : 'Qual é o termo?';
    case 'pt-en-type':
      return t ? `Escreva em ${t}` : 'Escreva o termo';
    case 'listen-choice':
      return 'Ouça e escolha o significado';
    case 'cloze-choice':
      return 'Complete a frase';
    case 'speak':
      return t ? `Fale em ${t}` : 'Fale a resposta';
    case 'listen-type':
      return t ? `Ouça e escreva em ${t}` : 'Ouça e escreva';
    case 'build':
      return t ? `Monte a frase em ${t}` : 'Monte a frase';
    case 'spot-error':
      return 'Ache a palavra errada';
    case 'translate':
      return 'Traduza a frase';
  }
}

/** " em inglês" (ou nada, em conceitos), para textos de ajuda. */
export function inTarget(s: Subject = current): string {
  return s.target ? ` em ${s.target}` : '';
}

/** Troca um formato que a disciplina não usa por um parecido que ela usa. */
export function allowedMode(mode: Mode, box: number, s: Subject = current): Mode {
  const allowed = s.modes;
  if (!allowed || allowed.includes(mode)) return mode;
  const prefs: Mode[] =
    box <= 1 ? ['en-pt-choice', 'pt-en-choice'] : box <= 3 ? ['pt-en-choice', 'en-pt-choice'] : ['pt-en-type', 'pt-en-choice', 'en-pt-choice'];
  return prefs.find((m) => allowed.includes(m)) ?? allowed[0] ?? 'en-pt-choice';
}

/** Nome dos grupos da tela inicial (nos idiomas, falar; nos conceitos, aplicar). */
export function groupTitle(id: HomeGroupId, s: Subject = current): string {
  if (id === 'speak') return s.target ? 'Falar' : 'Aplicar';
  if (id === 'input') return s.target ? 'Ouvir e ler' : 'Ouvir';
  if (id === 'phrases') return s.target ? 'Frases e escrita' : 'Cartões';
  return 'Explorar';
}

/** Nome no seletor de direção dos roteiros, em maiúscula inicial. */
export function translationTarget(s: Subject = current): string {
  const target = s.target ?? 'idioma do módulo';
  return target.charAt(0).toUpperCase() + target.slice(1);
}
