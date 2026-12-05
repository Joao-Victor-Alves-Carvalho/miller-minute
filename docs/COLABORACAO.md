# Claude + Codex: como trabalhamos juntos

O João usa dois agentes no mesmo projeto: o **Claude** (Claude Code, numa sessão na nuvem ligada a
este repositório) e o **Codex** (ChatGPT Plus). Os dois podem fazer qualquer tarefa; as regras são
as mesmas (`AGENTS.md`). Este arquivo diz como dividir, como não pisar no trabalho do outro e como
passar o bastão.

## O ponto forte de cada um

| | Claude (Claude Code) | Codex (ChatGPT Plus) |
| --- | --- | --- |
| Memória | Sessão longa com o histórico de decisões e preferências do João | Começa cada tarefa do zero: depende de `AGENTS.md` e destes docs |
| Ciclo completo | Testa, abre o app num navegador em tela de celular, tira prints, abre PR, mergeia, dispara a publicação e confere os logs das vozes | Escreve, testa e abre PR no próprio ambiente; o merge e a publicação podem ficar com o Claude ou o João |
| Paralelismo | Uma linha de trabalho por vez nesta sessão | Várias tarefas em paralelo, cada uma isolada |
| Onde o João fala | Claude (app/web) | ChatGPT (app/web), inclusive pelo celular |
| Melhor para | Mudanças grandes no motor, UX com conferência visual, investigação de bugs no celular, conteúdo com cuidado pedagógico, publicação | Lotes bem delimitados: conteúdo em quantidade, testes, correções pontuais, refatorações pequenas, segunda opinião |

**Juntos rendem mais porque:**
- **Um revisa o outro.** Todo PR de um pode ser revisado pelo outro antes do merge. Dois modelos
  diferentes pegam erros diferentes.
- **Trabalham em paralelo.** Enquanto o Claude faz uma mudança grande no motor, o Codex adianta
  conteúdo (por exemplo, as leis 13 a 48 ou mais palavras de francês) em outra branch.
- **Os limites de uso são separados.** Quando o limite semanal de um aperta, o outro segue.
- **Nada se perde entre eles.** As decisões ficam no repositório (`AGENTS.md`, `docs/PLANO.md` e a
  descrição dos PRs), e não na memória de um só.

## Regras para não dar conflito

0. **Siga as rotinas do `AGENTS.md`** (início e antes do merge). O GitHub é a fonte da verdade: a
   memória de cada agente não sabe o que o outro fez.
1. **PR aberto = tarefa reservada.** Antes de começar, veja os PRs abertos. Ao começar algo que
   demora, abra cedo um PR em rascunho com o título do que você está fazendo.
2. **Branches:** `claude/<assunto>` e `codex/<assunto>`. Nunca faça push na branch do outro; sugira
   mudanças em comentário no PR.
3. **Arquivos quentes** (`src/App.tsx`, `src/screens/Session.tsx`, `src/styles.css`,
   `src/lib/progress.ts`): evite dois PRs mexendo neles ao mesmo tempo. Se acontecer, quem mergeia
   depois atualiza a branch e resolve o conflito.
4. **Versão** (`package.json`): cada PR sobe a sua. Se outro PR entrou antes com o mesmo número,
   atualize a branch e use o próximo.
5. **Passar o bastão:** a descrição do PR tem a seção "Para o próximo agente" (o que ficou pela
   metade, decisões, cuidados).
6. **Decisão nova do João** que vale para sempre entra em `AGENTS.md` (regra) ou `docs/PLANO.md`
   (histórico), no mesmo PR.

## Merge e publicação

- O CI roda em todo PR. Com ele verde, o agente pode fazer squash merge do próprio PR (autorizado
  pelo João). Se o agente não tiver permissão de merge, o PR fica pronto e o outro agente (ou o João)
  mergeia.
- A publicação no GitHub Pages é **acionada à mão** depois do merge: workflow `Deploy`
  (GitHub → Actions → Deploy → Run workflow, na `main`). Quem mergeou dispara. Se o Codex não
  conseguir, avisa no PR e o Claude ou o João dispara.
- A publicação gera só as vozes novas da ElevenLabs. A chave fica só no segredo do GitHub, e nenhum
  agente vê a chave.

## Como ligar o Codex (uma vez)

1. No Codex (chatgpt.com/codex), conecte o GitHub e escolha o repositório
   `Joao-Victor-Alves-Carvalho/miller-minute`.
2. Crie um ambiente para ele com o script de preparação `npm ci` e Node.js 22 ou superior, se a tela
   pedir.
3. Mande a mensagem abaixo uma única vez. Depois disso, é só pedir as tarefas.

### Primeira mensagem para o Codex (copiar e colar)

