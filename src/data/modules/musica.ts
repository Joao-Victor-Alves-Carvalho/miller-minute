import { rowsToItems, type Pack, type Row } from '../types';

/**
 * Música: fundamentos de teoria (notas, figuras, intervalos, acordes e termos de partitura).
 * Cartões de conceito: "en" = termo, "pt" = significado curto (cabe numa alternativa).
 */
const rows: Row[] = [
  ['Dó', 'C (cifra)', 'substantivo'],
  ['Ré', 'D (cifra)', 'substantivo'],
  ['Mi', 'E (cifra)', 'substantivo'],
  ['Fá', 'F (cifra)', 'substantivo'],
  ['Sol', 'G (cifra)', 'substantivo'],
  ['Lá', 'A (cifra)', 'substantivo'],
  ['Si', 'B (cifra)', 'substantivo'],
  ['Sustenido (♯)', 'Sobe a nota meio tom', 'substantivo'],
  ['Bemol (♭)', 'Desce a nota meio tom', 'substantivo'],
  ['Bequadro (♮)', 'Cancela sustenido ou bemol', 'substantivo'],
  ['Semitom', 'Menor distância entre duas notas', 'substantivo'],
  ['Tom', 'Dois semitons', 'substantivo'],
  ['Semibreve', 'Figura de 4 tempos', 'substantivo'],
  ['Mínima', 'Figura de 2 tempos', 'substantivo'],
  ['Semínima', 'Figura de 1 tempo', 'substantivo'],
  ['Colcheia', 'Figura de meio tempo', 'substantivo'],
  ['Semicolcheia', 'Figura de um quarto de tempo', 'substantivo'],
  ['Pausa', 'Silêncio com duração marcada', 'substantivo'],
  ['Ponto de aumento', 'Soma metade da duração da figura', 'substantivo'],
  ['Compasso 4/4', 'Quatro tempos de semínima', 'substantivo'],
  ['Compasso 3/4', 'Três tempos (ritmo de valsa)', 'substantivo'],
  ['Pentagrama', 'As 5 linhas onde se escreve a música', 'substantivo'],
  ['Clave de Sol', 'Indica o Sol na 2ª linha', 'substantivo'],
  ['Clave de Fá', 'Indica o Fá na 4ª linha (sons graves)', 'substantivo'],
  ['Escala maior', 'Tom, tom, semitom, tom, tom, tom, semitom', 'substantivo'],
  ['Escala menor natural', 'Tom, semitom, tom, tom, semitom, tom, tom', 'substantivo'],
  ['Terça maior', 'Intervalo de 4 semitons', 'substantivo'],
  ['Terça menor', 'Intervalo de 3 semitons', 'substantivo'],
  ['Quinta justa', 'Intervalo de 7 semitons', 'substantivo'],
  ['Oitava', 'Mesma nota, 12 semitons acima', 'substantivo'],
  ['Acorde maior', 'Tônica + terça maior + quinta justa', 'substantivo'],
  ['Acorde menor', 'Tônica + terça menor + quinta justa', 'substantivo'],
  ['Tônica', 'Nota principal, o "repouso" do tom', 'substantivo'],
  ['Dominante', 'Quinto grau da escala, pede resolução', 'substantivo'],
  ['Andamento', 'Velocidade da música (BPM)', 'substantivo'],
  ['Allegro', 'Rápido e alegre', 'substantivo'],
  ['Adagio', 'Lento', 'substantivo'],
  ['Piano (p)', 'Tocar suave', 'substantivo'],
  ['Forte (f)', 'Tocar forte', 'substantivo'],
  ['Crescendo', 'Aumentar a intensidade aos poucos', 'substantivo'],
  ['Staccato', 'Notas curtas e destacadas', 'substantivo'],
  ['Legato', 'Notas ligadas, sem pausa entre elas', 'substantivo'],
];

export const musica1: Pack = {
  id: 'mu1',
  title: 'Fundamentos',
  subtitle: 'Notas, figuras, intervalos, acordes e termos de partitura',
  kind: 'core',
  items: rowsToItems('mu1', rows),
};
