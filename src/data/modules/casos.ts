import type { CaseNode, LearningCase } from '../../lib/cases';
import { rowsToItems, type Pack } from '../types';

type Etapa = {
  escolha: string;
  pista: string;
  pergunta: string;
  finais: readonly [escolha: string, consequência: string, princípio: string][];
};

/** Cada escolha inicial revela uma pista própria e leva a uma segunda decisão. */
function caso(
  id: string,
  title: string,
  subtitle: string,
  abertura: string,
  pergunta: string,
  etapas: readonly Etapa[],
  prompt: string,
  example: string,
): LearningCase {
  const nodes: Record<string, CaseNode> = {};
  nodes.inicio = {
    text: abertura,
    question: pergunta,
    choices: etapas.map(({ escolha }, i) => ({ label: escolha, next: `pista-${i}` })),
  };
  for (const [i, etapa] of etapas.entries()) {
    const pistaId = `pista-${i}`;
    nodes[pistaId] = {
      text: etapa.pista,
      question: etapa.pergunta,
      choices: etapa.finais.map(([label], j) => ({ label, next: `${pistaId}-fim-${j}` })),
    };
    for (const [j, [, text, takeaway]] of etapa.finais.entries()) {
      nodes[`${pistaId}-fim-${j}`] = { text, takeaway };
    }
  }
  return { id, title, subtitle, start: 'inicio', nodes, reflection: { prompt, example } };
}

