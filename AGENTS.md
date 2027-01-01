# Alexandria: guia para agentes (Claude e Codex)

Este é o guia ÚNICO para qualquer agente de IA que trabalhe aqui. O Codex lê este arquivo
automaticamente; o Claude também (via `CLAUDE.md`). Regras específicas de cada ferramenta ficam no
fim. Como os dois trabalham juntos: `docs/COLABORACAO.md`.

## O projeto

**Alexandria** é a biblioteca de conhecimento, aprendizado e estudos do João (pt-BR), parte do ecossistema
**Renaissance**. "Miller Minute" é só o módulo de inglês (e o nome histórico do app). É um PWA em React 19 + Vite +
TypeScript strict, publicado no GitHub Pages: https://joao-victor-alves-carvalho.github.io/miller-minute/
(o repositório ainda se chama `miller-minute`). Sem backend próprio; o progresso fica no celular.

- Abre numa galeria de módulos (`src/screens/Hub.tsx`). O **Miller Minute** (inglês, tema
  Interstellar) é o módulo principal; há também francês, italiano, música, livros (As 48 Leis do
  Poder e Manual de Persuasão do FBI), trabalho (cartões que o João cria) e três módulos com
  **casos interativos**: estratégia (Minute Bússola), comunicação (Minute Ágora) e psicologia
  (Minute Prisma).
- **Na central aparecem só cinco:** inglês, francês, italiano, música e livros (decisão do João, 30/12/2026).
  Trabalho, estratégia, comunicação e psicologia começam desligados (`hidden: true` no registro). O João liga e
  desliga qualquer um em "Escolher módulos", no fim da central. Não apague o código nem os dados; telas da central
  usam `shownModules()` (`src/lib/shownModules.ts`).
- **Meta do João:** conversar com estrangeiros em qualquer lugar em ~6 meses, estudando 1h a 1h30
  por dia, 30 a 40 min offline no metrô. Ele usa o app no celular.
- **O que ele valoriza:** aprender jogando (viagens, tarefas, galáxia, hangar), sem metas cobrando,
  sem placar; sons e animações; tudo funcionando offline.
- Plano, métodos e histórico de decisões: `docs/PLANO.md`. O `README.md` é histórico antigo.

## Mapa do código

