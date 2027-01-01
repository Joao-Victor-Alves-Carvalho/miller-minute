# Plano do app

## Métodos de aprendizado (pesquisa e decisão)

| Método | Evidência | Onde entra |
|---|---|---|
| Repetição espaçada (SRS) | Forte, a mais bem sustentada para vocabulário | Motor do app: decide o que volta e quando |
| Prática de recuperação (active recall) | Forte | O formato de quiz; digitar fixa mais que escolher |
| Sistema Leitner | Base do SRS, simples | **Fase 1** (atual) |
| FSRS (algoritmo do Anki) | Prevê melhor que o SM-2 no benchmark do projeto | Fase 2 (`ts-fsrs`) |
| Input compreensível (Krashen) | Aceito, mas debatido; melhor junto com produção | Fase 3: frases e textos curtos |
| Lista de frequência | Consenso prático | Ordem dos pacotes |
| Shadowing | Pouca evidência formal; popular para pronúncia | Fase 4, opcional |
| Intercalação (interleaving) | Forte em outras áreas, pouco testada em idiomas | Mistura de tipos de pergunta na sessão |

## Como funciona hoje (Fase 1)

- Cada item fica numa caixa de 0 a 6. Acertou: sobe e volta depois de 1, 2, 4, 7, 15, 30 dias
  (contados a partir do início do dia). Errou: desce uma caixa e fica pendente na hora.
- O tipo de pergunta acompanha a caixa e se alterna dentro da sessão (intercalação):
  - caixas 0–1: inglês → português; a cada 3 perguntas, uma é só de ouvir;
  - caixas 2–3: escolher ou digitar a partir do português, completar a lacuna, ouvir e falar no microfone;
  - caixas 4+: digitar em inglês, completar a lacuna e falar no microfone.
- Perguntas de ouvir/falar podem ser pausadas por 15 minutos ("Não posso ouvir/falar agora");
  nesse tempo viram perguntas de escolha. O áudio pausado também silencia a voz e os sons.
- Ao errar, o app explica: a resposta certa, o que significa a opção marcada e, para palavras
  que confundem (do/make, say/tell, much/many…), uma dica em `src/data/notes.ts`.
- Efeitos sonoros de acerto, erro e fim de sessão (sintetizados, sem arquivos).
- Histórico por dia (respostas, acertos, palavras novas) salvo junto com o progresso.
- Item novo: é apresentado (palavra, tradução, áudio, exemplo), perguntado 2 passos depois
  e repetido no fim da sessão, na direção inversa, para fixar.
- Errou na sessão: o item volta 3 passos depois (até 3 vezes), sem mexer de novo na caixa.
- Até 6 novos por sessão e 12 por dia. Até 20 revisões por sessão.
- Caixa 4+ (intervalo de 7+ dias) = "dominado". Com 80% do pacote dominado, o próximo libera.
- Digitação: ignora maiúsculas, acentos, pontuação e apóstrofo; 1 letra errada em palavras
  de 5+ letras conta como acerto, mostrando a grafia certa.
- Progresso salvo só no aparelho (localStorage). Sem backend e sem conta.

## Situações reais (conversas)

Além do quiz, há conversas em formato de chat (estilo WhatsApp) em `src/data/situations.ts`:
restaurante (liberado desde o início), cafeteria (20 palavras vistas), conhecer alguém (40),
pedir direções (70) e check-in no hotel (100). Cada turno pede um objetivo em português
("Peça a conta") e você responde escolhendo a frase, montando a frase com as palavras na ordem
certa, ou falando no microfone. Erros explicam armadilhas comuns de quem fala português
("account" × "check", "for travel" × "to go"). No fim: estrelas (3 sem erros) e a lista de
frases úteis com áudio. Concluir uma situação conta como dia de estudo.

## Versão 0.4 (as 10 ideias)

1. **Progresso**: números gerais, gráfico de minutos por dia (14 dias, com a meta) e medalhas.
2. **Backup**: código "MM1." para copiar/colar ou arquivo .json; restaurar pede confirmação.
3. **Caderno de erros**: palavras erradas nos últimos 14 dias; acertar no caderno tira de lá.
4. **FSRS** (biblioteca `ts-fsrs`, o algoritmo do Anki): decide quando cada palavra volta.
   Depois de acertar, dá para marcar Difícil / Bom / Fácil (mostra em quantos dias volta).
   A caixa 0–6 continua definindo o tipo de pergunta. Cartões antigos são migrados sozinhos.
5. **Pacotes**: Pacote 2 "Dia a dia" (libera com 80% do 1) e temáticos Viagem, Trabalho e
   Cinema e séries (liberam com 60 palavras vistas). "Focar" escolhe de onde vêm as novas.