```
Você vai trabalhar comigo e com o Claude no repositório Joao-Victor-Alves-Carvalho/miller-minute
(a Alexandria, minha central de aprendizado). Leia o AGENTS.md e o docs/COLABORACAO.md, e use o
docs/PLANO.md quando precisar do histórico. Depois me responda, em poucas linhas e em português:
o que é o projeto, as regras que você vai seguir, como você e o Claude dividem o trabalho, quais
PRs estão abertos agora e quais ideias da lista "Próximas ideias" você sugere pegar. Não mude nada
ainda; espere minha primeira tarefa.
```

## Próximas ideias (lista viva)

Ideias combinadas com o João, sem dono fixo. Ao pegar uma, abra o PR em rascunho. Ao terminar, tire
daqui no mesmo PR.

| Ideia | Método | Precisa de algo do João? | Sugestão |
| --- | --- | --- | --- |
| Ativar a conversa com a IA (Chamada da Endurance): servidor na Cloudflare | Produção com correção | Sim: chaves da Anthropic e da Cloudflare | Claude (passo a passo com o João) |
| Cenas faladas offline: o João faz um papel; o outro fala com a voz gravada | Produção, input | Não | Claude |
| Livros: próximo livro escolhido pelo João | Repetição espaçada | Próximo livro | Codex |
| Anotações (fase 2): sugerir cartões com IA a partir de anotações selecionadas, inclusive trechos de manuais | Recuperação | Depende da IA ativa e da revisão do que poderá ser enviado | Qualquer um |
| Caderno de idiomas (fase 2): reconhecer frases em uma foto da página e montar a prévia | Recuperação | Depende da IA ativa | Qualquer um |
| Caderno de idiomas (fase 2): sugerir correções e explicar a escrita | Produção com correção | Depende da IA ativa | Qualquer um |
| Cópia automática do progresso na nuvem (usando o servidor da IA) | Proteção dos dados | Depende da IA ativa | Claude |

## Lições das revisões

Registro do que saiu do padrão e como evitar. Cada item virou regra no "Checklist de padrões" do
`AGENTS.md` e, quando possível, teste em `src/lib/standards.test.ts`.

### Revisão de 02/12/2026 (PRs #24 a #28, do Codex)

O que estava certo: modelo de PR, versão, testes, PRs separados por assunto, rotina antes do merge e
publicação conferida. O conteúdo de livros respeitou a regra de resumos com nossas palavras.

O que saiu do padrão nos módulos de estratégia, comunicação e psicologia (corrigido pelo Claude):

| Problema | Regra | Correção |
| --- | --- | --- |
| Sem voz (`speechLang: null`) | Disciplinas sem idioma falam em português | `speechLang: 'pt-BR'` |
| Emoji com gradiente no lugar do ícone (`ModuleIcon` com exceção) | Todo módulo tem SVG desenhado | 3 ícones em `public/modules/` e `ModuleIcon` sem exceção |
| Tema genérico "casos" sem curiosidades | Disciplina sem idioma tem tema próprio com curiosidades verificáveis | Temas `estrategia`, `comunicacao` e `psicologia` |
| Placar, combo e Progresso escondidos só nesses módulos (`showScore`, `features` sem `progress`) | Motor igual para todos; diferença só pelo registro | `showScore` removido; `progress` de volta |
| `module.caseArchive` testado em várias telas e botão grande no topo da tela inicial | Recurso específico vira `Feature` e cartão | Recurso `cases` e cartão na tela inicial; a apresentação foi para a tela dos casos |
| Módulos novos marcados como "Ativo" | "Ativo" só quando o João aprovar | `status: 'construcao'` |
| `AGENTS.md` sem os módulos novos | Docs atualizados no mesmo PR | Projeto, mapa e checklist atualizados |

### Revisão de 03/12/2026 (PRs #31 a #42, do Codex)

Leva noturna de 11 tarefas: tudo mergeado e publicado, CI verde, padrões respeitados (nenhum id
publicado mudou, conteúdo novo no fim das listas, 495 vozes novas sem falhas, recursos novos
registrados em `features` e com interruptor próprio, sem exceções por módulo nas telas).

Dois desvios (corrigidos pelo Claude):

| Problema | Regra | Correção |
| --- | --- | --- |
| Rádio Miller, treino de ouvido e repetir falas nasciam desligados (o João nem via) | Beta nasce ligado, com selo, e desliga em Ajustes (como as técnicas de memória) | `experimentEnabled` liga por padrão |
| Rádio usava a voz do celular para todo texto em português, mesmo os que têm voz gravada | Voz do celular só onde não há áudio gravado (aqui: a tradução em português) | Gravação usada sempre que existir |