| Onde | O quê |
| --- | --- |
| `src/Root.tsx` | Central: galeria (`Hub`), salvamentos (`Saves`) e o módulo aberto (`App`) |
| `src/App.tsx` | Motor de um módulo: telas, sessão, plano do dia, IA, relógio de estudo |
| `src/data/modules/index.ts` | Registro dos módulos (voz, formatos permitidos, pacotes, `storageKey`, `features`, `flavor`) |
| `src/lib/shownModules.ts`, `src/screens/ModulePicker.tsx` | Quais módulos aparecem na central (escolha do João, por aparelho) |
| `public/renaissance/` | Design System oficial (gerado: **não edite à mão**; ver `docs/RENAISSANCE.md`). `src/styles.css` só aponta para os tokens `--ren-*` |
| `src/lib/links.ts`, `library.ts`, `saved.ts`, `contentScreen.ts`, `src/screens/Library.tsx` | Biblioteca: endereços internos estáveis, busca, referências e guardados. Tipo de conteúdo novo entra em `moduleEntries` e `contentScreen` |
| `src/lib/captureInbox.ts` | Caixa de recebidos isolada, **desligada**: não importe no app antes da aprovação dos contratos |
| `src/lib/subject.ts` | Textos e regras que mudam por disciplina (rótulos, saudação, formatos) |
| `src/lib/flavor.ts` | Tema de cada módulo (Miller nos idiomas; ensaio, leitura e foco nos outros) |
| `src/lib/srs.ts`, `session.ts`, `modes.ts`, `choices.ts`, `exercises.ts` | Revisão espaçada (FSRS), montagem da sessão, escada de formatos, alternativas, quebra-cabeças |
| `src/lib/voyage.ts`, `galaxy.ts`, `hangar.ts`, `medals.ts` | Jogo: tarefas da viagem, estrelas, achados, medalhas |
| `src/lib/progress.ts` | Formato do progresso, normalização e leitura/gravação |
| `src/lib/notes.ts`, `src/screens/NotesInbox.tsx`, `src/components/NoteReview.tsx` | Caixa de entrada, conversão em cartões, origem e uso real (beta) |
| `src/lib/phraseNeeds.ts`, `notebookImport.ts`, `dailyWriting.ts`, `conversationScript.ts` | Caderno de idiomas. Fila de frases, importação, escrita diária e ensaio (betas) |
| `src/data/translationScripts.ts`, `src/lib/translationScripts.ts`, `src/screens/TranslationScripts.tsx` | Completar roteiros (beta), tradução bidirecional de diálogos e rascunhos dos idiomas |
| `src/lib/lyrics.ts`, `songWords.ts`, `src/screens/Lyrics.tsx` | Letras de música (beta), separação de versos, traduções, cartões privados e palavras da música na fila |
| `src/lib/dictionary.ts`, `dictionaryStore.ts`, `src/screens/Dictionary.tsx`, `public/dict/`, `scripts/dictionary.mjs` | Dicionário offline (beta, recurso `dictionary`): consulta e sugestões de tradução nos idiomas |
| `src/lib/today.ts`, `src/components/TodayPlan.tsx`, `src/lib/homeGroups.ts` | Plano "Hoje" (revisar, ouvir ou ler, falar) e os 4 grupos da tela inicial; ferramenta nova entra num grupo ou dentro de uma tela (`HOSTS`) |
| `src/lib/placement.ts`, `src/screens/Placement.tsx` | Nivelamento "Já sei isso?" (beta, recurso `placement`): testa itens sem cartão e pula o que já sabe |
| `src/data/selfExplain.ts`, `src/lib/selfExplain.ts`, `src/screens/SelfExplain.tsx` | Explique com suas palavras (beta, recurso `explain`): explicar um conceito sem consultar e comparar com os pontos essenciais |
| `src/lib/mission.ts`, `src/screens/Mission.tsx` | Missão final do planeta (beta, recurso `mission`, tipo em `mission` no registro): produção com o que o pacote ensinou |
| `src/lib/route.ts`, `src/screens/RouteCard.tsx` (+ `Hub.tsx`, `saves.ts`) | Rota de 4 semanas (beta, recurso `route`): foco na central, guardada fora dos módulos e incluída nos salvamentos |
| `src/lib/testFlight.ts`, `src/screens/TestFlight.tsx` | Voo de teste (beta, recurso `test-flight`, inglês): falar sem preparo, reparar as travas, falar de novo; áudios em `capsuleStore.ts` |
| `src/lib/saves.ts` | Salvamentos automáticos (IndexedDB) e cópia fora do celular |
| `src/lib/progressStore.ts`, `saveFormat.ts` | Gravação segura entre abas e convivência entre versões. **Nunca grave o progresso direto no `localStorage`**: use `createProgressStore` ou `updateStoredProgress` (`docs/ESTABILIZACAO-PERSISTENCIA.md`) |
| `src/lib/cases.ts`, `src/screens/Cases.tsx`, `src/data/modules/casos.ts` | Casos interativos (decisões com consequências), recurso `cases` |
| `src/lib/memory.ts`, `src/screens/Memory.tsx`, `src/lib/beta.ts` | Técnicas de memória (beta) e interruptores de recursos em teste |
| `src/data/pairs.ts`, `src/lib/pronunciation.ts`, `src/screens/Pronunciation.tsx` | Pares de pronúncia (beta, recurso `pronunciation`): ouvir e escolher entre duas palavras parecidas |
| `src/lib/mixed.ts` (+ `Root.tsx`, `Hub.tsx`) | Viagem mista (beta, recurso `mixed`): blocos de revisão de vários módulos em sequência |
| `src/lib/cloud.ts`, `worker/src/backups.ts` | Cópia do progresso na nuvem (cofre no servidor da IA, rotas `/backup/*`) |
| `src/lib/sync.ts`, `syncMerge.ts`, `src/components/SyncCard.tsx`, `worker/src/backups.ts` | Sincronização entre aparelhos (beta): junção de três vias, revisão no servidor (rotas `/backup/sync-*`). Campo novo no progresso precisa de regra em `syncMerge.ts` se for contador ou lista |
| `src/lib/standards.test.ts` | Padrões cobrados pelo CI (ícone, voz, tema, núcleo, recursos, planetas) |
| `src/lib/speech.ts`, `voiceStore.ts`, `voiceTexts.ts`, `sfx.ts` | Vozes gravadas (ElevenLabs), download offline, efeitos sonoros |
| `src/data/*.ts` | Conteúdo: pacotes de palavras, situações, cenas, histórias, tripulação |
| `worker/` | Servidor da IA (Cloudflare Worker + Claude) para conversa, diário e frases |
| `scripts/voices.mjs`, `voices.config.json` | Geração das vozes na publicação |

