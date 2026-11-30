import { rowsToItems, type Pack, type Row } from '../types';

/**
 * Livros: ideias-chave em cartões, com resumos escritos com as nossas palavras (não é texto do
 * livro). Primeiro livro: As 48 Leis do Poder (Robert Greene), começando pelas 12 primeiras leis.
 * "en" = a lei (número + ideia curta), "pt" = o conceito em uma frase.
 */
const rows: Row[] = [
  ['Lei 1 · Não ofusque quem está acima', 'Deixe quem manda se sentir superior', 'frase'],
  ['Lei 2 · Cuidado com amigos, use rivais', 'Amigos invejam; ex-rivais provam lealdade', 'frase'],
  ['Lei 3 · Esconda suas intenções', 'Quem não sabe seu plano não se defende', 'frase'],
  ['Lei 4 · Fale menos do que o necessário', 'Quanto mais fala, mais comum parece', 'frase'],
  ['Lei 5 · Proteja sua reputação', 'A reputação é a base do poder', 'frase'],
  ['Lei 6 · Chame atenção a qualquer custo', 'Quem não é visto é esquecido', 'frase'],
  ['Lei 7 · Faça os outros trabalharem por você', 'Use o esforço alheio e fique com o crédito', 'frase'],
  ['Lei 8 · Faça os outros virem até você', 'Quem atrai o outro controla o jogo', 'frase'],
  ['Lei 9 · Vença por ações, não por discussões', 'Mostrar convence mais que argumentar', 'frase'],
  ['Lei 10 · Afaste-se dos infelizes e azarados', 'O desânimo dos outros é contagioso', 'frase'],
  ['Lei 11 · Mantenha os outros dependentes', 'Seja necessário para não ser descartado', 'frase'],
  ['Lei 12 · Desarme com honestidade seletiva', 'Um gesto sincero abaixa as defesas', 'frase'],
];

export const leisDoPoder: Pack = {
  id: 'lv48',
  title: 'As 48 Leis do Poder',
  subtitle: 'Robert Greene · leis 1 a 12, em resumos com as nossas palavras',
  kind: 'core',
  items: rowsToItems('lv48', rows),
};
