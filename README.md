# Alexandria

*A biblioteca acesa.* Biblioteca pessoal de conhecimento, aprendizado e estudos do ecossistema **Renaissance**:
idiomas, música, livros e cartões próprios, com repetição espaçada e prática de recuperação. É um app
instalável (PWA) no Android e no iPhone; funciona offline, sem conta e sem servidor.

**De onde veio:** nasceu como **Miller Minute**, um quiz de inglês em homenagem ao filme Interestelar (no planeta
de Miller, uma hora vale sete anos). Esse continua sendo o nome do módulo de inglês, e também aparece no endereço,
no repositório e em chaves internas: mudá-los apagaria progresso ou quebraria a instalação.

**App publicado:** https://joao-victor-alves-carvalho.github.io/miller-minute/

Plano, métodos e regras do agendamento: [docs/PLANO.md](docs/PLANO.md). Identidade, links internos e
compatibilidade: [docs/RENAISSANCE.md](docs/RENAISSANCE.md).

A marca e os símbolos em `public/renaissance/marca` têm todos os direitos reservados; as fontes usam a licença OFL
(textos em `public/renaissance/fonts`).

## Rodar no computador

Requer Node.js 22 ou superior.

```bash
npm ci
npm run dev        # abre em http://localhost:5173
npm run check      # TypeScript
npm test           # testes da lógica
npm run build      # gera dist/
```

## Instalar no celular

O app precisa estar publicado num endereço HTTPS. Pelo GitHub Pages:

1. No plano gratuito, o Pages exige repositório **público** (Settings → General → Change visibility).
2. Settings → Pages → Source: **GitHub Actions**.
3. Aba Actions → **Deploy** → Run workflow. O app fica em https://joao-victor-alves-carvalho.github.io/miller-minute/.
4. **Android (Chrome)**: abrir o endereço → menu ⋮ → **Instalar app**.
   **iPhone (Safari)**: abrir o endereço → Compartilhar → **Adicionar à Tela de Início**.

O progresso fica salvo no aparelho; atualizações do app chegam sozinhas e não apagam o progresso.

**Como atualizar**: abra o app com internet. Ele baixa a versão nova em segundo plano e recarrega
sozinho em alguns segundos (às vezes é preciso fechar e abrir de novo). A versão aparece no rodapé
da tela inicial.

**Notificações (12h e 21h)**: uma tarefa agendada do GitHub Actions
(`.github/workflows/notify.yml`) envia um lembrete por volta do meio-dia e das 21h (Brasília).
Configuração única:
1. No app instalado: Ajustes → Notificações → **Ativar notificações** → **Copiar código de inscrição**.
2. No GitHub: Settings → Secrets and variables → Actions → New repository secret:
   - `PUSH_SUBSCRIPTION`: o código copiado (para vários aparelhos, use uma lista JSON `[{...}, {...}]`);
   - `VAPID_PRIVATE_KEY`: a chave privada VAPID (a pública está em `src/lib/push.ts`).
3. Para testar: aba Actions → **Notificações** → Run workflow.

O GitHub pode atrasar tarefas agendadas em alguns minutos e pausa as agendadas de repositórios sem
atividade por 60 dias (basta reativar na aba Actions). No iPhone, só funciona com o app instalado
na Tela de Início (iOS 16.4+). As mensagens ficam em `src/lib/pushMessages.ts`.

**IA (Chamada da Endurance, diário e frases)**: o app conversa com o Claude Haiku 5.5 por meio
de um servidor próprio na Cloudflare Workers (pasta `worker/`), que guarda a chave da API.
Configuração única:
1. Anthropic: console.anthropic.com → crédito e **teto de gasto mensal** (Limits) → criar uma
   chave de API só para este app. Ative a verificação em duas etapas.
2. Cloudflare (plano gratuito): criar um API token com o modelo "Edit Cloudflare Workers" e
   anotar o Account ID.
3. GitHub → Settings → Secrets and variables → Actions: `CLOUDFLARE_API_TOKEN` e
   `CLOUDFLARE_ACCOUNT_ID`. Depois, aba Actions → **Deploy do servidor da IA** → Run workflow.
4. Cloudflare → Workers → `miller-minute-ai` → Settings → Variables and Secrets → dois
   **Secrets**: `ANTHROPIC_API_KEY` (a chave) e `APP_ACCESS_CODE` (um código longo inventado).
   A chave nunca passa pelo GitHub nem pelo app.
5. No app: Ajustes → Servidor da IA → endereço `miller-minute-ai.SEU-SUBDOMINIO.workers.dev` +
   o código de acesso → **Salvar e testar** (o teste não gasta crédito).

**Só para sincronizar aparelhos e guardar cópias na nuvem**, pule o passo 1 e, no passo 4, crie apenas
`APP_ACCESS_CODE`: a chave da Anthropic só é necessária para a IA. No passo 5, use o mesmo endereço e o
mesmo código em cada aparelho.

O servidor só atende quem envia o código de acesso, só responde às origens do app e limita o
tamanho das conversas. O diário e as frases capturadas funcionam offline: ficam numa fila e são
corrigidos quando a internet volta.

**Microfone**: no Android (Chrome), o reconhecimento de voz usa o serviço do Google e precisa de
internet. Se o navegador não tiver reconhecimento de voz, as perguntas de falar não aparecem.

## Estrutura

- `src/data/` — pacotes de conteúdo (`pack1.ts`: 387 palavras e frases essenciais).
- `src/lib/` — lógica pura e testada: agendamento Leitner, montagem da sessão, alternativas,
  correção da resposta digitada, progresso.
- `src/screens/` — telas: Início, Sessão, Resultado, Palavras.
- `src/components/` — aurora de fundo, confete, ícones, botão de áudio.
