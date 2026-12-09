# Dicionário offline: fontes e licenças

Arquivos gerados por `scripts/dictionary.mjs`. Cada fonte fica no seu próprio arquivo (as licenças
não podem ser misturadas num arquivo só); o app junta as duas no aparelho, na hora da consulta.

| Arquivos | Fonte | Licença |
| --- | --- | --- |
| `en.wikt.txt`, `fr.wikt.txt`, `it.wikt.txt` | Wiktionary em português (https://pt.wiktionary.org), extraído pelo wiktextract e publicado em https://kaikki.org/ptwiktionary/ | CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/) |
| `en.muse.txt`, `fr.muse.txt`, `it.muse.txt` | MUSE, dicionários bilíngues da Facebook Research (https://github.com/facebookresearch/MUSE) | CC BY-NC 4.0 (https://creativecommons.org/licenses/by-nc/4.0/) |

Alterações feitas a partir das fontes: seleção de palavras simples, minúsculas, remoção de traduções
idênticas à palavra original, limite de quatro traduções por palavra e definições encurtadas.
Uso pessoal e não comercial.
