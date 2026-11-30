# Alexandria (com o módulo Miller Minute): instruções para o Claude

Central de aprendizado pessoal do João. PWA em React + Vite + TypeScript strict, sem backend.
Abre numa galeria de módulos (`src/screens/Hub.tsx`); o Miller Minute (inglês) é um deles, e há
francês, italiano, música, livros e trabalho. Plano e métodos em `docs/PLANO.md`.

## Central de módulos: o método é compartilhado

- Todos os módulos rodam o MESMO motor (`src/App.tsx` e `src/lib/`): revisão espaçada, formatos,
  viagens, galáxia, hangar, cartões próprios. Toda ideia ou melhoria de metodologia entra no motor
  e vale para todos os módulos. Só fica num módulo o que for específico da disciplina (ex.: IA de
  conversa, situações e cenas em inglês) e isso se marca em `features` no registro.
- Registro dos módulos: `src/data/modules/index.ts` (idioma da voz, formatos permitidos, pacotes,
  `storageKey`). Diferenças de texto por disciplina ficam em `src/lib/subject.ts`; não escreva
  "inglês" fixo em telas do motor.
- Cada módulo tem o próprio progresso. A chave do inglês (`loop-english:v1`) nunca muda.
- Salvamentos (`src/lib/saves.ts`, central → 💾): automáticos no celular (IndexedDB, ao abrir,
  antes de versão nova, ao sair e no fim da viagem) e cópia fora do celular (arquivo com todos os
  módulos). Toda mudança no formato do progresso precisa continuar lendo salvamentos antigos.
- Conteúdo de livros: resumos com as nossas palavras, nunca trechos copiados da obra.
- Tema de cada módulo (`src/lib/flavor.ts`): idiomas usam o tema de Miller (Interstellar);
  música, livros e trabalho têm o seu (cartão do tempo, pouso, medalhas de tempo e curiosidade do
  dia). A estrutura é a mesma; só o tema muda. Curiosidades precisam ser fatos verificáveis.
- Vozes (ElevenLabs, modelo e IDs em `voices.config.json`): geradas na publicação por
  `scripts/voices.mjs` para tudo que o app fala (`src/lib/voiceTexts.ts`) e guardadas no branch
  `voices` (só se gera o que falta). Ficam fora do pacote de atualização: o app baixa aos poucos
  (`src/lib/voiceStore.ts`, cache `alexandria-voices`) com progresso na central e status em Ajustes → Vozes. A chave fica só no segredo
  `ELEVENLABS_API_KEY` do GitHub, nunca no app nem no chat. Sem áudio gravado, usa a voz do celular.
  Texto falado novo precisa entrar em `voiceTexts()`.

- Conversa, código, commits e documentação em português do Brasil. Commits convencionais
  (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Staging por caminhos explícitos.
- Trabalhe em branch própria e entregue por pull request; nunca faça merge nem publique (deploy)
  sem o João pedir.
- Validação: `npm ci`, `npm run check`, `npm test`, `npm run build`. Nunca declarar testes
  aprovados sem executar. Testes automáticos não substituem o João testando no celular.
- Conteúdo: nunca mudar o texto em inglês de um item já publicado (forma o id do progresso);
  traduções e exemplos podem ser corrigidos. Novos pacotes entram no fim de `src/data/packs.ts`.
- Lógica de aprendizado fica em `src/lib/` como funções puras com testes.
- Preservar acessibilidade (foco visível, teclado, rótulos) e `prefers-reduced-motion`.
- Evitar dependências novas; se necessárias, explicar no PR.

## Filtro de metodologia (obrigatório para toda ideia nova)

Meta do João: conversar com estrangeiros em qualquer lugar, em ~6 meses, com 1h a 1h30 por dia
(30 a 40 min offline no metrô). Toda funcionalidade nova precisa servir a pelo menos um destes
métodos (pesquisa em `docs/PLANO.md`); se não servir, proponha um ajuste ou diga que não recomenda:

1. **Repetição espaçada** (FSRS): rever no momento certo, antes de esquecer.
2. **Prática de recuperação**: puxar da memória (digitar, falar, completar) vale mais que reconhecer.
3. **Input compreensível**: muito inglês um pouco acima do nível (histórias, cenas, áudio).
4. **Produção com correção**: falar e escrever, com feedback (chamada, diário, frases).
5. **Prática variada e intercalada**: formatos e assuntos misturados.

Regras da gamificação: recompensa só para ações que fazem aprender (esforço vale mais que clique);
errar nunca é punido; competir só consigo mesmo; nada de mecânica que incentive "passar de fase"
sem aprender (ex.: chutar alternativas). Na dúvida, prefira o que aumenta a recuperação ativa.
