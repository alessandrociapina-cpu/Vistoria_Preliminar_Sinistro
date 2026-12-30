# Especificação funcional — Vistoria Preliminar de Sinistro v2

Base: versão 1 em `legacy/index.html`. Campos com `id` entre crases são os ids usados na v1. Reaproveite os nomes no modelo de dados para facilitar a migração de rascunhos (ver CORRECOES M-07).

## 1. Fluxo no celular (etapas)

Um assistente em etapas, com barra de progresso no topo e uma barra fixa embaixo: **Voltar · Salvar · Próximo**. Cada etapa cabe em uma ou duas telas. O usuário pode pular etapas e voltar a qualquer uma pela lista de etapas.

| # | Etapa | Conteúdo |
|---|---|---|
| 0 | Minhas vistorias | Lista das vistorias do aparelho (OS, endereço, data, status: rascunho / PDF gerado / enviado). Nova, retomar, duplicar, excluir |
| 1 | Identificação | OS `os`, protocolo `prot`, data `dtv` e hora `hrv` da vistoria (preenchidas com o momento atual), data da ocorrência informada `dto`, vistoriador `vist`, acompanhante `acomp` |
| 2 | Declarante | Nome `dnome`, RG/CPF `ddoc`, telefone `dtel`, e-mail `demail`, vínculo com o imóvel `dvinc`, código do cliente/titular `dtit` |
| 3 | Imóvel | Logradouro `end`, número `num`, complemento `comp`, bairro `bairro`, município `mun` (padrão "São José dos Campos – SP"), uso `uso`, tipologia `tip`, idade aproximada em anos `idade`, estado de conservação `cons` (Bom, Regular, Ruim), soleira em relação à via `sol` e, quando acima ou abaixo da via (soleira positiva ou negativa), o desnível em metros `solm` |
| 4 | Ocorrência informada | Natureza (múltipla escolha), outra natureza `nout`, relato do declarante `relato`, OS relacionadas `oss` |
| 5 | Constatações | Lista de verificação (Sim / Não / Não se aplica / Não verificado) e descrição técnica `desc` |
| 6 | Danos | Lista de danos (tipo, local, descrição, quantidade/medida, situação) e condições preexistentes `pre` |
| 7 | Fotos | Câmera ou galeria, legenda, reordenar, remover |
| 8 | Observações | Observações gerais `obs`, orientações ao declarante `orInc` + `orTxt`, avaliação interna `inexo`, `iporte`, `iobs` |
| 9 | Assinaturas | Vistoriador, declarante, "não assinou" `nass` + motivo `nmot` |
| 10 | Revisão e envio | Resumo com pendências, prévia do PDF, gerar PDF do cliente ou interno, compartilhar |

### Listas fixas

**Natureza da ocorrência:** Retorno / refluxo de esgoto · Vazamento de água (rede, ramal ou cavalete) · Obra ou serviço executado pela Sabesp · Extravasamento de reservatório ou PV · Danos a veículo · Outra.

**Constatações:** Caixa de inspeção existente e acessível · Tampa da caixa de inspeção vedada · Dispositivo antirrefluxo (válvula de retenção) instalado · Águas pluviais ligadas ao esgoto · Soleira abaixo do nível da via · Vestígios do evento no local (marcas, umidade, resíduos) · Serviço da Sabesp executado no local ou próximo · Anormalidade aparente na rede ou no ramal.

**Vínculo:** Proprietário(a) · Inquilino(a) · Síndico(a)/administrador(a) · Familiar/ocupante · Representante · Outro.

**Uso:** Residencial · Comercial · Misto · Industrial · Público · Condomínio.

**Tipologia:** Casa térrea · Sobrado · Apartamento · Edifício · Galpão · Terreno · Outra.

**Tipo de dano:** Edificação · Conteúdo (móveis, eletrodomésticos) · Veículo · Outro.

**Situação do dano:** Constatado · Constatado parcialmente · Não constatado · Preexistente.

### Textos padrão

Orientações ao declarante (editável, vem preenchido):

> 1. Esta vistoria registra as condições encontradas e o relato do declarante. A responsabilidade será apurada pela Sabesp, que comunicará o resultado ao interessado.
> 2. Guarde fotos, vídeos, notas fiscais e outros registros dos danos e dos bens atingidos.
> 3. Se precisar fazer reparos urgentes de segurança ou higiene, fotografe antes e depois e guarde os comprovantes.
> 4. Se a apuração reconhecer a responsabilidade da Sabesp, a documentação e os orçamentos necessários serão solicitados por carta.

