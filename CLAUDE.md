# CLAUDE.md — Vistoria Preliminar de Sinistro (OVMS)

Leia também `docs/ESPECIFICACAO.md` (funcional) e `docs/CORRECOES.md` (bugs da v1 e melhorias, por prioridade).

## Contexto

O engenheiro da Divisão de Manutenção e Serviços de São José dos Campos (OVMS) da Sabesp faz vistorias preliminares de sinistro na casa ou no estabelecimento do cliente (refluxo de esgoto, vazamento, falta de água, obra da Sabesp). O app registra no local e gera o PDF para o cliente e uma via interna. Depois vêm o questionário de apuração de responsabilidade e o parecer técnico. O relatório **não reconhece responsabilidade**.

Uso principal: **celular, ao ar livre, com sol na tela, uma mão só**. Qualquer mudança de interface deve manter alto contraste (preto no branco), letras ≥ 17 px, alvos de toque ≥ 48 px e campos com 16 px ou mais (evita zoom no iOS).

## Stack

Vite + TypeScript sem framework (`src/ui/dom.ts` tem o `h()`), jsPDF + jspdf-autotable, `idb` (IndexedDB), `signature_pad`, `vite-plugin-pwa`. Testes: Vitest (`tests/unit`) e Playwright em 390×844 (`tests/e2e`).

## Regras de negócio que não podem se perder

- O PDF do cliente **nunca** contém a "Avaliação preliminar (uso interno)". No interno ela é a **última** seção, depois das assinaturas, para a numeração coincidir.
- Os dois PDFs terminam com a ressalva fixa (`RESSALVA` em `src/model.ts`), não editável.
- Danos têm situação (Constatado, Constatado parcialmente, Não constatado, Preexistente). Preexistentes saem como "não decorrentes do evento informado".
- Declarante pode não assinar: o PDF registra "Não assinou: motivo".
- A assinatura do declarante guarda um resumo (`hash`) do conteúdo que ele leu. Se o conteúdo visível ao cliente muda, ela é invalidada e não sai no PDF.
- Cabeçalho e rodapé no padrão do modelo oficial da OVMS (o mesmo das notas técnicas e dos relatórios fotográficos): linha da Companhia, título e OS centralizados em ciano Sabesp (`#12D0FF`), logo à direita; rodapé com fio ciano, bloco institucional da OVMS e "Página x de y". Títulos de seção em ciano; corpo e tabelas em preto no branco.
- O PDF não traz o CREA (registro profissional) do vistoriador: só nome e unidade.
- Envio só por **Gerar e compartilhar** (folha de compartilhamento do celular com o PDF anexado). Não há envio por e-mail nem `mailto:`; sem suporte a compartilhar arquivos, o PDF é baixado.
- A assinatura **não** usa tela cheia: no Chrome ela mostra o aviso "Para sair da tela cheia…" por cima da área de assinatura.
- Nome do arquivo: só letras sem acento, números, espaço, `.`, `_`, `-` (o Chrome troca nomes com acento por "download").

## Dados e privacidade (LGPD)

- Nada vai para servidor. Nunca versionar vistorias, PDFs, backups ou fotos reais; amostras usam dados fictícios.
- O repositório é **público**. O logo da Sabesp (`assets/logo_sabesp.jpg`) foi versionado com autorização do usuário. A Tahoma (licenciada) nunca vai para o git.

## Como trabalhar

- A cada publicação (merge na `main`), subir a versão em `package.json` (`2.5.0` → `2.6.0`). A tela inicial e o Perfil mostram "Versão 2.5 | Última atualização: dd/mm/aaaa", como nos outros apps da OVMS; a data é a do build. O cache do app se renova sozinho (arquivos com hash e service worker do vite-plugin-pwa), sem `?v=` manual.
- `npm test` e `npm run test:e2e` antes de cada commit. O e2e gera capturas em `tests/saida/telas/` para mostrar ao usuário.
- Textos da interface e do PDF em português do Brasil. Commits pequenos, mensagens em português.
