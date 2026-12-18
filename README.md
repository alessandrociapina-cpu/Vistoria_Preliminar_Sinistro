# Vistoria Preliminar de Sinistro — OVMS / Sabesp

Aplicativo (PWA) para celular que registra a vistoria preliminar de sinistro no local: dados, constatações, danos, fotos e assinaturas na tela. Gera o relatório em PDF para o cliente e uma via interna, e compartilha o PDF pelo próprio celular (Gmail, Outlook, WhatsApp).

- Funciona **sem internet** depois da primeira abertura, e pode ser **instalado** na tela inicial (Android e iPhone).
- Interface pensada para **uso no sol**: preto no branco, letras grandes, botões de 56 px, escolhas em botões em vez de listas.
- **Assinaturas em tela cheia**, com traço que varia com a velocidade, Desfazer, Limpar e Confirmar. O declarante lê um resumo antes de assinar; se os dados mudarem depois, a assinatura é invalidada.
- Tudo fica **só no aparelho** (IndexedDB) até o PDF ser compartilhado.

## Usar

1. Abra o endereço publicado no Chrome (Android) ou Safari (iPhone).
2. Android: menu ⋮ → **Instalar app**. iPhone: Compartilhar → **Adicionar à Tela de Início**.
3. Em **Perfil**, informe nome, registro profissional e, se quiser, salve sua assinatura.
4. **Nova vistoria** → siga as 10 etapas → em **Revisão e envio**, toque em **Gerar e compartilhar**.

O assunto e a mensagem do e-mail são copiados para a área de transferência antes de abrir o compartilhamento: se o app de e-mail não os preencher, é só colar.

## Desenvolvimento

```bash
npm install
npm run dev        # servidor local (use o IP mostrado para abrir no celular da mesma rede)
npm test           # testes do PDF e do modelo (Vitest)
npm run test:e2e   # fluxo completo num celular simulado 390×844 (Playwright)
npm run build      # gera dist/ (PWA com service worker)
```

Os testes gravam os PDFs e as capturas de tela em `tests/saida/` (fora do git).

### Estrutura

| Caminho | O que é |
|---|---|
| `src/model.ts` | Modelo de dados, listas fixas, textos padrão, máscaras, validação, e-mail, importação da v1 |
| `src/pdf/relatorio.ts` | Geração do PDF (função pura; roda no navegador e nos testes) |
| `src/pdf/navegador.ts` | Carrega fontes, logo e fotos do aparelho e monta o PDF |
| `src/pdf/fonts/` | DejaVu Sans Condensed (subconjunto latino, licença livre) |
| `src/store.ts` | IndexedDB: vistorias, fotos em Blob, perfil e ajustes |
| `src/fotos.ts` | Redução para 1600 px, orientação, data/hora e GPS do EXIF |
| `src/envio.ts` | Web Share API com arquivo; alternativa: baixar + `mailto:` |
| `src/ui/` | Telas: lista, editor em etapas, campos, assinatura em tela cheia, perfil |
| `docs/` | Especificação funcional e lista de correções da v1 |
| `tests/unit`, `tests/e2e` | Testes |

### Logo e fonte Tahoma

- O **logo** da Sabesp não está versionado (repositório público, aguardando confirmação). Para incluí-lo no build, coloque `assets/logo_sabesp.jpg`. Também é possível escolher o logo no app, em **Perfil → Logo do cabeçalho do PDF** (fica só no aparelho).
- A **Tahoma** é licenciada e nunca vai para o repositório. Carregue `tahoma.ttf` e `tahomabd.ttf` em **Perfil → Fonte Tahoma no PDF**, ou coloque-as em `assets/fonts/` para um build local. Sem elas o PDF usa a DejaVu Sans Condensed, da mesma família de desenho.

### Publicação

O workflow `.github/workflows/ci.yml` roda os testes em cada pull request e publica no GitHub Pages a cada push na `main`. Ative uma vez em **Settings → Pages → Source: GitHub Actions**.

## Dados pessoais (LGPD)

Nada sai do aparelho até o PDF ser compartilhado. O app avisa quando há vistorias enviadas há mais de N dias (ajustável) e oferece apagá-las. **Não versione vistorias, PDFs, backups JSON ou fotos reais.**
