import { rowsToItems, type Pack, type Row } from '../types';

/**
 * Livros: ideias-chave em cartões, com resumos escritos com as nossas palavras (não é texto do
 * livro). Primeiro livro: As 48 Leis do Poder (Robert Greene), com as 48 leis.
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
  ["Lei 13 · Mostre o ganho de quem ajuda","Ao pedir apoio, aponte um benefício concreto para a outra parte.","frase"],
  ["Lei 14 · Proximidade também revela informação","Greene descreve como conversas aparentemente amistosas podem servir para colher informações.","frase"],
  ["Lei 15 · Entenda a capacidade de reação do rival","Na lógica do autor, uma disputa mal resolvida pode voltar quando o adversário recuperar influência.","frase"],
  ["Lei 16 · Dê espaço para a sua presença ter valor","A exposição constante pode banalizar sua participação. Uma ausência bem dosada pode aumentar a atenção.","frase"],
  ["Lei 17 · Evite se tornar inteiramente previsível","Quando outros conseguem antecipar cada movimento, fica mais fácil agir em cima dele.","frase"],
  ["Lei 18 · Mantenha contato fora da sua bolha","O isolamento corta os sinais que avisam cedo sobre mudanças e ameaças.","frase"],
  ["Lei 19 · Descubra com quem você está lidando","A mesma abordagem pode ser recebida como brincadeira por uma pessoa e afronta por outra.","frase"],
  ["Lei 20 · Mantenha autonomia entre os lados","Compromissos prematuros com uma facção podem tirar sua capacidade de negociar com as demais.","frase"],
  ["Lei 21 · Cuidado com a esperteza que precisa aparecer","Quem se sente mais esperto pode baixar a guarda. Greene alerta para a vantagem de ser subestimado.","frase"],
  ["Lei 22 · Ceder pode comprar tempo","Quando a posição é fraca, recuar pode preservar recursos e abrir espaço para uma oportunidade futura.","frase"],
  ["Lei 23 · Concentre recursos no ponto decisivo","Espalhar esforço por várias frentes pode impedir que qualquer uma avance de verdade.","frase"],
  ["Lei 24 · Leia as regras sociais do ambiente","Na corte descrita por Greene, discrição e tato importam tanto quanto a competência visível.","frase"],
  ["Lei 25 · Escolha a identidade que quer construir","O papel que esperam de você pode ser revisto por ações repetidas e deliberadas.","frase"],
  ["Lei 26 · Considere a responsabilidade por trás da aparência","Greene descreve dirigentes que preservam a imagem deixando o custo de decisões impopulares com outros.","frase"],
  ["Lei 27 · Reconheça o apelo de uma promessa coletiva","Uma visão simples com rituais e pertencimento pode conquistar adesão mesmo quando há pouca evidência.","frase"],
  ["Lei 28 · Aja com decisão quando escolher agir","Uma execução hesitante pode ampliar a resistência. Prepare-se e, ao agir, dê direção clara.","frase"],
  ["Lei 29 · Pense no que acontece depois da vitória","Antes de começar, antecipe as etapas seguintes e defina o que significaria encerrar a ação.","frase"],
  ["Lei 30 · O acabamento esconde parte do esforço","Uma execução fluida pode parecer espontânea mesmo quando dependeu de muita preparação.","frase"],
  ["Lei 31 · Observe quem definiu as alternativas","A pessoa que limita o conjunto de escolhas também influencia o resultado.","frase"],
  ["Lei 32 · Perceba a força das histórias desejadas","Uma promessa alinhada ao que alguém sonha pode atrair mais atenção que uma explicação incômoda.","frase"],
  ["Lei 33 · Entenda o que pesa na decisão alheia","Interesses, receios e necessidades ajudam a explicar por que pessoas diferentes escolhem caminhos diferentes.","frase"],
  ["Lei 34 · Sua postura informa como podem tratá-lo","O modo de pedir, recusar ou negociar sinaliza a consideração que você espera dos outros.","frase"],
  ["Lei 35 · Escolha o momento antes da ação","A mesma proposta pode avançar ou fracassar conforme o momento e a disposição das pessoas.","frase"],
  ["Lei 36 · Retire atenção do que está fora de alcance","Insistir publicamente no que não dá para obter pode aumentar a importância daquilo.","frase"],
  ["Lei 37 · Transforme uma ideia em algo que se possa ver","Símbolos e demonstrações concretas ajudam a tornar uma mensagem lembrável.","frase"],
  ["Lei 38 · Entenda os costumes antes de contrariá-los","Em um grupo, desafiar sinais de pertencimento pode desviar a atenção do argumento que você quer apresentar.","frase"],
  ["Lei 39 · Reconheça quando a irritação distorce decisões","Greene observa que quem reage no calor da provocação tende a expor fraquezas e perder margem de escolha.","frase"],
  ["Lei 40 · Pergunte qual é o custo de uma oferta gratuita","Um favor sem preço anunciado pode trazer obrigações futuras ou dependência.","frase"],
  ["Lei 41 · Construa uma referência própria ao suceder alguém","Repetir a fórmula de um antecessor admirado pode manter você preso à comparação.","frase"],
  ["Lei 42 · Descubra onde a influência está concentrada","O comportamento de um grupo pode mudar quando a pessoa que organiza ou incentiva a ação perde influência.","frase"],
  ["Lei 43 · Entenda as razões que movem as pessoas","Uma adesão duradoura depende de interesses e emoções que façam sentido para quem vai agir.","frase"],
  ["Lei 44 · Use o espelhamento para tornar um padrão visível","Reproduzir o modo de agir de alguém pode revelar uma dinâmica que passava despercebida.","frase"],
  ["Lei 45 · Mude em etapas que as pessoas consigam absorver","Mudanças simultâneas demais podem ameaçar rotinas e criar resistência até a melhorias.","frase"],
  ["Lei 46 · Deixe espaço para mostrar limitações","Uma imagem de perfeição pode alimentar distância e inveja. Imperfeições reconhecíveis ajudam a humanizar.","frase"],
  ["Lei 47 · Defina o ponto de parar depois do êxito","Quando o objetivo foi atingido, estender a ação por empolgação pode colocar o ganho em risco.","frase"],
  ["Lei 48 · Adapte a forma ao que a situação pede","Um plano flexível muda de direção quando o ambiente muda, em vez de defender uma forma a qualquer custo.","frase"],
];

export const leisDoPoder: Pack = {
  id: 'lv48',
  title: 'As 48 Leis do Poder',
  subtitle: 'Robert Greene · leis 1 a 48, em resumos com as nossas palavras',
  kind: 'core',
  items: rowsToItems('lv48', rows),
};

// Jack Schafer e Marvin Karlins. Ensinamentos reescritos e aplicações originais.
// Edição brasileira: https://books.apple.com/br/book/manual-de-persuas%C3%A3o-do-fbi/id988652026
export const manualPersuasaoFbi: Pack = {
  id: 'lvfbi',
  title: 'Manual de Persuasão do FBI',
  subtitle: 'Jack Schafer e Marvin Karlins · vínculo, escuta e comunicação',
  kind: 'standalone',
  items: rowsToItems('lvfbi', [
    ['Fórmula da amizade', 'Quatro fatores favorecem o vínculo: proximidade, frequência, duração e intensidade', 'frase'],
    ['Proximidade', 'Compartilhar um ambiente cria oportunidades de conversar e se conhecer', 'frase'],
    ['Frequência de contato', 'Deixe o convívio crescer com interações breves que podem voltar a acontecer naturalmente', 'frase'],
    ['Duração do contato', 'O tempo que passam juntos dá espaço para a conversa ir além do primeiro cumprimento', 'frase'],
    ['Intensidade da interação', 'Uma atividade que importa para ambos tende a marcar mais do que um encontro automático', 'frase'],
    ['Deixe a pessoa falar de si', 'Pergunte sobre algo que ela valoriza e escute antes de trazer sua própria história', 'frase'],
    ['Declaração empática', 'Alguém diz que refez a tarefa. Reconheça o efeito com “Parece que refazer tudo tomou sua manhã”', 'frase'],
    ['Procure um interesse em comum', 'Use um assunto de interesse mútuo para começar uma conversa que faça sentido para os dois', 'frase'],
    ['Convite pequeno para conversar', 'Num ambiente novo, experimente cumprimentar e deixe a outra pessoa decidir se quer continuar', 'frase'],
    ['Atenção à linguagem corporal', 'Use postura receptiva e espaço confortável para facilitar a aproximação', 'frase'],
    ['Sinais de desconforto', 'Se a pessoa recua ou encurta as respostas, dê espaço e observe o contexto antes de interpretar', 'frase'],
    ['Vínculo ao longo do tempo', 'Volte a um assunto que a pessoa contou, com curiosidade genuína e espaço para ela mudar de tema', 'frase'],
  ]),
};
