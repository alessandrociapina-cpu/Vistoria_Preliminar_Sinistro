/* Envio do PDF: compartilhamento nativo do celular, com download + mailto como alternativa. */

export const LIMITE_ALERTA = 15 * 1024 * 1024;

export function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome; a.rel = 'noopener';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Abre uma aba vazia ainda dentro do toque (senão o navegador bloqueia a janela depois de gerar o PDF). */
export const preabrir = (): Window | null => { try { return window.open('', '_blank'); } catch { return null; } };

/** Mostra o PDF no visualizador do aparelho, na aba aberta antes; sem aba, baixa. */
export function abrir(blob: Blob, nome: string, aba: Window | null) {
  const url = URL.createObjectURL(blob);
  if (aba && !aba.closed) aba.location.href = url;
  else baixar(blob, nome);
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60000);
}

export async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

export type ResultadoEnvio = 'compartilhado' | 'cancelado' | 'baixado';

export function podeCompartilharArquivo(): boolean {
  try {
    const f = new File([new Uint8Array([37])], 'teste.pdf', { type: 'application/pdf' });
    return !!navigator.canShare?.({ files: [f] });
  } catch { return false; }
}

/** `novoToque` pede ao usuário um toque novo quando o navegador recusa o compartilhamento por ter passado tempo demais desde o toque original. */
export async function compartilhar(blob: Blob, nome: string, mail: { to: string; cc: string; sub: string; body: string }, novoToque?: () => Promise<boolean>): Promise<ResultadoEnvio> {
  const file = new File([blob], nome, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] })) {
    // nem todo app aproveita o texto do compartilhamento: deixa assunto e corpo na área de transferência
    await copiar(`${mail.sub}\n\n${mail.body}`);
    const dados: ShareData = { files: [file], title: mail.sub, ...(mail.body ? { text: mail.body } : {}) };
    try {
      await navigator.share(dados);
      return 'compartilhado';
    } catch (e) {
      const erro = (e as DOMException)?.name;
      if (erro === 'AbortError') return 'cancelado';
      if (erro !== 'NotAllowedError' || !novoToque || !(await novoToque())) throw e;
      try { await navigator.share(dados); return 'compartilhado'; }
      catch (e2) { if ((e2 as DOMException)?.name === 'AbortError') return 'cancelado'; throw e2; }
    }
  }
  baixar(blob, nome);
  const q = new URLSearchParams();
  if (mail.cc) q.set('cc', mail.cc);
  q.set('subject', mail.sub);
  q.set('body', mail.body + '\n\n(Anexe o PDF baixado: ' + nome + ')');
  setTimeout(() => { location.href = `mailto:${encodeURI(mail.to.trim())}?${q.toString().replace(/\+/g, '%20')}`; }, 600);
  return 'baixado';
}
