import type { PhrasePair } from '../lib/phraseText';
import type { VoiceKey } from '../lib/voiceKeys';

export const scriptRoles = [
  { id: 'intro', title: 'Apresentar-se' },
  { id: 'work', title: 'Falar do trabalho' },
  { id: 'question', title: 'Fazer uma pergunta' },
  { id: 'repeat', title: 'Pedir para repetir' },
  { id: 'close', title: 'Encerrar a conversa' },
] as const;

export type ScriptRole = (typeof scriptRoles)[number]['id'];
export type StartingScript = Record<ScriptRole, PhrasePair>;

const translations: Record<ScriptRole, string> = {
  intro: 'Olá, sou do Brasil. Prazer em conhecer você.',
  work: 'Trabalho com projetos digitais.',
  question: 'Como você começou nessa área?',
  repeat: 'Você poderia repetir um pouco mais devagar?',
  close: 'Obrigado pelo seu tempo. Foi um prazer conversar com você.',
};

function withTranslations(lines: Record<ScriptRole, string>): StartingScript {
  return {
    intro: { en: lines.intro, pt: translations.intro },
    work: { en: lines.work, pt: translations.work },
    question: { en: lines.question, pt: translations.question },
    repeat: { en: lines.repeat, pt: translations.repeat },
    close: { en: lines.close, pt: translations.close },
  };
}

export const startingScripts: Partial<Record<VoiceKey, StartingScript>> = {
  en: withTranslations({
    intro: 'Hello, I’m from Brazil. Nice to meet you.',
    work: 'I work on digital projects.',
    question: 'How did you get started in this field?',
    repeat: 'Could you say that again a little more slowly?',
    close: 'Thanks for your time. It was nice talking to you.',
  }),
  fr: withTranslations({
    intro: 'Bonjour, je viens du Brésil. Enchanté de vous rencontrer.',
    work: 'Je travaille sur des projets numériques.',
    question: 'Comment avez-vous débuté dans ce domaine ?',
    repeat: 'Pourriez-vous répéter un peu plus lentement ?',
    close: 'Merci d’avoir pris le temps. Ça m’a fait plaisir de parler avec vous.',
  }),
  it: withTranslations({
    intro: 'Buongiorno, vengo dal Brasile. Piacere di conoscerla.',
    work: 'Lavoro a progetti digitali.',
    question: 'Come ha iniziato a lavorare in questo settore?',
    repeat: 'Potrebbe ripeterlo un po’ più lentamente?',
    close: 'Grazie per il suo tempo. È stato un piacere parlare con lei.',
  }),
};