export const estrategiaCasos: LearningCase[] = [
  caso(
    'relatorio-duplicado', 'O relatório duplicado', 'Decidir com informação incompleta',
    'Em Meridiano, uma colega recebeu duas cópias do relatório enviado pela sua automação. A próxima execução está marcada para daqui a dois minutos. Você ainda só tem esse relato.',
    'Qual é seu primeiro passo?',
    [
      {
        escolha: 'Pausar o próximo envio e conferir o histórico',
        pista: 'A pausa evita novo disparo, mas uma pessoa precisa do relatório em cinco minutos. O histórico mostra que só o envio para o grupo de teste foi duplicado.',
        pergunta: 'Como você atende a pessoa enquanto resolve a falha?',
        finais: [
          ['Enviar uma cópia manual e manter a pausa', 'A pessoa recebe o relatório a tempo. O envio automático fica suspenso até um teste confirmar a correção.', 'Conter o risco com uma ação reversível dá tempo para investigar. Combine quando vai retomar.'],
          ['Religar os envios para todos imediatamente', 'O relatório chega a tempo, mas a regra que duplica o envio no grupo de teste continua ativa.', 'Identificar onde o erro aconteceu ajuda a limitar o problema. Ainda falta verificar se ele vai se repetir.'],
        ],
      },
      {
        escolha: 'Conferir primeiro o histórico sem pausar',
        pista: 'Você encontra duas execuções seguidas. A segunda veio de uma tentativa automática após uma resposta lenta. Faltam 30 segundos para o próximo envio.',
        pergunta: 'O que muda com essa informação?',
        finais: [
          ['Pausar e reproduzir a tentativa em teste', 'Você impede o próximo disparo e testa a hipótese sem enviar outro relatório real.', 'A pista mudou a urgência. Atualize a decisão quando o custo de esperar aumenta.'],
          ['Esperar o envio para ver se duplica novamente', 'O novo envio também gera duas cópias. Agora mais pessoas são afetadas, embora você tenha confirmação.', 'Confirmação tem valor, mas há um custo quando o teste atinge usuários reais. Um teste isolado responde à mesma pergunta.'],
        ],
      },
    ],
    'Explique em duas frases o que você diria à equipe: um fato confirmado e o próximo passo.',
    'Confirmamos duas execuções para o grupo de teste. Vou pausar o próximo envio e testar a repetição em ambiente isolado antes de reativar.',
  ),
  caso(
    'fila-de-pedidos', 'A fila continua crescendo', 'Investigar o gargalo antes de agir',
    'Na central de suprimentos de Meridiano, sua equipe recebe 24 pedidos por dia e conclui 18. Um colega sugere que todos trabalhem mais uma hora. Outro quer automatizar o cadastro.',
    'O que você observa primeiro?',
    [
      {
        escolha: 'Medir quanto tempo os pedidos ficam parados em cada etapa',
        pista: 'A revisão final acumula 14 pedidos por dia. O cadastro costuma terminar cedo e quase nunca tem fila.',
        pergunta: 'Qual teste cabe numa semana?',
        finais: [
          ['Transferir apoio para a revisão e medir as conclusões', 'A revisão conclui mais pedidos. Você consegue comparar o resultado diário com os 18 anteriores.', 'Meça a capacidade da etapa que limita a saída do sistema.'],
          ['Automatizar primeiro a entrada de pedidos', 'O cadastro fica mais rápido e mais pedidos chegam cedo à revisão. A fila final aumenta.', 'Ganhar velocidade numa etapa pode apenas deslocar a espera. Acompanhe o resultado final.'],
        ],
      },
      {
        escolha: 'Separar os pedidos devolvidos dos pedidos novos',
        pista: 'Um terço dos pedidos precisa voltar por falta do mesmo campo obrigatório. É trabalho de cadastro e revisão feito duas vezes.',
        pergunta: 'Que intervenção você experimenta?',
        finais: [
          ['Testar a validação do campo na entrada', 'A devolução por esse motivo cai na semana de teste. A revisão ganha tempo para pedidos novos.', 'Reduzir retrabalho pode devolver capacidade sem aumentar as horas da equipe.'],
          ['Absorver as devoluções com uma hora extra', 'A fila diminui no primeiro dia, mas as novas devoluções continuam chegando.', 'Horas extras podem aliviar um pico. Separe esse efeito do custo recorrente de refazer o trabalho.'],
        ],
      },
    ],
    'Que dois números você acompanharia para avaliar se o teste funcionou?',
    'Eu compararia os pedidos concluídos por dia e a quantidade de devoluções, usando a semana anterior como referência.',
  ),
  caso(
    'dois-projetos', 'Dois projetos, uma semana', 'Custo de oportunidade e testes reversíveis',
    'Antes da próxima partida de Meridiano, você tem seis horas livres. Pode testar uma integração para o posto ou ensaiar uma cena para a noite de histórias da tripulação. Os dois caminhos parecem promissores.',
    'Que incerteza você quer esclarecer primeiro?',
    [
      {
        escolha: 'Se a integração poupa tempo numa tarefa frequente',
        pista: 'A tarefa ocorre toda semana. Você descobre que parte da integração pode ser simulada com dados de exemplo em uma hora.',
        pergunta: 'Como usar o restante do tempo?',
        finais: [
          ['Comparar o fluxo manual com a simulação antes de decidir', 'O teste mostra que metade do tempo é gasta conferindo exceções, etapa que a integração ainda não resolve.', 'Um teste pequeno pode corrigir a estimativa de valor antes de você comprar o custo inteiro.'],
          ['Dedicar as seis horas à integração completa', 'A integração funciona no caminho comum, mas faltou tempo para verificar as exceções que mais atrasam o trabalho.', 'Comprometer toda a semana reduz suas alternativas. Defina antes qual resultado justificaria continuar.'],
        ],
      },
      {
        escolha: 'Se a cena transmite a tensão que você imaginou',
        pista: 'Você consegue mostrar uma versão curta a uma pessoa sem desenhar o capítulo inteiro.',
        pergunta: 'Que tipo de retorno você busca?',
        finais: [
          ['Pedir que a pessoa reconte o conflito sem ouvir sua intenção', 'Ela identifica o conflito central, mas atribui ao personagem uma motivação diferente da planejada.', 'Peça uma observação que possa contrariar sua hipótese. Isso torna o teste informativo.'],
          ['Explicar o efeito desejado e perguntar se ela gostou', 'A pessoa elogia a ideia. Você ainda não sabe se a cena comunica o que pretende por conta própria.', 'Uma resposta encorajadora tem valor, mas responde a uma pergunta diferente de “o conflito ficou claro?”.'],
        ],
      },
    ],
    'Escolha um teste de até uma hora para um projeto seu e escreva qual resultado mudaria sua próxima ação.',
    'Vou testar um fluxo com cinco exemplos fictícios. Se as duas exceções mais frequentes ainda exigirem o mesmo trabalho manual, vou atacar a conferência primeiro.',
  ),
  caso(
    "janela-maint", "A janela de vinte minutos", "Planejar uma recuperação reversível",
    "Em Meridiano, a equipe tem vinte minutos para testar um painel novo. O painel atual abre todos os mapas, mas demora.",
    "O que você verifica primeiro?",
    [
      {
        escolha: "Quanto tempo leva para voltar à versão anterior",
        pista: "A volta leva quatro minutos. Ainda há margem para testar.",
        pergunta: "Que limite você combina?",
        finais: [
          ["Voltar se um mapa falhar ou restarem seis minutos","Um mapa falha e o painel anterior volta a tempo.","Um critério de parada reserva tempo para a reversão."],
          ["Corrigir falhas até o último minuto","O último mapa falha. Já não dá tempo de restaurar o painel.","Uma saída só ajuda se ainda puder ser executada."],
        ],
      },
      {
        escolha: "Quanto custa esperar pela próxima parada",
        pista: "O painel atual demora vinte segundos a mais por mapa. Amanhã há uma parada longa.",
        pergunta: "Como você usa esse dado?",
        finais: [
          ["Testar numa cópia e adiar a troca","A equipe encontra um mapa incompatível sem afetar a partida.","Compare o custo de adiar ao de uma falha em uso."],
          ["Atualizar todos os painéis agora","Só alguns painéis conseguem abrir o mapa antigo.","Um teste limitado preserva opções quando o resultado é incerto."],
        ],
      },
    ],
    "Que sinal faria você interromper uma mudança com uma janela curta?",
    "Se o mapa de teste falhar ou restarem seis minutos, volto ao painel anterior.",
  ),
  caso(
    "previsao-de-atraso", "Duas previsões para a mesma rota", "Estimar com dados e revisar a previsão",
    "Duas equipes de Meridiano discordam sobre a chegada de uma carga. Uma prevê um dia. A outra prevê uma semana por causa do vento.",
    "Que informação você pede?",
    [
      {
        escolha: "Dados de rotas semelhantes",
        pista: "Sete das últimas dez rotas com vento parecido chegaram em até dois dias. Três atrasaram mais de quatro.",
        pergunta: "O que você informa ao posto?",
        finais: [
          ["Previsão com margem e horário de atualização","O posto prepara a escala provável e tem um plano para um atraso maior.","Dados anteriores ajudam a comunicar incerteza."],
          ["Promessa de chegada em dois dias","Um novo alerta obriga o posto a refazer a escala.","Uma frequência histórica deixa casos fora do padrão."],
        ],
      },
      {
        escolha: "O que cada equipe esperaria ver se estivesse certa",
        pista: "A equipe que prevê atraso espera um fechamento do corredor. O boletim sai em uma hora.",
        pergunta: "Como você usa a informação?",
        finais: [
          ["Prepare a rota padrão e revise após o boletim","O corredor segue aberto. A equipe confirma as preparações.","Uma verificação que distingue previsões torna o desacordo produtivo."],
          ["Espere sem combinar nenhuma ação","Mesmo com a rota aberta, a carga perde uma hora de preparação.","Defina o que já pode ser feito enquanto espera."],
        ],
      },
    ],
    "Escreva uma previsão com um sinal que faria você revê-la.",
    "Pelos trajetos recentes, a carga provavelmente chega em até dois dias. Se o corredor fechar, refaço a previsão.",
  ),
];

