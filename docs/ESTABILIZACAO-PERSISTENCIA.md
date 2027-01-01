# Estabilização da persistência (v2.47.1)

Correção de defeitos que já existiam, feita antes de qualquer integração com o Renaissance. Nenhum
contrato, dado externo ou rota nova foi criado, e o servidor (`worker/`) não mudou.

## O que estava errado

| # | Defeito | Causa |
| --- | --- | --- |
| 1 | Anotação sumia com duas abas abertas | Cada aba gravava a sua memória inteira por cima do que estava guardado |
| 2 | Versão antiga apagava dados novos ao sincronizar | `parseSave` e `collectSave` descartavam módulos e campos gerais desconhecidos; vários `normalize…` descartavam campos novos |
| 3 | Formato futuro era lido como se fosse o atual | O número de versão não era conferido |
| 4 | Restauração sem espaço deixava metade de cada lado | As gravações não eram desfeitas em caso de erro |
| 5 | Progresso ilegível era substituído por um vazio | O módulo abria zerado e gravava por cima |
| 6 | Falha ao gravar não avisava | O erro era ignorado |

## O que mudou

- **`src/lib/progressStore.ts` (novo):** antes de gravar, a aba lê o que está guardado. Se outra aba
  mudou algo, junta as duas com as **mesmas regras da sincronização** (`mergeProgress`). A chave
  `alexandria:linhagem:<módulo>` anota de quais estados aquele veio; sem ela, vale a união, que não apaga nada.
  Desde a 2.48.0 a mesma anotação também é gravada **antes** do progresso (`…:antes`): a outra aba podia ler o
  progresso novo ainda sem a linhagem e trazer de volta um item apagado (nada se perdia, mas a exclusão era desfeita).
- **`src/lib/saveFormat.ts` (novo):** módulos e campos gerais desconhecidos ficam guardados
  (`alexandria:versao-nova`), saem nas cópias e voltam na sincronização. Formato com versão maior é
  recusado inteiro, com aviso para atualizar o app.
- **Anotações nunca somem numa junção.** Nenhuma tela apaga anotações, então a falta de uma só pode vir
  de uma versão que não a entendeu.
- **Restauração é tudo ou nada.** Progresso ilegível é copiado para `alexandria:ilegivel:<módulo>:<id>`
  antes de qualquer gravação. Se não couber, nada é gravado por cima.
- **Avisos** na tela do módulo quando não dá para salvar ou ler.
- **Uma aba sincroniza por vez** (`navigator.locks`, quando existe).

O formato do progresso, as chaves existentes, os ids e o protocolo do servidor continuam iguais. Nenhuma
dependência foi adicionada.

## Evidências

| Verificação | Resultado |
| --- | --- |
| Testes que reproduzem os defeitos, no código anterior | 9 de 9 falharam (commit `test:` desta branch) |
| Suíte completa com a correção | 344 testes passando (eram 325), em 39 arquivos |
| Tipos (app e servidor) e build | Sem erros |
| Proteções removidas de propósito, uma a uma | 9 de 10 detectadas. A décima é só um atalho: sem ela, o caminho normal dá o mesmo resultado |
| Código real da v2.47.0 sincronizando com o novo, no servidor simulado | A versão antiga removeu módulo, campo e anotação; a nova devolveu tudo; 10 de 10 respostas contadas |
| Navegador, com as duas versões no mesmo endereço | Todos os casos abaixo passaram |

Casos no navegador (`scripts/e2e-persistencia.mjs`, no Chromium, com dados fictícios):

- **Duas abas:** na versão publicada a anotação some; na nova, fica. Abas iguais param de gravar.
- **Atualização:** a aba aberta passa da versão antiga para a nova sem perder nada.
- **Offline:** abre, anota, muda um ajuste e recarrega sem internet.
- **Queda:** navegador morto no meio de uma sessão; as respostas já gravadas continuam.
- **Importar e exportar:** juntar, substituir, recusar formato futuro e manter o que é desconhecido.
- **Rollback:** a versão antiga volta ao ar sobre os dados gravados pela nova e lê as cópias dela.

Para repetir: compile a versão publicada e a nova em pastas separadas e rode
`node scripts/e2e-persistencia.mjs <dist antigo> <dist novo>`.

## Compatibilidade na sincronização

A correção não exige mudança no servidor. O limite é outro: **as versões 2.46.0 e 2.47.0 já instaladas
continuam descartando o que não conhecem.** O aparelho atualizado devolve os dados na próxima sincronização,
mas só se ainda os tiver.

O servidor nunca foi publicado, portanto isso ainda não pode ter acontecido com os dados do João. Ordem segura:

1. Publicar esta versão e abri-la em **todos** os aparelhos.
2. Só então publicar o servidor e ativar a sincronização.

**Opção futura, não implementada e que depende de aprovação:** o aparelho informar a versão do formato em
`sync-get` e `sync-put`, e o servidor recusar gravações de versões abaixo de um mínimo. Seria uma mudança
aditiva: quem não informa a versão continuaria aceito até o mínimo ser ativado.

Regras para versões futuras:

- Dado novo entra como **campo novo**, não como valor novo de um campo antigo. Um valor desconhecido em tipo de
  missão ou etapa de voo ainda é descartado ou corrigido.
- Mudança incompatível aumenta `v` (ou `version`): aparelhos antigos recusam em vez de estragar.
- Módulo novo segue o padrão `miller-hub:<id>:v<n>`.

## Riscos remanescentes

| Risco | Tamanho | Observação |
| --- | --- | --- |
| Aba ainda na versão antiga | Baixo | A aba nova, se aberta, recupera. Com ela fechada, a antiga pode gravar por cima. O app recarrega sozinho ao atualizar, e anotações feitas pela central ficam nos salvamentos automáticos |
| Duas abas gravando no mesmo instante | Muito baixo | Anotações e cartões são preservados. Em disputas repetidas na mesma fração de segundo, um contador pode variar |
| Item apagado que volta | Baixo | Sem estado em comum conhecido, a união prefere manter a apagar |
| Queda do sistema nos últimos segundos | Baixo | O navegador leva alguns segundos para passar o `localStorage` ao disco |
| Rota, aparência e interruptores | Baixo | Entre abas, ainda vale a última escolha |
| Tempo de gravação | Baixo | Progresso fictício de 578 KB, no computador: 2,2 ms antes, 3,7 ms agora. Com duas abas mudando juntas, 94,0 ms para gravar nas duas. Conferir a fluidez no celular |
| Mais espaço usado | Muito baixo | Cerca de 2 a 4 KB por módulo; o progresso ilegível guardado não é apagado sozinho |
| iPhone e Galaxy Tab | A validar | Os testes usaram Chromium no computador |
| Servidor real na Cloudflare | A validar | Nunca publicado |

Outros sites no mesmo endereço `github.io` ainda podem apagar os arquivos offline da Alexandria. Essa
correção está sendo tratada nos repositórios deles.

## Rollback

1. Reverter o merge na `main` com um PR (`git revert`) e publicar pelo workflow `Deploy`.
2. Os aparelhos voltam sozinhos à versão anterior na próxima abertura com internet.
3. **Não há migração para desfazer.** O progresso está no mesmo formato, e a versão anterior o lê e grava
   (testado). As chaves novas são ignoradas por ela e podem ficar.

Ao voltar, os defeitos retornam: use uma aba só e não ative a sincronização. Por segurança, faça antes uma cópia
em **Salvamentos → Salvar cópia agora**; a versão anterior lê essa cópia (testado).