## Comandos

Node.js 22.12 ou superior.

```bash
npm ci
npm run check   # TypeScript
npm test        # Vitest
npm run build   # build de produção (PWA)
npm run dev -- --host 127.0.0.1   # ver no navegador: http://127.0.0.1:5173/
```

Nunca declare testes aprovados sem executá-los. Testes automáticos não substituem o João testando no
celular: todo PR diz o que ele precisa conferir na tela.

## Fluxo de trabalho (autorizado pelo João)

Dois agentes (Claude e Codex) trabalham neste repositório. Nenhum deles sabe o que o outro fez
desde a última vez: **o GitHub é a única fonte da verdade**, não a memória da conversa.

### Rotina de início (sempre, antes de mudar qualquer coisa)

1. **Atualize:** `git fetch origin` e parta da `origin/main` (nunca de uma `main` local antiga).
2. **Veja o que está em andamento:** liste os PRs abertos (título, branch e autor). Se algum já
   trata do mesmo assunto, não comece outro: avise o João e combine (revisar, continuar ou esperar).
3. **Leia o que mudou:** os commits da `main` desde a sua última tarefa
   (`git log --oneline -15 origin/main`). Se o `AGENTS.md` ou os docs mudaram, releia antes de agir.
4. **Reserve a tarefa:** crie a branch (`claude/<assunto>` ou `codex/<assunto>`; uma ideia = uma
   branch = um PR) e, se o trabalho for demorar, abra logo um PR em rascunho com o título do que
   está fazendo.

### Durante o trabalho

5. Commits convencionais em português (`feat:`, `fix:`, `docs:`, `test:`, `chore:`), staging por
   caminhos explícitos (nunca `git add -A`).
6. Rode `npm run check`, `npm test` e `npm run build`. Mudou o visual? Confira no navegador em tela
   de celular (390 px).
7. Suba a versão em `package.json` (e `package-lock.json`): `minor` para novidade, `patch` para
   correção (mudança só de documentação não sobe versão).
8. Abra (ou tire do rascunho) o PR para a `main` usando o modelo (`.github/pull_request_template.md`).

### Rotina antes do merge

9. **A `main` mudou desde que você começou?** Traga as mudanças para a sua branch (merge da
   `origin/main` na branch, ou "Update branch" no GitHub), resolva conflitos, rode os testes de novo
   e **espere o CI passar outra vez**. Dois PRs verdes separados podem quebrar juntos.
10. Versão repetida (outro PR entrou com o mesmo número): suba para o próximo número.
11. O João autorizou: com o CI verde e a branch atualizada, o agente pode fazer **squash merge do
    próprio PR** e depois disparar a publicação no GitHub Pages (workflow `Deploy`, acionado à mão
    na `main`). Confira se ela terminou com sucesso e diga ao João o que conferir. Sem permissão
    para isso, deixe o PR pronto e avise: o outro agente ou o João mergeia e publica.
12. Nunca faça push direto na `main`, nunca force-push na branch de outro agente, nunca pule testes.

### Proteção da `main` (configurada pelo João no GitHub)

Configuração em Settings → Branches (regra para `main`). Mesmo antes de ela estar ativa, siga as
mesmas regras. A `main` só aceita mudanças por PR, com o CI (`check`) verde **e a branch atualizada** com a `main`;
push direto, force-push e apagar a branch são bloqueados. Se o merge for recusado por "branch
desatualizada", faça o passo 9 (no GitHub: "Update branch"; pela API:
`PUT /repos/{owner}/{repo}/pulls/{n}/update-branch`), espere o CI e tente de novo. Não desligue a
proteção para passar uma mudança.

## Checklist de padrões (antes de abrir o PR)

Muitos destes itens são cobrados pelo CI em `src/lib/standards.test.ts`. Se o teste falhar, corrija o
módulo; não mude o teste para passar.

**Módulo novo:**
- [ ] Entrada em `src/data/modules/index.ts` com `storageKey` própria (`miller-hub:<id>:v1`), que
      nunca muda depois de publicada, e `status: 'construcao'` ("ativo" só quando o João aprovar).
- [ ] Ícone desenhado em `public/modules/<id>.svg`, no estilo dos outros: quadrado arredondado com
      gradiente nas cores do módulo e símbolo branco. Nada de emoji no lugar do ícone.