export const comunicacaoCasos: LearningCase[] = [
  caso(
    'cinco-minutos', 'A conversa de cinco minutos', 'Explicar um erro e propor um próximo passo',
    'No cais de Pórtico, seu gestor pergunta por que uma planilha antiga foi usada numa entrega. Você aprovou o envio, mas ainda está verificando como a versão antiga chegou à pasta. Ele tem cinco minutos.',
    'Como você abre a conversa?',
    [
      {
        escolha: 'Começar pelo impacto e pelo reparo em andamento',
        pista: 'Ele entende o que foi afetado e pergunta quem colocou o arquivo na pasta.',
        pergunta: 'Como você delimita o que sabe?',
        finais: [
          ['Dizer o que você aprovou e o que ainda está verificando', 'Ele consegue comunicar o impacto sem atribuir a causa antes da hora. Vocês combinam um retorno.', 'Assuma sua parte com precisão e dê um prazo para esclarecer o restante.'],
          ['Atribuir o erro a quem costuma atualizar a pasta', 'Ele leva essa versão adiante. Depois vocês descobrem que o arquivo veio de um processo automático.', 'Se você preenche uma lacuna com uma suposição, a equipe pode agir sobre uma causa errada.'],
        ],
      },
      {
        escolha: 'Perguntar qual decisão ele precisa tomar agora',
        pista: 'Ele precisa saber se avisa o cliente imediatamente ou se pode esperar pela correção.',
        pergunta: 'Que informação você oferece?',
        finais: [
          ['Delimitar o impacto confirmado e indicar quando vai atualizar', 'Ele decide avisar o cliente com uma descrição curta e promete um horário de retorno.', 'Perguntar pela decisão ajuda a escolher o nível de detalhe adequado.'],
          ['Contar toda a sequência desde a manhã', 'Ele entende o histórico, mas a conversa termina antes de vocês combinarem o aviso.', 'A cronologia pode ser útil depois. Sob tempo curto, destaque primeiro o que muda a decisão.'],
        ],
      },
    ],
    'Escreva uma abertura com impacto, sua responsabilidade e horário de retorno.',
    'A entrega usou uma versão antiga e duas linhas precisam de correção. Eu aprovei o envio. Vou conferir a origem do arquivo e te atualizo às 15h.',
  ),
  caso(
    'proposta-com-resistencia', 'A proposta que encontrou resistência', 'Fazer perguntas e construir um teste em conjunto',
    'Na mesa de operações de Pórtico, você propõe automatizar a triagem dos pedidos de atracação. Uma colega responde: “Isso vai sobrar para mim quando der errado”. O grupo espera sua reação.',
    'Qual é sua primeira fala?',
    [
      {
        escolha: 'Perguntar qual exceção mais preocupa',
        pista: 'Ela explica que pedidos incompletos já geram muitas mensagens e teme receber ainda mais.',
        pergunta: 'Como você ajusta a proposta?',
        finais: [
          ['Propor um piloto com exceções tratadas por você', 'Ela aceita participar e ajuda a definir quais pedidos devem ficar fora do teste.', 'Descobrir a objeção concreta permite desenhar um piloto com responsabilidades claras.'],
          ['Prometer que a automação vai resolver todas as exceções', 'Ela pergunta por exemplos que ainda não foram testados. A discussão volta à confiança na promessa.', 'Uma promessa ampla perde credibilidade quando o risco ainda não foi medido.'],
        ],
      },
      {
        escolha: 'Resumir a preocupação e pedir confirmação',
        pista: 'Ela confirma que não é contra a ideia. Quer saber quem recebe um pedido que a regra não consegue classificar.',
        pergunta: 'Como deixar isso verificável?',
        finais: [
          ['Combinar uma regra de encaminhamento e um critério para parar', 'O grupo aprova testar com poucos pedidos e revisar o volume de exceções no fim da semana.', 'Escuta ativa pode terminar em um acordo que o grupo consegue avaliar.'],
          ['Dizer que a equipe decide quando aparecer a primeira exceção', 'O teste ainda parece interessante, mas a colega continua sem saber qual carga vai receber.', 'Adiar uma decisão pode ajudar, desde que haja um responsável e um limite para o risco durante o teste.'],
        ],
      },
    ],
    'Formule uma pergunta aberta que transforme resistência genérica em requisito para um piloto.',
    'Em que tipo de pedido você acha que a regra falharia com mais frequência, e quem deveria receber esse pedido durante o teste?',
  ),
  caso(
    'prazo-e-limite', 'Um pedido para hoje', 'Negociar prioridade sem assumir tudo',
    'Em Pórtico, uma colega pede um relatório para a reunião das tripulações. Você pode fazer um resumo em 30 minutos, mas a versão completa atrasaria outra entrega já combinada.',
    'Como você responde primeiro?',
    [
      {
        escolha: 'Perguntar para qual decisão ela precisa do relatório',
        pista: 'Ela só precisa de dois números para uma reunião no fim da tarde.',
        pergunta: 'Qual compromisso você pode assumir?',
        finais: [
          ['Oferecer os dois números hoje e a análise completa amanhã', 'Ela consegue preparar a reunião, e você preserva a outra entrega.', 'Perguntar pela finalidade ajuda a negociar o menor compromisso que atende à necessidade.'],
          ['Aceitar a versão completa para hoje', 'Ela agradece, mas você perde o prazo da outra entrega por trabalho que não era necessário para a reunião.', 'Aceitar mais do que foi necessário tem custo para os compromissos já feitos.'],
        ],
      },
      {
        escolha: 'Expor o conflito de prazo e oferecer uma versão reduzida',
        pista: 'Ela explica que talvez precise da análise completa se houver uma mudança na pauta.',
        pergunta: 'Como combinar essa possibilidade?',
        finais: [
          ['Combinar um horário para confirmar e quem decide a prioridade', 'Vocês mantêm o resumo encaminhado e sabem quando discutir a troca de prazo, se for preciso.', 'Um limite claro inclui condição, próximo passo e quem pode mudar a prioridade.'],
          ['Deixar a decisão para a hora da reunião', 'A pauta muda tarde e já não sobra tempo para produzir o relatório completo.', 'Quando a opção leva tempo para ser preparada, combine um ponto de decisão antes do prazo final.'],
        ],
      },
    ],
    'Escreva uma resposta que reconheça o pedido, indique seu limite e ofereça uma alternativa.',
    'Consigo te entregar os números principais hoje. A análise completa conflita com uma entrega combinada. Se ela for indispensável para a reunião, podemos decidir juntos a prioridade até as 14h.',
  ),
  caso(
    "passagem-de-turno", "Dois horários na passagem de turno", "Confirmar entendimento",
    "Em Pórtico, o turno que sai anotou um horário de atracação. O turno que entra entendeu outro.",
    "Como você começa?",
    [
      {
        escolha: "Peça os horários e as fontes",
        pista: "Um turno leu a mensagem da manhã e o outro ouviu uma atualização à tarde.",
        pergunta: "Como fecha a passagem?",
        finais: [
          ["Diga o horário atual e peça que a equipe o repita junto com o cais","Na repetição aparece uma diferença de cinco minutos, corrigida na hora.","A confirmação de volta revela divergências antes da ação."],
          ["Presuma que ficou claro após descobrir a fonte","O novo turno usa o horário certo, mas espera no cais errado.","Acordo sobre uma parte pode esconder dúvida sobre as demais."],
        ],
      },
      {
        escolha: "Proponha conferir o registro juntos",
        pista: "O registro confirma a atualização, mas ainda falta saber quem avisa as naves.",
        pergunta: "Qual é o próximo passo?",
        finais: [
          ["Defina responsável e onde registrar o aviso","Os dois turnos podem conferir se o aviso foi enviado.","Um acordo verificável tem ação, responsável e registro."],
          ["Deixe o registro no canal e espere","Cada turno acha que o outro vai avisar as naves.","Uma ação compartilhada pode ficar sem dono."],
        ],
      },
    ],
    "Formule uma passagem de turno que inclua horário, responsável e checagem.",
    "Atracação às 16h10 no cais três. Joana avisa as naves. Pode repetir horário e cais antes de transmitir?",
  ),
  caso(
    "mensagem-de-duas-palavras", "Uma mensagem de duas palavras", "Esclarecer intenção e escopo",
    "Você propõe um teste para Pórtico e recebe apenas “tá bom”. Você lê a mensagem como irritação, mas precisa saber se o teste pode começar.",
    "O que você responde?",
    [
      {
        escolha: "Pergunte se o teste está aprovado ou precisa de ajuste",
        pista: "A colega estava com pressa e aprovou o teste com uma nave.",
        pergunta: "O que você faz com esse limite?",
        finais: [
          ["Confirme o escopo e combine quando rever","O teste começa com uma nave e fica agendada uma avaliação.","Perguntar pela ação resolve a ambiguidade sem presumir a intenção."],
          ["Estenda o teste a toda a frota","A segunda nave chega antes de o procedimento estar preparado.","Confirme o alcance de uma autorização breve."],
        ],
      },
      {
        escolha: "Peça uma conversa curta",
        pista: "A colega diz que ainda tem uma dúvida sobre o prazo.",
        pergunta: "Como você termina a conversa?",
        finais: [
          ["Resuma a dúvida e diga quando retorna","Ela confirma seu entendimento e sabe quando haverá resposta.","Escuta reflexiva permite corrigir o que ficou ambíguo."],
          ["Discuta o tom e adie a pergunta sobre prazo","A equipe ainda não sabe quando começar.","Separe o efeito da mensagem da decisão operacional."],
        ],
      },
    ],
    "Escreva uma pergunta que esclareça o escopo sem atribuir uma intenção.",
    "Você está aprovando o teste com uma nave agora ou quer que eu ajuste algo antes de começar?",
  ),
];

