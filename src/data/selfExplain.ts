/**
 * "Explique com suas palavras": conceitos com referência e pontos essenciais.
 * Tudo escrito com as nossas palavras (nunca trechos dos livros). Cada conceito aponta para um
 * cartão já publicado pelo id (pacote + texto do cartão), então o texto do cartão não pode mudar.
 * `cue` é o nome curto do ponto (vira a frente do cartão); `text` é o ponto explicado.
 */
export interface ExplainPoint {
  cue: string;
  text: string;
}

export interface ExplainConcept {
  /** Id do cartão do conceito (ex.: "est1:custo-de-oportunidade"). */
  itemId: string;
  /** Referência curta, para comparar com a sua explicação. */
  reference: string;
  /** De 2 a 4 pontos essenciais. */
  points: ExplainPoint[];
}

export const EXPLAIN_CONCEPTS: readonly ExplainConcept[] = [
  // Livros
  {
    itemId: 'lv48:lei-5-proteja-sua-reputacao',
    reference: 'Para Greene, a imagem que os outros têm de você chega antes de você e abre ou fecha portas. Por isso ela merece cuidado constante.',
    points: [
      { cue: 'Chega antes de você', text: 'As pessoas decidem como tratar você pelo que ouviram antes de conhecer seu trabalho.' },
      { cue: 'Difícil de recuperar', text: 'Uma reputação manchada custa muito mais para consertar do que para manter.' },
      { cue: 'Defesa ativa', text: 'Vale acompanhar o que dizem e responder cedo a ataques, antes que virem verdade aceita.' },
    ],
  },
  {
    itemId: 'lvfbi:formula-da-amizade',
    reference: 'Os autores resumem o vínculo em quatro fatores que, somados, aproximam duas pessoas ao longo do tempo.',
    points: [
      { cue: 'Proximidade', text: 'Estar no mesmo ambiente cria chances de contato.' },
      { cue: 'Frequência', text: 'Encontros repetidos, mesmo curtos, aumentam a familiaridade.' },
      { cue: 'Duração', text: 'Mais tempo juntos permite a conversa ir além do superficial.' },
      { cue: 'Intensidade', text: 'Interações que importam para os dois marcam mais que encontros automáticos.' },
    ],
  },
  {
    itemId: 'lvfbi:declaracao-empatica',
    reference: 'Uma frase que devolve à pessoa o que ela parece sentir ou viver, sem julgar e sem falar de você.',
    points: [
      { cue: 'Foco no outro', text: 'A frase é sobre a experiência da pessoa, não sobre a sua.' },
      { cue: 'Nomear o efeito', text: 'Descreve o impacto percebido (cansaço, frustração, alívio) com palavras simples.' },
      { cue: 'Sem julgamento', text: 'Não avalia se a pessoa está certa; só mostra que você entendeu.' },
    ],
  },
  // Estratégia
  {
    itemId: 'est1:custo-de-oportunidade',
    reference: 'Escolher algo é abrir mão da melhor alternativa possível com o mesmo tempo, dinheiro ou energia. Esse valor perdido é o custo de oportunidade.',
    points: [
      { cue: 'Recurso limitado', text: 'Só existe porque o recurso usado não pode ir para dois lugares ao mesmo tempo.' },
      { cue: 'Melhor alternativa', text: 'Compara com a melhor opção deixada de lado, não com qualquer opção.' },
      { cue: 'Custo invisível', text: 'Não aparece na conta da escolha feita, por isso costuma ser esquecido.' },
    ],
  },
  {
    itemId: 'est1:decisao-reversivel',
    reference: 'Uma escolha que dá para desfazer sem grande prejuízo. Pode ser tomada mais rápido, porque errar custa pouco.',
    points: [
      { cue: 'Custo de voltar atrás', text: 'O que define é quanto custa desfazer, não o tamanho da decisão.' },
      { cue: 'Decidir mais rápido', text: 'Como errar sai barato, não vale gastar muito tempo analisando.' },
      { cue: 'Aprender testando', text: 'Permite experimentar e corrigir com o que se observa depois.' },
    ],
  },
  {
    itemId: 'est1:gargalo',
    reference: 'A etapa mais lenta de um processo define quanto o processo inteiro entrega. Melhorar as outras etapas pouco adianta.',
    points: [
      { cue: 'Limita o todo', text: 'A capacidade do sistema é a capacidade da etapa mais lenta.' },
      { cue: 'Onde atuar', text: 'Ganho de verdade vem de aliviar essa etapa, não as outras.' },
      { cue: 'Ele muda de lugar', text: 'Resolvido um gargalo, outra etapa passa a ser a mais lenta.' },
    ],
  },
  // Comunicação
  {
    itemId: 'com1:escuta-reflexiva',
    reference: 'Ouvir, resumir com suas palavras o que entendeu e perguntar se é isso mesmo, antes de responder.',
    points: [
      { cue: 'Resumir', text: 'Você repete a ideia central com as suas palavras, não palavra por palavra.' },
      { cue: 'Confirmar', text: 'Termina pedindo que a pessoa corrija ou confirme o resumo.' },
      { cue: 'Antes de responder', text: 'Só depois de entender é que você dá sua opinião ou solução.' },
    ],
  },
  {
    itemId: 'com1:limite-assertivo',
    reference: 'Dizer com clareza o que você pode e o que não pode assumir, sem agredir e sem se desculpar demais, oferecendo um caminho possível.',
    points: [
      { cue: 'Clareza', text: 'O limite é dito de forma direta, sem rodeios que deixem dúvida.' },
      { cue: 'Respeito', text: 'O tom é firme, mas sem atacar a outra pessoa.' },
      { cue: 'Alternativa', text: 'Vem acompanhado de uma condição ou opção que você consegue cumprir.' },
    ],
  },
  {
    itemId: 'com1:compromisso-verificavel',
    reference: 'Um combinado que qualquer um consegue checar depois: o que será feito, por quem e quando volta a conversa.',
    points: [
      { cue: 'Ação concreta', text: 'Diz exatamente o que será feito, não uma intenção vaga.' },
      { cue: 'Responsável', text: 'Tem uma pessoa nomeada para cumprir.' },
      { cue: 'Prazo de retorno', text: 'Marca quando as partes voltam a se falar para conferir.' },
    ],
  },
  // Psicologia
  {
    itemId: 'psi1:vies-de-confirmacao',
    reference: 'A tendência de procurar, notar e lembrar mais o que confirma o que já pensamos, e dar menos peso ao que contradiz.',
    points: [
      { cue: 'Busca seletiva', text: 'Procuramos de preferência as informações que apoiam a ideia inicial.' },
      { cue: 'Peso desigual', text: 'Pistas contrárias são vistas como exceção ou erro, e as favoráveis como prova.' },
      { cue: 'Antídoto', text: 'Ajuda perguntar o que mostraria que a ideia está errada e ir atrás disso.' },
    ],
  },
  {
    itemId: 'psi1:erro-de-atribuicao',
    reference: 'Explicar o comportamento dos outros pela personalidade e esquecer a situação em que estavam.',
    points: [
      { cue: 'Culpa no jeito de ser', text: 'Atribuímos a ação a um traço da pessoa ("ela é descuidada").' },
      { cue: 'Situação esquecida', text: 'Subestimamos pressões do momento, como pressa, regras ou falta de informação.' },
      { cue: 'Conosco é diferente', text: 'Para os próprios erros, costumamos lembrar das circunstâncias.' },
    ],
  },
  {
    itemId: 'psi1:confundimento',
    reference: 'Quando um terceiro fator influencia ao mesmo tempo a suposta causa e o resultado, criando uma relação que parece direta mas não é.',
    points: [
      { cue: 'Terceiro fator', text: 'Existe algo além das duas coisas observadas que afeta as duas.' },
      { cue: 'Relação enganosa', text: 'Faz parecer que uma coisa causa a outra quando talvez não cause.' },
      { cue: 'Como checar', text: 'Comparar casos parecidos em que esse fator está presente e ausente.' },
    ],
  },
];