6. **Situações**: 11 no total (+ aeroporto, farmácia, mercado, telefone, Uber, entrevista).
7. **Histórias**: 6 textos curtos com áudio frase a frase, tradução ao tocar e 3 perguntas.
8. **Ditado e shadowing**: ouvir e escrever / ouvir e repetir, conferindo palavra por palavra.
9. **Tempo de Miller**: relógio de estudo (soma o tempo entre toques nas atividades, ignorando
   pausas de mais de 90 s), meta diária, e a conversão do filme: 1 hora em Miller = 7 anos na
   Terra. Mostra quanto passou em Miller durante seu estudo e quanto passaria na Terra se você
   estudasse lá. 19 medalhas temáticas.
10. **Lembrete**: gera um evento diário (.ics) para a agenda do celular, com alarme e link.

## Notificações (v0.5)

Web Push sem servidor próprio: o app se inscreve com a chave pública VAPID e mostra o código de
inscrição; o João salva esse código e a chave privada como segredos do repositório; a tarefa
agendada `notify.yml` roda às 11h50 e 20h50 (Brasília) e envia a mensagem do turno com a
biblioteca `web-push` (só no GitHub Actions, não vai para o app). As mensagens mudam a cada dia
e não sabem do progresso (que fica só no celular). Para avisos personalizados ("12 revisões
esperando"), seria preciso app nativo ou sincronização na nuvem.

## Rumo à fluência em 6 meses (v0.7, etapa A)

Meta combinada: conversar com estrangeiros em qualquer lugar, com 1h a 1h30 por dia
(30 a 40 min offline no metrô). Etapa A, sem IA:
- **Avanço sem travas**: 20 palavras novas por dia (o antigo padrão 12 migra para 20), botão
  "Quero mais palavras (+6)" quando tudo está em dia, e o próximo pacote libera com 80% do
  anterior **visto** (não mais dominado: as revisões continuam pelo FSRS).
- **Missão do metrô**: 3 etapas offline (~35 min): sessão do dia, uma história, e ditado ou uma
  conversa (alternando por dia), com verificação de "pronto para ficar sem sinal" (app salvo,
  voz em inglês instalada). No Android, sem internet, perguntas de falar são trocadas por outras.
- **Cápsula do tempo (Mensagens de Cooper)**: uma mensagem de áudio por mês (até 3 min), mesma
  pergunta-base + um extra por mês, guardada no aparelho (IndexedDB); "antes e agora" a partir
  do 2º mês; vídeo opcional no mês 1 e no 6, salvo na galeria. Exportar para guardar cópia.

Etapa B1 (v0.8): servidor `worker/` na Cloudflare com Claude Haiku 5.5 (conversa com
pensamento desligado e esforço baixo, para ser rápida; relatório e correções com JSON validado
por schema). Chamada da Endurance (voz do celular + reconhecimento de voz, ou digitando),
relatório no fim (erros → Caderno de erros e "Minhas frases"; palavras novas → "Minhas frases"),
Diário e captura de frases com fila offline que sincroniza sozinha quando a internet volta.

Etapa B2 (próxima): conteúdo personalizado baixado antes, teste mensal de nível e análise dos
áudios da cápsula. Antes, na etapa B: Chamada da Endurance
(conversa por voz com Claude Haiku 5.5), fila offline (diário e frases capturadas no metrô são
corrigidos quando voltar a internet), conteúdo personalizado baixado antes, análise dos áudios
da cápsula e teste mensal de nível.

## Exercícios variados e alternativas inteligentes (v0.9)

Filtro de metodologia registrado no `CLAUDE.md`: toda ideia nova precisa servir a um dos cinco
métodos (repetição espaçada, recuperação, input compreensível, produção com correção, prática
intercalada).

- **Alternativas inteligentes** (`src/lib/choices.ts`, `src/data/topics.ts`): as erradas se
  parecem com a certa (mesmo tema, pares que confundem como do/make e say/tell, escrita parecida,
  mesma estrutura de frase). Palavra nova ganha uma alternativa mais tranquila; palavra firme, só
  parecidas. O que você já escolheu errado volta como alternativa (`progress.confusions`).
- **Escada de formatos** (`src/lib/modes.ts`), pela caixa do item:
  - reconhecer (0–1): significado, ouvir e escolher;
  - lembrar em contexto (2–3): escolher ou digitar no idioma estudado, completar a lacuna, ouvir, falar,
    **monte a frase** (blocos com duas palavras a mais) e **ache o erro** (palavra parecida
    trocada na frase);
  - produzir (4+): digitar, falar, **ouça e escreva**, **traduza a frase** (aceita 80% das
    palavras; "it's" e "it is" valem igual) e monte a frase.
  - A digitação entra nas caixas 2–3 porque tentar puxar a resposta da memória, mesmo com
    um erro, ajuda a fixar mais que só reconhecer uma alternativa. A primeira etapa
    continua focada no reconhecimento.
  - Item sem o que o formato precisa (exemplo, lacuna) cai no básico da fase.
- **Pares relâmpago**: depois das palavras novas, uma rodada de ligar inglês ↔ português.
  Não mexe na revisão espaçada e errar só pisca o par.
- Ficaram para depois: "resposta natural" (escolher a resposta certa numa situação) e "frase livre
  com correção da IA".

## O jogo (v1.0)

Pedido do João: aprender jogando, sem parecer estudo e sem metas cobrando. Os exercícios
continuam os mesmos (o filtro de metodologia vale igual); muda a experiência em volta deles.

- **Viagem com tarefas** (`src/lib/voyage.ts`): cada sessão é um voo até um planeta, com uma
  lista de tarefas a bordo (consertar circuitos = monte a frase, sinal falso = ache o erro,
  transmissão com ruído = ouça e escreva, diário de bordo = traduza, alinhar motores = pares…).
  Completar todas leva ao pouso. Errar não falha a tarefa: a palavra só volta depois.
- **Voo na tela**: a nave anda na trajetória até o planeta, estrelas passam e aceleram no acerto,
  aviso quando um tipo de tarefa fica completo, sons de decolagem, tarefa e pouso.
- **Galáxia** (`src/screens/Galaxy.tsx`, `src/lib/galaxy.ts`): cada pacote é um planeta e cada
  palavra uma estrela. Revisão vencida = estrela apagando; "Reacender" viaja até lá. A repetição
  espaçada segue igual por baixo, sem contador de pendências cobrando.
- **Hangar** (`src/lib/hangar.ts`): naves, trajes e céus (cores do fundo) achados como surpresa,
  sempre por ações que fazem aprender. Só visual; sem loja nem moeda.
- **Diário da tripulação** (`src/data/crew.ts`): história contínua original em inglês básico
  (8 capítulos, com áudio, tradução e perguntas), liberada pelas viagens.
- **Menos placar**: a tela inicial não mostra mais meta diária, sequência nem % de acertos; o pouso
  não mostra nota. O app continua contando por trás (medalhas e gráfico).

## Central de aprendizado (v2.0)

O PWA virou a **Alexandria** (nome inspirado na biblioteca de Alexandria: o conhecimento guardado num só lugar), uma galeria de apps de aprendizado. O Miller Minute (inglês)
é um dos módulos; os outros começam "em construção", já com o primeiro conteúdo:

| Módulo | Conteúdo inicial | Formatos |
| --- | --- | --- |
| Francês (Minute Paris) | 60 palavras e frases básicas, com exemplos e voz fr-FR | todos |
| Italiano (Minute Roma) | 60 palavras e frases básicas, com exemplos e voz it-IT | todos |
| Música (Minute Harmonia) | 42 cartões de teoria: notas, figuras, intervalos, acordes, termos | escolher e digitar |
| Livros (Minute Biblioteca) | As 48 Leis do Poder, leis 1 a 12, resumos com nossas palavras | escolher nos dois sentidos |
| Trabalho (Minute Manual) | vazio: você cria os cartões dos seus manuais | escolher e digitar |

**Regra principal: o método é compartilhado.** Todos os módulos rodam o mesmo motor; qualquer
ideia nova de aprendizado entra nele e chega a todas as disciplinas. Cada módulo só declara o que
é dele (idioma da voz, formatos que fazem sentido, recursos específicos). "Meus cartões" (criar
cartões à mão) nasceu para o trabalho e já vale para todos, inclusive o inglês.

### Tema de cada módulo (v2.1)

Mesma estrutura, curiosidades diferentes (`src/lib/flavor.ts`):

| Módulo | Cartão do tempo | Exemplo | Medalhas de tempo |
| --- | --- | --- | --- |
| Inglês, francês, italiano | Tempo de Miller | "passaram só 0,024 segundo no planeta de Miller" | Uma hora em Miller · Gargantua |
| Música | Tempo de ensaio | "dava para ouvir 4,2 vezes Bohemian Rhapsody" | Uma hora de ensaio · Maestro |
| Livros | Tempo de leitura | "dava para ler cerca de 13 páginas" | Uma hora de leitura · Leitor voraz |
| Trabalho | Tempo de foco | "equivalem a 1 pomodoro de 25 minutos" | Uma hora de foco · Especialista |

Música, livros e trabalho também mostram uma **curiosidade do dia** (troca todo dia).
Para voltar ao tema de Miller num módulo, basta trocar `flavor` no registro dos módulos.

## Vozes da ElevenLabs (v2.2)

- Uma voz por idioma (`voices.config.json`): inglês, francês, italiano e português. Música, livros
  e trabalho passam a ter áudio dos cartões em português. Modelo: Eleven v4, idioma fixado por
  texto quando o modelo aceita.
- Geração na publicação (`.github/workflows/deploy.yml` → `scripts/voices.mjs`): só os textos que
  ainda não têm áudio; os gerados ficam no branch `voices`. Primeira geração: ~1.940 textos,
  ~31.400 caracteres.
- No app (`src/lib/speech.ts`): toca o áudio gravado (guardado offline pelo service worker); sem
  áudio (cartões seus, respostas da IA), usa a voz do celular.
- v2.3: os áudios saíram do pacote de atualização (28 MB travavam a atualização em silêncio). O app
  baixa as vozes que faltam a cada abertura com internet, 4 de cada vez, retomando de onde parou,
  com aviso de progresso na central. Ajustes → Vozes mostra o que está no aparelho por idioma, tem
  "Baixar vozes agora" e "Testar voz", e diz por que uma fala usou a voz do celular.

## Salvamentos (v2.4)

O progresso fica só no celular. Se o app for removido da tela inicial (no iPhone isso apaga os
dados) ou os dados do navegador forem apagados, ele some. Por isso:

- **Cópia fora do celular** (central → 💾 Salvamentos): um arquivo com todos os módulos para
  guardar no Drive, em Arquivos ou no WhatsApp; restaurar de arquivo (aceita também o backup antigo
  do Miller Minute). A central lembra quando a última cópia tem 7 dias ou mais.
- **Salvamentos automáticos** (IndexedDB): ao abrir, antes de cada versão nova, ao sair e no fim
  de cada viagem; ficam os 10 mais recentes e um por dia dos últimos 30 dias. Restaurar guarda antes
  o estado atual, então dá para desfazer.
- **Proteção do navegador**: pedido de armazenamento persistente, com o status na tela.

## Técnicas de memória (beta, v2.8)

Reforço para criar a primeira lembrança do que é difícil; quem segura no longo prazo é a revisão.

- **Palácio da memória:** o João monta um caminho que conhece (estações do metrô, cômodos de casa ou
  outro); cada lugar guarda um item de um pacote, em ordem (ideal para As 48 Leis, sequências de
  música e procedimentos do trabalho). Escreve a cena de cada lugar e "percorre o palácio": em cada
  parada, escolhe o que está guardado ali (sem o número da lei, para não entregar).
- **Ganchos:** palavra errada 3 vezes ou mais vira "teimosa" e a viagem oferece criar um gancho (som
  parecido + cena). O gancho aparece no resultado das próximas vezes.
- **Salas de gênero (francês e italiano):** masculino na sala de máquinas em chamas 🔥, feminino na
  estufa gelada ❄️; dica nas palavras novas e no resultado, e um treino rápido de 10 palavras.
- Interruptor: Ajustes → Recursos em teste, ou `src/lib/beta.ts` para tirar do app.

## Módulos com casos interativos (v2.6, revisados na v2.9)

Estratégia (Minute Bússola, planeta Meridiano), comunicação (Minute Ágora, Pórtico) e psicologia
(Minute Prisma, Paralaxe), criados pelo Codex: além dos cartões de revisão, têm **casos** em que o João
escolhe o que investigar, vê a consequência e escreve uma reflexão (recurso `cases`). Na revisão de
02/12 entraram no padrão dos outros módulos: voz em português, ícones, tema próprio com curiosidades,
placar e Progresso iguais aos outros módulos e casos como cartão da tela inicial. O teste
`src/lib/standards.test.ts` passou a cobrar esses padrões de todo módulo.

## Caixa de entrada de anotações (beta)

- Na galeria, **＋ Anotar** captura texto offline. Trabalho vem selecionado e é possível
  escolher outro módulo. No Android, o PWA instalado também recebe texto pelo menu Compartilhar.
  No iPhone, use o botão da galeria.
- A **Caixa de entrada** do módulo transforma a anotação em pergunta e resposta, definição,
  passo a passo ou explicação de por quê. Um procedimento cria um cartão por passo e pode
  acrescentar as paradas ao palácio da memória na ordem. Arquivar mantém a fonte guardada.
- No resultado de uma pergunta, **De onde veio** mostra a fonte. **Usei hoje** registra uma
  revisão bem-sucedida pelo FSRS, reaproveitando o acerto se a pergunta já contou como revisão.
  Um exemplo real opcional fica como frase de contexto. O texto pessoal usa a voz do celular
  quando for lido.
- Cada função nasce ligada e pode ser desligada em Ajustes → Recursos em teste. As anotações
  acompanham o progresso nos salvamentos automáticos locais e na cópia exportada.
- Fase 2: avaliar sugestões de cartões com IA para anotações selecionadas pelo João. Depende
  do servidor da Cloudflare e de uma decisão sobre quais textos autorizar o app a enviar.

## Caderno de idiomas

Quatro recursos offline para inglês, francês e italiano. Cada um nasce ligado como beta e pode
ser desligado em Ajustes → Recursos em teste.

- **Como se diz?** guarda em português o que faltou dizer. A fila consulta as traduções nos
  pacotes, nas situações e nas histórias disponíveis no módulo. A versão que o João escrever
  vira um cartão de **Minhas frases**, com o idioma estudado na frente e português no verso.
- **Colar do caderno** importa várias linhas com frase e tradução. A prévia sinaliza linhas
  incompletas e repetidas antes de criar os cartões válidos de uma só vez.
- **Desafio do dia** alterna 36 temas e sugere quatro expressões, com prioridade para revisões
  próximas e cartões recentes. Você pode registrar que escreveu no caderno ou guardar um
  rascunho no app. O app mostra as expressões encontradas no texto e registra a prática sem nota.
- **Preparar roteiro** separa cinco expressões por finalidade, usando Minhas frases, o pacote
  Conversa e situações já concluídas quando disponíveis. Cada idioma tem frases de partida
  gravadas. A repetição reaproveita o treino de falas. Nos idiomas, o roteiro abre pelo cartão do
  módulo e, onde houver, também pela Chamada da Endurance e pelas Situações reais. **O que faltou
  dizer?** abre a fila para guardar uma nova frase.
- Próxima fase com IA: reconhecer frases pela foto do caderno e dar retorno sobre a escrita, com
  o servidor da Cloudflare.

## Pares de pronúncia (beta, v2.28)

Treino de ouvido para os sons que brasileiros mais confundem no inglês (i curto × longo, th, a
aberto × é, h × r, sh × ch, n × ng, u curto × longo, u × ó): o app fala uma palavra com a voz
gravada e o João escolhe entre duas parecidas (ship × sheep). Depois ouve as duas e lê a dica do
som. Cada par é um cartão na revisão espaçada: os errados voltam antes.

## Viagem mista (beta, v2.29)

Na galeria, um cartão junta as revisões vencidas de vários módulos numa sequência só: um bloco curto
(até 6) de cada disciplina, dos módulos mais atrasados para os menos (até 5 módulos). No fim de cada
bloco, "Próximo planeta" leva direto ao seguinte. É prática intercalada: misturar assuntos ajuda a
lembrar sem depender do contexto. Cada bloco usa o motor e o progresso do próprio módulo.

## Cópia na nuvem (v2.30)

O servidor da IA (Cloudflare) ganhou um cofre de cópias (Durable Object com SQLite, do plano
gratuito; nenhuma configuração extra no painel). Com o servidor configurado em Ajustes, o app manda
sozinho uma cópia de todos os módulos depois dos salvamentos automáticos, no máximo a cada 6 horas e
só com internet. Ficam as 10 mais recentes. Salvamentos → "Cópia na nuvem" mostra a última cópia e
tem "Enviar agora" e "Restaurar da nuvem". Usa só o código de acesso do app, não a chave da
Anthropic. Fica inativo até o servidor da IA ser ativado.

## Completar roteiros (beta)

Inglês, francês e italiano compartilham dez roteiros em ordem de dificuldade. Os primeiros têm
pedidos e perguntas curtas. Os últimos pedem hipóteses, negociações e confirmação de detalhes.

- O seletor muda todas as falas entre **Português → idioma** e **Idioma → português**.
  A tradução fica logo abaixo da fala. Você pode abrir a referência e ouvir as duas versões.
- Os rascunhos de cada sentido ficam separados no progresso do módulo e entram nos salvamentos.
  A conferência compara com uma tradução de referência e aceita que haja outras versões corretas.
- A publicação grava os textos fixos nos quatro idiomas e o app usa o cache de vozes para tocar
  offline. O interruptor fica em Ajustes → Recursos em teste e nasce ligado.

## Letras de música (beta)

Em inglês, francês e italiano, a letra que o João cola serve de input compreensível. O app separa
os versos, mostra uma prévia e guarda as traduções que ele escrever como prática de produção. Os
versos marcados e traduzidos viram cartões em **Minhas frases** para a repetição espaçada.

As letras e os cartões são dados privados do progresso. Acompanham os salvamentos locais, a cópia
exportada e a cópia na nuvem quando configurada. A reprodução dos versos usa a voz offline do
aparelho. O interruptor em Ajustes → Recursos em teste nasce ligado.

**Palavras da música** (`src/lib/songWords.ts`): o app separa as palavras da letra por regras
simples, sem IA (tira artigos, elisões do francês e do italiano e plurais ou terminações comuns do
inglês) e procura cada uma nos cartões do módulo.
- As que já existem vão para a **frente da fila de palavras novas**, mesmo que o pacote delas ainda
  esteja fechado. O limite diário de novas continua valendo. Cada música tem um interruptor para isso.
- As que faltam (sem as muito comuns) aparecem numa lista. O João escreve a tradução e cria o
  cartão em Minhas frases; se o verso já estiver traduzido, ele vira o exemplo (e a lacuna).
- **Treinar esta música** abre uma sessão só com os cartões da música: revisões, até 6 novas e,
  se não houver nada pendente, um treino extra das já vistas.

Métodos: input compreensível (a música) levando à repetição espaçada e à prática de recuperação.

## Dicionário offline (beta)

Inglês, francês e italiano para português, com 25 a 37 mil palavras por idioma (de 300 a 600 KB
compactados). O app baixa o dicionário do idioma na primeira consulta e depois usa sem internet.
- **Tela Dicionário:** busca pela palavra (com plurais, formas como "went" → "go" e começo da
  palavra), tradução, definição, voz do aparelho e botão para criar o cartão em Minhas frases. Se a
  palavra já está num pacote, mostra a tradução de lá.
- **Letras de música:** a lista de palavras que faltam já vem com a tradução sugerida; o João confere,
  corrige e cria uma a uma ou todas de uma vez.

Fontes: Wiktionary em português (CC BY-SA 4.0) e MUSE (CC BY-NC 4.0), cada uma em seu arquivo; as
traduções que aparecem nas duas vêm primeiro. Créditos em `public/dict/CREDITOS.md`.

Métodos: input compreensível (entender o que lê e ouve sem travar) levando à repetição espaçada.

## Francês e italiano em viagem

Cada idioma ganhou três pacotes com vocabulário de viagem e conversa, além de quatro situações
e três histórias básicas. O registro do módulo escolhe o conteúdo das telas, das sugestões e
das vozes. Os novos pacotes ficam em planetas próprios da Galáxia.

## Nivelamento "Já sei isso?" (beta, v2.37)

- Objetivo: não gastar tempo com o que o João já sabe. Método: prática de recuperação.
- Por pacote liberado, testa só itens sem cartão, em blocos de até 20; dá para parar e continuar depois.
- Formato: digitar do português para o idioma; nos módulos sem digitação em `modes`, o formato mais
  exigente permitido (`placementMode`). "Não sei" sempre visível.
- Acerto exato: cartão com nota "fácil" do FSRS na caixa 3 (não é dominado até ser confirmado numa
  revisão). Erro, "Não sei" ou erro de digitação: nada muda, o item segue como novo, fora do caderno de erros.
- Não usa o limite diário de novas; os cartões criados contam como vistos para liberar pacotes.
- Primeiras revisões espalhadas: no máximo 15 vencendo por dia (`spreadDue`), até 14 dias depois.
- Dados: `placement.tried` (opcional) guarda os testados que ficaram para aprender, para não voltarem
  no teste; "Testar de novo" devolve os do pacote. Recurso `placement` (núcleo), interruptor `placement`.

## Explique com suas palavras (beta, v2.38)

- Método: prática de recuperação + produção com correção. Módulos: livros, estratégia, comunicação e
  psicologia (recurso `explain`; os conceitos ficam em `src/data/selfExplain.ts`).
- Mostra só o nome de um conceito que já passou por revisão; o João escreve sem consultar.
- Depois vê a referência e de 2 a 4 pontos essenciais, marca os que citou e guarda a explicação
  (`explanations`, até 10 por conceito, opcional no progresso). A anterior aparece para comparar.
- Cada ponto que faltou vira cartão com um toque ("Conceito · ponto"), sem duplicar.
- Textos com as nossas palavras, nunca trechos dos livros. Sem IA nesta versão. Começou com 12 conceitos
  (3 por área); entram mais pelo mesmo arquivo.

## Missão final do planeta (beta, v2.39)

- Método: produção e uso real. Aparece quando 80% do pacote foi visto; é opcional, não trava o próximo
  planeta e pode ser refeita (cartão "Missão final" com selo, e botão no planeta da Galáxia).
- O tipo vem do registro (`mission` em `src/data/modules/index.ts`):
  - idiomas: contar uma situação usando pelo menos 5 expressões do pacote, escrevendo ou falando pelo
    microfone do teclado. O app mostra quais reconheceu (`foundExpressions`). Com o servidor da IA
    configurado, oferece também a Chamada da Endurance (no inglês, onde ela existe).
  - livros, estratégia, comunicação e psicologia: conceito + situação real + decisão + resultado esperado.
  - música: tocar ou identificar algo do pacote e registrar como foi.
  - trabalho: descrever um procedimento de memória e comparar com os cartões ("Meus cartões" é o planeta).
- Concluir marca o planeta (🏆 na Galáxia) e libera achados do hangar: traje (1 planeta), sonda
  (3 planetas) e tema Horizonte (6 planetas). Dado opcional `missions` no progresso.

## Rota de 4 semanas (beta, v2.40)

- Método: prática espaçada e intercalada, com foco. Na central, o João escolhe 1 módulo principal,
  até 2 secundários e um objetivo em uma frase (sugestão inicial: inglês, conversar com estrangeiros).
- A central destaca esses módulos (no topo da grade, com selo "🧭 Rota") e sugere a próxima atividade
  de cada um: revisões vencidas primeiro, depois missão final pronta, depois itens novos.
- Os outros módulos continuam abertos. A Viagem mista não mudou: continua com as revisões vencidas de
  todos os módulos. A rota orienta conteúdo novo e nunca esconde revisão.
- No fim das 4 semanas: o que avançou (itens vistos e dominados a mais), uma reflexão curta e
  renovar, ajustar ou encerrar. Sem contagem de atraso.
- Guardada fora do progresso dos módulos (`alexandria:route`, `src/lib/route.ts`) e incluída nos
  salvamentos automáticos, na cópia exportada e na nuvem (`route` em `SaveData`). Recurso `route`
  no registro (quais módulos podem entrar), interruptor `route`.

## Voo de teste (beta, v2.41, só no inglês)

- Métodos: produção com correção, recuperação e repetição espaçada. Recurso e interruptor `test-flight`.
- Fluxo (salvo a cada etapa, dá para parar e retomar): decolar (até 2 min sem preparo, ou por escrito) →
  caixa-preta (até 3 travas, cada uma com a causa) → reparo → novo voo no mesmo tema → antes e depois.
- Reparo: tentativa primeiro (dá para pular); depois sugestões dos pacotes, conversas, histórias, cartões e
  dicionário (português → inglês, `reverseLookup`); o João confirma a frase. Treino pela causa: "não sabia" cria
  cartão sem duplicar; "confundi" compara as duas formas e escolhe em contexto; "não lembrei na hora" é
  fala rápida de 5 segundos, intercalada com travas antigas, sem erro quando o tempo acaba.
- Reteste do mesmo tema sugerido depois de 2 dias, sem prazo; as soluções antigas só aparecem depois de falar.
- Áudios só no aparelho, num banco separado do da Cápsula (mesmo código, `capsuleStore.ts`); ficam os dos
  5 últimos temas, com aviso antes de apagar. O progresso (`testFlights`, opcional) guarda só textos e referências.
- IA: corrige o texto escrito ou transcrito pelo João, só quando ele pede. O áudio nunca é enviado.

## Revisões com mais produção (v2.42)

- Revisão geral de dezembro: cerca de 80% das perguntas eram de múltipla escolha, e a meta do João é conversar.
- Agora: palavra nova ou errada reconhece; na primeira revisão, metade das perguntas já pede para falar ou digitar;
  a partir do segundo acerto, produzir é o padrão. Sem microfone, digitar entra no lugar de falar.
- Na simulação de 60 dias (88% de acerto), as perguntas com produção passaram de ~20% para ~50%, contando montar a frase.
- Disciplinas de conceitos continuam só com os formatos permitidos no registro (`modes`).

## Plano "Hoje" e tela inicial em grupos (v2.43)

- Revisão geral: a tela inicial tinha 27 cartões, e o botão principal só levava às viagens de revisão.
- **Plano "Hoje"** (`src/lib/today.ts`): revisar → ouvir ou ler → falar (nos conceitos, revisar → aplicar). As atividades
  se alternam por dia; qualquer uma do mesmo tipo cumpre a etapa. O botão principal abre a próxima etapa.
  É sugestão, sem cobrança, e recomeça limpo no dia seguinte. O Modo metrô mostra o mesmo plano e confere o offline.
- **Quatro grupos** (`src/lib/homeGroups.ts`): Falar, Ouvir e ler, Frases e escrita, Explorar.
- **Ferramentas reunidas**, sem apagar dados: Como se diz?, Colar do caderno e Caixa de entrada abrem em Minhas frases;
  Preparar roteiro e Completar roteiros, em Situações reais; o Desafio do dia virou aba de Escrever.
- **Combinado:** nenhum recurso novo por 3 a 4 semanas; depois, tirar os betas que o João não usou.

## Mais conteúdo de conversa (v2.44)

- Revisão geral: o inglês tinha 739 itens, e com 20 novos por dia acabaria em umas 6 semanas.
- Seis planetas novos em `src/data/conversaExtra.ts`: conhecer pessoas, contar histórias, planos e convites,
  resolver problemas, verbos do dia a dia (phrasal verbs) e reações. Frases curtas, para falar e digitar.
- Continua faltando conteúdo para 6 meses inteiros nesse ritmo; as frases do próprio João completam.

## Central com cinco módulos (v2.47)

- Decisão do João: foco em idiomas (inglês, francês, italiano), música e livros.
- Tela **Escolher módulos** (link no fim da central): liga e desliga qualquer um, e abre os desligados. Vale por aparelho.
- Trabalho, estratégia, comunicação e psicologia começam desligados (`hidden: true` em `src/data/modules/index.ts`).
  Desligado sai da central, da Viagem mista, da Rota e do "＋ Anotar"; continuam nos salvamentos e na sincronização.

## Sincronização entre aparelhos (v2.46, beta)

- Pedido do João (iPhone + Galaxy Tab S6 Lite). Usa o servidor da Cloudflare; não precisa da chave da Anthropic.
- **Junção de três vias** (`src/lib/syncMerge.ts`): compara cada aparelho com o último estado em comum. Contadores somam só
  o que cada um fez; cartão revisto nos dois fica com a revisão mais recente; apagar vale; texto escrito nos dois fica inteiro.
  Sem estado em comum (primeira vez ou arquivo), é união: nada some e nada conta em dobro.
- **Servidor** guarda um estado com revisão e recusa gravação em cima de versão velha. Cada envio tem id: resposta perdida ou
  app fechado no meio não duplica nada (testado com sorteio de falhas em `src/lib/sync.test.ts`).
- Com um módulo aberto, só envia; o que veio do outro aparelho entra ao voltar para a central.
- Não viajam: gravações de voz, claro/escuro, pausas, endereço e código do servidor.
- **Juntar** um arquivo ou a cópia da nuvem em Salvamentos faz a mesma união sem servidor.
- Falta o João configurar a Cloudflare (passos no README); o servidor nunca foi publicado.

## Tela de tablet (v2.45)

- Pedido do João para o Galaxy Tab S6 Lite. Continua PWA: nada de APK. Não é recurso novo, só layout.
- Só CSS, pela **largura** (no fim de `src/styles.css`): 700 px (em pé, uma coluna mais larga e listas em duas) e
  1000 px (deitado, duas colunas). Nunca usar altura na regra: o teclado aberto trocaria o layout.
- Tela que ganha duas colunas leva a classe `wide`: central, início, viagem, histórias e Galáxia.
  As outras ficam numa coluna central de 720 px.
- O manifesto não trava mais o app em pé. Sincronização: seção acima.

## Identidade Renaissance e biblioteca (v2.48)

- Pedido do João. O app adota o nome, o símbolo, as cores e as fontes oficiais; os métodos, o jogo e os dados não mudam.
- **Busca** em todos os módulos (conteúdo e o que ele escreveu), por módulo e tipo. Serve à recuperação: achar e rever.
- **Guardar para rever** é um lembrete, não um cartão: a lista mostra a pergunta primeiro e esconde a resposta.
- **Referências** são calculadas do texto e dos links colados em anotações; nada novo é gravado para elas.
- Detalhes, limites e próximos passos: `docs/RENAISSANCE.md`.

## Ideias para decidir depois da pausa de recursos novos

A pausa começou em 24/12/2026 e dura de 3 a 4 semanas (decidir entre 14 e 21/01/2027). Não implementar antes sem o João pedir.

- **Palavras cruzadas** (ideia do João, vista no Easynglish). Método: prática de recuperação e escrita. É complemento:
  não treina fala e rende menos por minuto que as viagens.
  - Grade de 6 a 8 palavras (uns 5 minutos), offline, com as palavras do João: as erradas e as que estão perto de vencer.
  - Pista: frase com lacuna ou definição simples no idioma; o português entra como ajuda.
  - Ao acertar, ouvir a palavra e a frase; no fim, falar duas ou três em voz alta.
  - Sem vidas nem corações: errar não é punido, e a palavra errada volta nas revisões.
  - Vale para inglês, francês e italiano, dentro de um dos grupos da tela inicial.
  - **Para decidir:** o João abriu um jogo desses por vontade própria durante a pausa?

## Próximas fases

1. **Fase 2 — FSRS**: trocar o Leitner pelo FSRS, com botões "difícil / bom / fácil".
2. **Fase 3 — contexto**: frases inteiras para montar (banco de palavras), pacote 2, tela de histórico.
3. **Fase 4 — uso**: ditado, shadowing e leituras curtas.
4. **Futuro**: geração de frases por IA (exige servidor e chave de API) e sincronização entre aparelhos.

## Como entra conteúdo novo

Os pacotes ficam em `src/data/`. Para criar o próximo: novo arquivo `packN.ts` no mesmo formato,
adicionado ao fim da lista em `src/data/packs.ts`. O texto em inglês forma o id do progresso:
corrigir a tradução é seguro, mudar o inglês reinicia o progresso daquele item.