export const psicologiaCasos: LearningCase[] = [
  caso(
    'silencio-na-reuniao', 'O silêncio na reunião', 'Comparar interpretações de um mesmo comportamento',
    'Numa reunião em Paralaxe, após ouvir uma objeção, Nina fica em silêncio e olha para o notebook. Um colega diz que ela se irritou. Outro diz que ela estava procurando um dado.',
    'Que informação você procura?',
    [
      {
        escolha: 'Perguntar à Nina o que ela estava considerando',
        pista: 'Nina diz que estava conferindo os números, mas também se sentiu interrompida. As duas coisas ocorreram na mesma reunião.',
        pergunta: 'Qual conclusão a resposta sustenta?',
        finais: [
          ['Registrar os dois fatores relatados por Nina', 'A explicação preserva tanto o que ela estava fazendo quanto o incômodo que relatou.', 'Comportamentos podem ter mais de uma causa. Identifique a fonte de cada informação.'],
          ['Concluir que ela reage mal a críticas em geral', 'A conclusão alcança outros momentos que ninguém investigou.', 'Um episódio oferece pouca base para afirmar um padrão pessoal.'],
        ],
      },
      {
        escolha: 'Conferir o que aconteceu logo depois',
        pista: 'A ata mostra que Nina voltou à conversa com um dado novo. Porém, a ata não registra como ela se sentiu.',
        pergunta: 'O que você pode afirmar com segurança?',
        finais: [
          ['Ela trouxe um dado depois do silêncio', 'Você comunica a observação e mantém abertas as interpretações sobre o sentimento.', 'Separe o comportamento observado da interpretação sobre o estado interno.'],
          ['Ela estava calma, pois conseguiu trazer o dado', 'A informação sobre o dado é sólida, mas não mostra qual era a emoção dela.', 'A mesma ação pode acontecer com emoções diferentes. Procure evidência independente.'],
        ],
      },
    ],
    'Que pergunta faria sobre o episódio sem sugerir qual emoção Nina sentiu?',
    'O que você estava tentando esclarecer quando a conversa parou naquele ponto?',
  ),
  caso(
    'arquivo-da-biblioteca', 'O arquivo da biblioteca', 'Buscar evidência que possa contrariar a hipótese',
    'A biblioteca do observatório de Paralaxe perdeu um arquivo digital após a chegada de uma estagiária. Um voluntário lembra que ela usou o computador naquela tarde e suspeita que o apagou.',
    'Qual pista você pede primeiro?',
    [
      {
        escolha: 'Conferir o horário da última sincronização',
        pista: 'A sincronização falhou duas horas antes do turno da estagiária. Isso pode explicar por que o arquivo não aparece.',
        pergunta: 'Como você fecha o relato inicial?',
        finais: [
          ['Registrar a falha e procurar a cópia local', 'Uma cópia ainda está no computador principal e é recuperada.', 'Procure uma pista que diferencie as explicações rivais.'],
          ['Presumir que ela causou a falha remotamente', 'A equipe passa tempo tentando provar uma hipótese sem evidência nova.', 'Quando um fato contraria sua hipótese, procure uma explicação testável antes de ampliá-la.'],
        ],
      },
      {
        escolha: 'Perguntar quem mais viu o computador naquele dia',
        pista: 'Duas pessoas lembram da estagiária perto da mesa. Uma também lembra que a conexão caiu. Ninguém viu o arquivo ser apagado.',
        pergunta: 'Como usar os depoimentos?',
        finais: [
          ['Separar presença, queda de conexão e exclusão ainda não confirmada', 'O grupo verifica o histórico de sincronização e encontra uma explicação que pode testar.', 'Vários relatos sobre presença continuam sendo relatos sobre presença.'],
          ['Tratar os dois relatos como confirmação da exclusão', 'O grupo acusa alguém com base numa observação compatível com várias explicações.', 'A confiabilidade de uma pista depende do que ela demonstra, mesmo quando várias pessoas concordam.'],
        ],
      },
    ],
    'Qual evidência poderia enfraquecer a hipótese de que a estagiária apagou o arquivo?',
    'Um registro mostrando que o arquivo sumiu antes do turno dela enfraqueceria a hipótese. Eu conferiria também se o relógio do registro estava correto.',
  ),
  caso(
    'o-aviso-na-parede', 'O aviso na parede', 'Distinguir correlação de causalidade',
    'A oficina de Paralaxe cola um aviso de boas práticas e os erros caem na mesma semana. Ao mesmo tempo, muda o horário e entram pedidos mais simples.',
    'O que você verifica para entender a melhora?',
    [
      {
        escolha: 'Comparar pedidos de dificuldade parecida',
        pista: 'Entre os pedidos simples, a taxa de erro também caiu. O horário ainda mudou, então há pelo menos duas explicações possíveis.',
        pergunta: 'Como investigar o efeito do aviso?',
        finais: [
          ['Comparar turnos similares com e sem o aviso', 'Você reduz uma fonte de diferença, embora ainda precise observar se as equipes e o trabalho são comparáveis.', 'Uma comparação útil tenta manter iguais as condições que também podem explicar o resultado.'],
          ['Atribuir toda a queda restante ao aviso', 'A oficina replica o aviso, mas em outro horário a taxa de erros permanece igual.', 'Controlar uma diferença deixa as outras explicações em aberto.'],
        ],
      },
      {
        escolha: 'Perguntar à equipe o que mudou na rotina',
        pista: 'Alguns dizem que o aviso ajudou. Outros lembram que no novo horário havia menos interrupções.',
        pergunta: 'O que fazer com esses relatos?',
        finais: [
          ['Usar os relatos para formular dois testes', 'A oficina passa a observar separadamente consultas ao aviso e momentos de interrupção.', 'Relatos sugerem mecanismos. Compare as previsões de cada explicação com dados observáveis.'],
          ['Escolher a explicação citada por mais pessoas', 'A equipe chega a um consenso rápido, mas segue sem saber se o horário teve efeito.', 'Popularidade de uma explicação e evidência causal respondem a perguntas diferentes.'],
        ],
      },
    ],
    'Escreva uma conclusão provisória que preserve o que foi observado e cite uma alternativa plausível.',
    'Os erros diminuíram na semana em que o aviso entrou. A mudança de horário e o tipo de pedido também podem explicar parte da melhora.',
  ),
  caso(
    "memoria-da-luz", "Duas lembranças do mesmo sinal", "Reconhecer a influência de relatos sobre a memória",
    "Em Paralaxe, duas pessoas viram uma luz. Uma disse que era azul. Depois de ouvi-la, a outra passou a lembrar também de azul.",
    "Que evidência você procura?",
    [
      {
        escolha: "O registro feito antes da conversa",
        pista: "A segunda pessoa anotou “luz clara” na hora, sem mencionar cor.",
        pergunta: "Como você usa as versões?",
        finais: [
          ["Mantenha a cor em aberto e procure um registro independente","Uma câmera confirma a duração, mas grava em preto e branco.","Um registro anterior ajuda a avaliar a influência posterior sem resolver todos os detalhes."],
          ["Trate a segunda lembrança como confirmação independente","O relatório conta duas confirmações, embora uma possa ter influenciado a outra.","Concordar depois de conversar não garante independência."],
        ],
      },
      {
        escolha: "Pergunte onde cada pessoa estava",
        pista: "Uma via o sinal direto. A outra via um reflexo no vidro.",
        pergunta: "O que entra no relatório?",
        finais: [
          ["Separe as condições de observação e o que cada uma viu","A equipe identifica em quais detalhes cada relato pode ajudar.","O contexto da observação informa o peso da pista."],
          ["Escolha o relato de quem parece mais seguro","A maior certeza vem do relato de quem viu o reflexo.","Segurança ao lembrar não equivale à qualidade do registro."],
        ],
      },
    ],
    "Que evidência poderia esclarecer a cor sem depender de quem conversou?",
    "Eu procuraria uma imagem em cores ou uma anotação feita antes da conversa.",
  ),
  caso(
    "saidas-do-observatorio", "A saída que todos escolheram", "Distinguir influência social de efeito da sinalização",
    "Quase todos os visitantes de Paralaxe saem à esquerda. A equipe acredita que a maioria leu a placa, mas um guia sempre conduz o primeiro à esquerda.",
    "Qual comparação ajudaria?",
    [
      {
        escolha: "Observe grupos em que ninguém foi guiado",
        pista: "Nesses grupos, metade sai à direita. A placa continua igual.",
        pergunta: "O que o resultado sugere?",
        finais: [
          ["O guia pode influenciar as escolhas","A equipe decide comparar placas com orientação inicial equivalente.","Mudar uma condição ajuda a separar possíveis influências."],
          ["A placa nunca afeta ninguém","O teste mudou a presença do guia. Ainda falta testar a contribuição da placa.","Evidência sobre um fator não exclui o efeito de outro."],
        ],
      },
      {
        escolha: "Pergunte aos visitantes o que observaram",
        pista: "Alguns citam a placa. Outros dizem que seguiram quem ia à frente.",
        pergunta: "Como você testa essas explicações?",
        finais: [
          ["Compare observações em grupos que começam de forma semelhante","O posto passa a medir o comportamento junto com os relatos.","Relatos sugerem hipóteses que observações independentes podem testar."],
          ["Escolha a explicação mais citada","A equipe encontra consenso, mas ainda não sabe o que mudaria a rota.","Popularidade de uma explicação não mede seu efeito."],
        ],
      },
    ],
    "Troque “a maioria leu a placa” por uma observação verificável.",
    "A maioria saiu pela esquerda. Ainda precisamos verificar quantas pessoas leram a placa.",
  ),
];