Ressalva final (fixa, nos dois PDFs):

> Este relatório registra as condições constatadas na vistoria preliminar e as informações prestadas pelo declarante. Não constitui reconhecimento de responsabilidade da Sabesp, que será objeto de apuração técnica e administrativa.

Não há envio por e-mail na v2: o PDF sai pelo compartilhamento do celular (§5).

## 2. Assinaturas (prioridade do usuário)

- Tocar em "Assinar" abre uma tela que ocupa a janela inteira, sem a API de tela cheia (o Chrome mostra um aviso por cima da área de assinatura), de preferência na horizontal (sugerir girar o aparelho; não depender disso).
- Fundo branco, traço preto com espessura proporcional à velocidade (estilo `signature_pad`), botões **Desfazer**, **Limpar** e **Confirmar**.
- Ao confirmar: guardar PNG/JPEG recortado ao contorno do traço, com data e hora da assinatura.
- Abaixo da assinatura, no PDF: nome em negrito e a qualificação (vistoriador: unidade "Sabesp – OVMS", sem CREA; declarante: "Declarante" e documento, se informado).
- O declarante assina **depois de ver o resumo** do que foi registrado. Antes de abrir a tela de assinatura, mostrar a ele uma tela de leitura com os dados principais, os danos e a ressalva.
- Se os dados forem alterados depois da assinatura do declarante, avisar e pedir nova assinatura.

## 3. Fotos

- `<input type="file" accept="image/*" capture="environment">` para abrir a câmera direto, e outro botão para a galeria.
- Corrigir a orientação EXIF; reduzir para lado maior de 1600 px, JPEG ~0,7.
- Gravar data e hora da captura (EXIF ou momento da inclusão) e, com permissão, latitude e longitude. Mostrar esses dados na legenda do PDF em corpo pequeno.
- Guardar em IndexedDB como Blob.
- Limite de tamanho do PDF: avisar acima de 15 MB (o Gmail aceita 25 MB).

## 4. PDF

Referência visual: `docs/exemplos/exemplo-pdf-cliente.pdf` e `exemplo-pdf-interno.pdf`.

- A4 retrato, margens de 18 mm. Cabeçalho do modelo oficial da OVMS em todas as páginas: "COMPANHIA DE SANEAMENTO BÁSICO DO ESTADO DE SÃO PAULO", o título "RELATÓRIO DE VISTORIA PRELIMINAR DE SINISTRO" e a linha "OS nº … – Vistoria em …", centralizados em ciano Sabesp (`#12D0FF`; a linha da OS em `#00A5E4`), com o logo à direita. Rodapé com fio ciano, o bloco institucional (Companhia, OVMS, endereço, site) em ciano à esquerda e "Página x de y" à direita.
- No interno, abaixo do cabeçalho, "VIA INTERNA – NÃO ENCAMINHAR AO DECLARANTE".
- Títulos de seção em ciano; cabeçalho das tabelas em negrito ciano, sem preenchimento.
- Seções numeradas em sequência, só as que têm conteúdo: Identificação, Declarante, Imóvel, Ocorrência informada, Constatações da vistoria, Danos alegados e verificados, Registro fotográfico, Observações, [Avaliação preliminar (uso interno)], Orientações ao declarante.
- Tabelas rótulo/valor em grade fina cinza, rótulo em negrito. Campos vazios não aparecem.
- Fotos em duas colunas, proporção 4:3, legenda "Foto n – legenda" abaixo.
- Fecho: ressalva em itálico, "São José dos Campos, [data por extenso]." e as duas assinaturas lado a lado.

## 5. Envio

1. **Gerar e compartilhar** (única opção de envio): `navigator.canShare({files:[pdf]})` → `navigator.share({files, title})`. Abre a lista de apps do celular (WhatsApp, Gmail, Drive…) com o PDF anexado.
2. **Sem compartilhamento de arquivos** (computador): o botão vira "Gerar e baixar".
3. Não há envio por e-mail nem `mailto:` (retirado a pedido do usuário).

Depois de compartilhar, marcar a vistoria como "enviada" com data e hora.

## 6. Validação antes de gerar o PDF

Bloqueia: OS, data da vistoria, nome do declarante, logradouro e número, assinatura do vistoriador.
Só alerta: e-mail inválido, nenhuma foto, nenhum dano, declarante sem assinatura e sem "não assinou" marcado.
Máscaras: CPF (000.000.000-00) quando o texto tiver só dígitos, telefone ((12) 99999-0000).
