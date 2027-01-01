# Alexandria no ecossistema Renaissance (v2.48.0)

Relatório e HANDOFF da rodada de identidade. Base: `main` na 2.47.1 (`b055b4b`).

## Funcionalidades

| Objetivo | O que foi feito |
| --- | --- |
| Nome | Alexandria na interface, manifesto, notificações, lembrete de agenda, arquivos exportados e documentos. Miller Minute segue como o módulo de inglês e o nome histórico |
| Design System | Versão 0.2.0 em `public/renaissance`, commit `9678910` do `renaissance-design`. Cores, fontes, símbolo e ícones oficiais, claro e escuro |
| Busca | Central → **Buscar**. Sem acentos nem maiúsculas, todas as palavras, resultados por módulo e tipo, filtros e "Só o que é meu" |
| Endereços internos | `#nota=<id>` e `#<tipo>=<módulo>/<id>`, com o app aberto ou fechado. Com um módulo ou rascunho aberto, pergunta antes |
| Referências | Anotação ↔ cartão criado dela, conceito ↔ cartão, onde uma palavra aparece, cartões seus num texto e links colados em anotações (nos dois sentidos) |
| Guardados | "Guardar para rever" em qualquer ficha. A lista esconde a resposta até você pedir |
| Caixa de recebidos | Só a base isolada (`src/lib/captureInbox.ts`), desligada |

Tipos de endereço: `nota`, `cartao`, `musica`, `escrita`, `conceito`, `historia`, `conversa`, `roteiro`, `caso`.
Cartão próprio tem a frase no identificador; no endereço vai só uma assinatura dela (`~…`).

## Compatibilidade

- **Não mudaram:** endereço do app, chaves do progresso, formato das cópias, ids de conteúdo, vozes, dicionários, bancos
  do navegador, `id`/`start_url`/`scope` do manifesto e o servidor (`worker/`).
- **Campo novo:** `saved`, opcional, no progresso de cada módulo. Entra nas cópias e na junção entre abas. A 2.47.1 o ignora
  e o preserva (testado).
- **Chave auxiliar nova:** `alexandria:linhagem:<módulo>:antes`. Corrige um defeito da 2.47.1: com um módulo aberto em outra aba,
  um item apagado podia voltar. Nada se perdia. Motivo em `docs/ESTABILIZACAO-PERSISTENCIA.md`. Fica fora das cópias.
- **Rollback:** publicar de novo a `main` anterior. A versão antiga abre, grava e mantém os dados novos.

## Como foi testado (só dados fictícios)

- Testes de unidade, tipos e build; `scripts/e2e-persistencia.mjs`, `scripts/e2e-identidade.mjs` e `scripts/e2e-webkit.mjs`.
- Atualização real 2.47.1 → 2.48.0 pelo service worker no mesmo endereço, 9 módulos comparados campo a campo, e volta à 2.47.1.
- Conferência antes da publicação: app servido na subpasta `/miller-minute/`, sem arquivo faltando nem pedido para fora; cartão e
  música apagados não voltam (outra aba, reabertura, offline); cópia nova sem o que foi apagado e "Substituir" nos dois sentidos.
- iPhone 15 (em pé e deitado) e Galaxy Tab S6 Lite: **tamanho de tela emulado no Chromium**, com largura, contraste AA e toque.
- WebKit: motor real (WebKitGTK 2.52) no Linux. **Não é o Safari do iPhone**: falta conferir nos aparelhos.

## Limitações

- **Ícone no iPhone:** o app instalado mantém o ícone antigo. Não remova o app para trocá-lo: isso pode apagar o progresso.
- No iPhone, um link tocado em outro app abre no Safari, que tem um armazenamento separado do app instalado. Lá o conteúdo do
  João pode não aparecer. Nesse caso, cole o link na **Busca** do app instalado. Referências dentro do app funcionam normalmente.
- Endereços de conteúdo próprio só abrem nos aparelhos que têm esse conteúdo.
- "Abrir no módulo" leva à tela do item; em textos do diário, leva à tela do diário.
- A busca não inclui gravações de voz, o dicionário offline, o palácio da memória nem os relatos do Voo de teste.
- "Aparece em" compara palavras iguais: não reconhece plurais nem conjugações.
- Duas abas que gravam no mesmo milésimo de segundo continuam um limite do `localStorage`.

## Caixa de recebidos: auditoria

Hoje existe só `#anotar=` (compartilhar do Android): preenche o formulário, e o texto se perde se o app fechar antes de salvar.
Para capturas de outros apps, isso não basta. A base preparada usa um banco próprio (`alexandria-recebidos`):

- a entrega só conta como guardada quando a transação termina; transação cancelada não deixa resto;
- repetir a mesma entrega não duplica; conteúdo diferente com o mesmo id é recusado e o primeiro fica;
- só acrescenta, e não toca no progresso.

Um teste garante que nenhum arquivo do app a importa e que não existe endereço de recebimento.

**Falta, depois da aprovação dos contratos:** transporte e verificação de origem; passar da caixa para anotação com o
mesmo id, sem duplicar; incluir a caixa nas cópias (ela **não** entra hoje); decidir retenção e limpeza.

## Nomes de módulos

| Módulo | Conflito | Proposta (nada foi renomeado) |
| --- | --- | --- |
| Minute Ágora (comunicação) | Ágora é um aplicativo independente do ecossistema | **Minute Pórtico** |
| Minute Bússola (estratégia) | Nome já usado por outro aplicativo | **Minute Timoneiro** |

Se aprovado, muda só o texto exibido (`name` em `src/data/modules/index.ts`, ajustando as citações). `id`, `storageKey`, pacotes e
casos ficam, então cartões, progresso, cópias e links continuam valendo.

## Publicação (só com autorização do João)

1. João salva uma cópia em 💾 Salvamentos, em cada aparelho.
2. Squash merge do PR #78 com o CI verde. Não aciona o servidor: nada muda em `worker/`.
3. Workflow `Deploy` na `main`. **Não** rodar "Deploy do servidor da IA".
4. Conferir o endereço publicado e a versão 2.48.0 no rodapé (fechar e abrir o app, se preciso).
5. Problema? Reverter o commit do merge por PR e rodar o `Deploy` de novo: os dados continuam legíveis.

A sincronização só age com endereço e código do servidor salvos nos Ajustes, e esse servidor nunca foi publicado. Esta versão não
muda isso. "Juntar" uma cópia antiga é uma união: itens apagados depois dela podem voltar. Para evitar, use "Substituir".

## HANDOFF

- **Estado:** pronto para revisão no PR. Sem merge, sem publicação, sem servidor ou sincronização ligados.
- **Atualizar o Design System:** no `renaissance-design`, `node scripts/incorporar.mjs alexandria <repo>/public/renaissance`, e
  depois o mesmo com `--verificar`. Nunca editar os arquivos copiados.
- **Tipo de conteúdo novo:** `CONTENT_KINDS` (`links.ts`), `moduleEntries` e `KIND_LABELS` (`library.ts`), `contentScreen.ts`.
- **Decisões do João:** nomes dos dois módulos; aprovar os contratos antes de ligar a caixa; autorizar merge e publicação.
