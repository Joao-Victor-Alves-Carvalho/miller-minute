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
| Rádio Miller: sessão só de áudio, mãos livres | Recuperação, repetição espaçada | Não | Claude ou Codex |
| Mais episódios em inglês acima do nível (continuação da tripulação, cenas do dia a dia) | Input compreensível | Não | Codex (conteúdo em lote) |
| Música: treino de ouvido (intervalos e acordes gerados no aparelho) | Recuperação | Não | Codex |
| Livros: leis 13 a 48 em resumos próprios; próximo livro escolhido pelo João | Repetição espaçada | Próximo livro | Codex |
| Francês e italiano: próximos pacotes de palavras | Repetição espaçada | Não | Codex |
| Trabalho: transformar trecho de manual em cartões com IA | Recuperação | Depende da IA ativa | Qualquer um |
| Cópia automática do progresso na nuvem (usando o servidor da IA) | Proteção dos dados | Depende da IA ativa | Claude |
