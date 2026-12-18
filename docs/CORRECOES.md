# Correções e melhorias em relação à v1

Prioridade: **A** = fazer na primeira entrega · **B** = logo em seguida · **C** = quando der.

## Correções (bugs da v1)

| Id | Prioridade | Problema na v1 | Correção na v2 |
|---|---|---|---|
| C-01 | A | As fontes padrão do jsPDF (Helvetica, WinAnsi) não têm todos os caracteres: `m²` saía como `m`, e a v1 contornou convertendo para `m2`. A função `pt()` também apaga em silêncio qualquer caractere fora do Latin-1 (emoji, símbolos) | Embutir uma TTF Unicode via `addFileToVFS`/`addFont`. Tahoma é a fonte da unidade, mas é licenciada: carregar `assets/fonts/tahoma.ttf` **se existir localmente** (no `.gitignore`) e, se não existir, usar uma fonte livre parecida (ex.: DejaVu Sans ou Noto Sans). Remover `pt()` |
| C-02 | A | Assinatura num quadro de 150 px no meio da página: o traço briga com a rolagem e fica pequeno no celular | Tela cheia de assinatura (ESPECIFICACAO §2) |
| C-03 | A | Rascunho em localStorage: com fotos, estoura a cota (~5 MB) e salva sem as fotos | IndexedDB com fotos em Blob |
| C-04 | A | Só existe **um** rascunho por aparelho. "Nova vistoria" apaga o anterior | Lista de vistorias (etapa 0) |
| C-05 | A | Envio só pelo conector do Gmail do Claude, que não existe fora do artefato | Web Share API com arquivo + fallback (ESPECIFICACAO §5) |
| C-06 | B | O `capture` não estava no input de arquivo, então a câmera não abria direto. A orientação EXIF também não era tratada | Botões separados para câmera e galeria; corrigir EXIF (`createImageBitmap(file,{imageOrientation:'from-image'})`) |
| C-07 | B | `fresh()` roda antes de `apply()` e dispara `save()` com estado vazio. Funciona por causa do debounce de 400 ms, mas é frágil | Inicialização explícita: carregar → hidratar → só então ligar o salvamento automático |
| C-08 | B | O snapshot de recarga (`claude.hot`) descarta as fotos acima de 6 | Não se aplica fora do artefato; remover o código de `claude.hot` e de `claude.use` |
| C-09 | B | A numeração das seções muda entre o PDF do cliente e o interno, porque a seção interna entra no meio | Avaliação interna como **última** seção do PDF interno, para os números coincidirem |
| C-10 | B | Assinatura do declarante continua válida mesmo se os dados mudarem depois | Invalidar e pedir nova assinatura (ESPECIFICACAO §2) |
| C-11 | C | Nenhuma validação antes de gerar o PDF | ESPECIFICACAO §6 |
| C-12 | C | O campo "Vistoriador" é um texto único ("Nome – CREA"), quebrado com `split(' – ')` para montar a assinatura | Campos separados: nome, registro profissional e unidade, guardados num perfil do usuário |

## Melhorias para uso no celular

| Id | Prioridade | Melhoria |
|---|---|---|
| M-01 | A | Etapas com barra fixa embaixo (Voltar · Salvar · Próximo) e progresso no topo |
| M-02 | A | Alvos de toque ≥ 48 px, campos com 16 px (evita o zoom do iOS), `inputmode` e `autocomplete` certos, teclado numérico para OS, CPF e telefone |
| M-03 | A | Funcionar offline (PWA instalável, service worker, ícone na tela inicial) |
| M-04 | B | Perfil do vistoriador salvo uma vez (nome, CREA, unidade e assinatura reutilizável, opcional) |
| M-05 | B | Ditado por voz nos campos longos (relato, descrição técnica), usando o teclado do sistema ou a Web Speech API onde houver |
| M-06 | B | Prévia do PDF antes de compartilhar (renderizar a 1ª página com pdf.js ou abrir num visualizador) |
| M-07 | C | Importar o rascunho da v1: ler o JSON da chave `ovms-vistoria-prelim-v1` do localStorage, se a v2 for servida na mesma origem (provavelmente não; então, um botão "Importar JSON") |
| M-08 | C | Exportar e importar uma vistoria em JSON (backup e troca de aparelho) |
| M-09 | C | Modo escuro na interface; o PDF continua preto no branco |

## Pendências que dependem do usuário

- Alinhar os campos ao formulário oficial **Anexo A da NTS0216** (o usuário pode mandar foto ou PDF do modelo).
- Confirmar a fonte (Tahoma licenciada ou substituta livre).
- Repositório público ou privado; onde publicar.
- O que é o "novo padrão" a seguir (stack, pastas, convenções).