- [ ] **Voz:** idiomas usam a voz do idioma; todas as outras disciplinas usam `speechLang: 'pt-BR'`
      (decisão do João: tudo o que é falado também é falado nos outros módulos, em português).
- [ ] **Tema próprio** em `src/lib/flavor.ts`: idiomas usam `miller`; as outras disciplinas têm
      título do cartão do tempo, linhas com uma conta curiosa, pouso, medalhas de 1 h e 10 h e pelo
      menos 6 curiosidades **verificáveis** (nada inventado; na dúvida, deixe de fora).
- [ ] Núcleo do motor: `galaxy`, `hangar`, `cards`, `mistakes` e `progress` em `features`.
- [ ] Planeta com nome próprio para cada pacote em `src/data/galaxy.ts`.
- [ ] Docs: o módulo aparece em "O projeto" e no mapa deste arquivo, e numa seção de `docs/PLANO.md`.

**Motor compartilhado (vale para qualquer mudança):**
- [ ] O que muda por módulo é decidido no **registro** (`features`, `flavor`, `modes`, `speechLang`),
      nunca com `if (module.id === …)` ou `if (module.algumaCoisa)` espalhado pelas telas. Recurso
      só de alguns módulos vira um `Feature` novo e um cartão filtrado por `features` na tela inicial.
- [ ] Mesmo visual e mesmas regras de jogo em todos os módulos: não esconda placar, combo ou
      telas só num módulo. Se a ideia for boa, ela vale para todos; se for específica, vira `Feature`.
- [ ] Tela inicial enxuta: o botão principal abre a próxima etapa do plano "Hoje"; ferramenta nova entra
      num dos 4 grupos de `src/lib/homeGroups.ts` (cobrado em teste), nunca como cartão solto.
- [ ] Textos por disciplina em `src/lib/subject.ts` ou no tema; nada de "inglês" fixo no motor.
- [ ] Texto falado novo entra em `voiceTexts()` para ganhar voz gravada.

## Regras do produto

### Método compartilhado entre os módulos
- Todos os módulos rodam o MESMO motor (`src/App.tsx` e `src/lib/`). Toda ideia de aprendizado
  entra no motor e vale para todos; só fica num módulo o que é específico da disciplina, marcado em
  `features` no registro.
- Diferenças de texto por disciplina ficam em `src/lib/subject.ts`; não escreva "inglês" fixo em
  telas do motor.

### Filtro de metodologia (obrigatório para toda ideia nova)
Toda funcionalidade nova precisa servir a pelo menos um destes métodos; se não servir, proponha um
ajuste ou diga que não recomenda:
1. **Repetição espaçada** (FSRS): rever no momento certo, antes de esquecer.
2. **Prática de recuperação**: puxar da memória (digitar, falar, completar) vale mais que reconhecer.
3. **Input compreensível**: muito conteúdo um pouco acima do nível (histórias, cenas, áudio).
4. **Produção com correção**: falar e escrever, com feedback (chamada, diário, frases).
5. **Prática variada e intercalada**: formatos e assuntos misturados.

Gamificação: recompensa só para ações que fazem aprender (esforço vale mais que clique); errar nunca
é punido; competir só consigo mesmo; nada que incentive "passar de fase" sem aprender.

### Identidade e endereços internos
- Nome do app: **Alexandria**. Não renomeie chaves (`loop-english:v1`, `miller-hub:*`, `miller-minute:ai`), o marcador das cópias
  antigas, o UID do lembrete, o endereço nem o repositório.
- Cor, fonte e raio vêm dos tokens `--ren-*`. Cor fixa só nos desenhos do jogo (naves, planetas, ícones dos módulos).
- Endereços (`#nota=…`, `#cartao=módulo/id`) já publicados não mudam, e nunca levam texto escrito pelo João.
- Conteúdo ainda fechado aparece na busca sem o texto.

### Progresso e salvamentos (não perder dados)
- Cada módulo tem o próprio progresso no `localStorage`. A chave do inglês (`loop-english:v1`) e as
  dos outros módulos nunca mudam.
- Toda mudança no formato do progresso passa por `normalizeProgress` e continua lendo dados e
  salvamentos antigos (`src/lib/saves.ts`).
- Nunca mudar o texto em inglês (ou no idioma estudado) de um item já publicado: ele forma o id do
  progresso. Traduções e exemplos podem ser corrigidos. Pacotes novos entram no fim das listas.