function conceitos(id: string, title: string, pairs: readonly [string, string][]): Pack {
  return {
    id,
    title,
    subtitle: 'Princípios para recuperar e aplicar em situações novas',
    kind: 'core',
    items: rowsToItems(id, pairs.map(([term, definition]) => [term, definition, 'frase'])),
  };
}

export const estrategia1 = conceitos('est1', 'Cartas de decisão', [
  ['Fato observado', 'Registro que você consegue verificar em uma fonte'],
  ['Hipótese testável', 'Explicação que pode enfraquecer se aparecer uma pista contrária'],
  ['Decisão reversível', 'Escolha cujo efeito pode ser desfeito a um custo aceitável'],
  ['Custo de oportunidade', 'Valor do melhor uso alternativo do recurso que você comprometeu'],
  ['Gargalo', 'Etapa que limita quanto o sistema consegue concluir'],
  ['Critério de parada', 'Condição definida para encerrar a investigação e agir'],
]);

export const comunicacao1 = conceitos('com1', 'Protocolos de diálogo', [
  ['Pergunta aberta', 'Convite para a pessoa explicar sua visão com as próprias palavras'],
  ['Escuta reflexiva', 'Resumo provisório da fala do outro, seguido de um pedido de confirmação'],
  ['Responsabilidade delimitada', 'Reconhecer sua ação e explicar qual parte da causa ainda está em apuração'],
  ['Limite assertivo', 'Comunicar o que você consegue assumir e oferecer uma condição ou alternativa clara'],
  ['Critério de decisão', 'Informação que precisa estar disponível para escolher o próximo passo'],
  ['Compromisso verificável', 'Acordo com ação, responsável e momento de retorno definidos'],
]);

export const psicologia1 = conceitos('psi1', 'Caderno de pistas', [
  ['Viés de confirmação', 'Tendência a buscar ou valorizar mais as evidências favoráveis à hipótese inicial'],
  ['Hipótese alternativa', 'Outra explicação plausível para a mesma observação'],
  ['Erro de atribuição', 'Superestimar traços pessoais ao explicar uma ação e subestimar a situação'],
  ['Confundimento', 'Uma terceira condição pode influenciar a exposição e o resultado observados'],
  ['Evidência independente', 'Informação cuja origem não repete simplesmente a de outra pista'],
  ['Conclusão provisória', 'Interpretação sustentada pelas pistas atuais e aberta a revisão'],
]);