### Conteúdo
- Livros: resumos com as nossas palavras, nunca trechos copiados da obra.
- Curiosidades (`flavor.ts`) precisam ser fatos verificáveis.
- Tema: idiomas usam o tema de Miller (Interstellar); música, livros e trabalho têm o seu.

### Recursos em teste (beta)
- **Técnicas de memória** (`src/lib/memory.ts`, tela `src/screens/Memory.tsx`): palácio da memória,
  ganchos para palavras teimosas (3+ erros) e salas de gênero (francês e italiano). Valem para todos
  os módulos. São reforço para criar a primeira lembrança; a revisão espaçada continua sendo o centro.
- **Para tirar do app:** `MEMORY_BETA_AVAILABLE = false` em `src/lib/beta.ts` (some de todas as
  telas; os dados `anchors` e `palace` do progresso ficam guardados). O João também pode desligar em
  Ajustes → Recursos em teste.
- Recurso beta novo segue o mesmo padrão: um interruptor em `beta.ts`, dados opcionais no progresso,
  **nasce ligado** (com selo "beta" no cartão) e o João desliga em Ajustes → Recursos em teste.

- **Letras de música** (`src/lib/lyrics.ts`, tela `src/screens/Lyrics.tsx`): input e tradução
  de versos nos idiomas, com cartões para revisão. O interruptor fica em Ajustes → Recursos em
  teste. As palavras das músicas entram na frente da fila de novas, e a música pode ser treinada sozinha.
  As letras coladas são dados privados do progresso e só podem ser lidas pela voz local do
  aparelho. O catálogo de gravações e o repositório público recebem apenas conteúdo autoral do app.
- **Dicionário offline** (`src/lib/dictionary.ts`, tela `src/screens/Dictionary.tsx`): inglês, francês
  e italiano → português, baixado uma vez (cache `alexandria-dict`) e usado sem internet. Também
  sugere a tradução das palavras que faltam nas letras de música. Os arquivos de `public/dict/` são
  gerados por `node scripts/dictionary.mjs` a partir de duas fontes abertas com licenças diferentes
  (Wiktionary, CC BY-SA, e MUSE, CC BY-NC); **cada fonte fica no seu arquivo** e o app junta as duas
  no aparelho. Nunca misture as duas num arquivo só. Ao regenerar, suba `DICTIONARY_VERSION` e mantenha
  `public/dict/CREDITOS.md`. Baixar as fontes exige acesso a `kaikki.org` e `dl.fbaipublicfiles.com`.

### Vozes, efeitos e offline
- Vozes da ElevenLabs (modelo e IDs em `voices.config.json`) são geradas SÓ pela publicação
  (`scripts/voices.mjs`) e guardadas no branch `voices`; só se gera o que falta. Todo texto falado
  novo precisa entrar em `voiceTexts()` (`src/lib/voiceTexts.ts`).
- O app baixa as vozes aos poucos (cache `alexandria-voices`); sem áudio gravado, usa a voz do celular.
- Efeitos sonoros são renderizados no aparelho (`sfx.ts`) e tocam pelo mesmo tipo de player das vozes.

### Segurança e segredos
- Nunca peça, mostre, grave ou versione chaves. Segredos ficam só no GitHub (`ELEVENLABS_API_KEY`,
  `CLOUDFLARE_*`, `VAPID_PRIVATE_KEY`, `PUSH_SUBSCRIPTION`) ou na Cloudflare (`ANTHROPIC_API_KEY`,
  `APP_ACCESS_CODE`). O endereço e o código da IA ficam só no aparelho do João.
- Nunca versionar `node_modules/`, `dist/`, `.env*`, `.voices/`, `public/voices/` ou logs.

### Qualidade
- Lógica de aprendizado em `src/lib/` como funções puras com testes.
- Acessibilidade (foco visível, teclado, rótulos, `aria-*`) e `prefers-reduced-motion` preservados.
- Funciona offline e no celular (Android e iPhone). Modo claro e escuro (`data-theme`).
- Evitar dependências novas; se forem necessárias, explicar no PR.
- Conversa, código, commits, PRs e documentação em português do Brasil.

## Específico de cada ferramenta

- **Codex:** siga este arquivo; ao terminar uma tarefa, abra o PR (ou deixe o diff pronto) com o
  modelo de PR. Se o ambiente não tiver internet para baixar vozes ou chamar APIs, não simule
  resultados: diga o que ficou para a publicação ou para o Claude.
- **Claude:** veja também `CLAUDE.md` (publicação via `gh api`, lembretes agendados).
