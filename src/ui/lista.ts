/* Etapa 0: Minhas vistorias. */
import { br, dataHora, endereco, importarV1, novaVistoria, novoId, type Vistoria } from '../model';
import { antigasEnviadas, duplicar, excluir, lerAjustes, lerPerfil, listar, obterFoto, salvar, salvarFoto } from '../store';
import { baixar } from '../envio';
import { aviso, confirmar, h, icone, versaoInfo } from './dom';

const STATUS: Record<Vistoria['status'], string> = { rascunho: 'Rascunho', pdf: 'PDF gerado', enviada: 'Enviada' };

export async function telaLista(raiz: HTMLElement) {
  const [lista, perfil, aj] = await Promise.all([listar(), lerPerfil(), lerAjustes()]);
  const antigas = antigasEnviadas(lista, aj.diasApagar);

  const nova = async () => {
    const v = novaVistoria(perfil);
    await salvar(v);
    location.hash = `#/v/${v.id}/1`;
  };

  const cartao = (v: Vistoria) => {
    const end = endereco({ ...v.f, mun: '' }) || 'Endereço não informado';
    const menu = h('details', { class: 'menu' },
      h('summary', { 'aria-label': 'Mais ações' }, '•••'),
      h('div', { class: 'menu-itens' },
        h('button', { type: 'button', class: 'btn', onclick: async () => { const c = await duplicar(v.id); if (c) { aviso('Vistoria duplicada (sem as assinaturas).', 'ok'); location.hash = `#/v/${c.id}/1`; } } }, icone('copiar', 20), 'Duplicar'),
        h('button', { type: 'button', class: 'btn', onclick: () => exportar(v) }, icone('baixar', 20), 'Exportar backup (JSON)'),
        h('button', {
          type: 'button', class: 'btn perigo', onclick: async () => {
            if (!(await confirmar('Excluir esta vistoria?', `${v.f.os ? 'OS ' + v.f.os + ' – ' : ''}${end}. Campos, fotos e assinaturas serão apagados deste aparelho.`, 'Excluir', true))) return;
            await excluir(v.id); aviso('Vistoria excluída.', 'ok'); telaLista(raiz);
          },
        }, icone('lixo', 20), 'Excluir')));
    return h('li', { class: 'vcard' },
      h('a', { href: `#/v/${v.id}/1`, class: 'vcard-link' },
        h('span', { class: 'vcard-os' }, v.f.os ? 'OS ' + v.f.os : 'Sem OS'),
        h('span', { class: 'vcard-end' }, end),
        v.f.dnome ? h('span', { class: 'vcard-dec' }, v.f.dnome) : null,
        h('span', { class: 'vcard-rodape' },
          h('span', { class: 'badge ' + v.status }, STATUS[v.status]),
          h('span', null, v.status === 'enviada' ? dataHora(v.enviadaEm) : br(v.f.dtv)))),
      menu);
  };

  const importar = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  importar.addEventListener('change', async () => {
    const f = importar.files?.[0]; importar.value = '';
    if (!f) return;
    try { const v = await importarArquivo(await f.text()); aviso('Vistoria importada.', 'ok'); location.hash = `#/v/${v.id}/1`; }
    catch (e) { aviso('Não foi possível importar: ' + (e as Error).message, 'erro', 7000); }
  });

  raiz.replaceChildren(
    h('header', { class: 'topo inicio' },
      h('div', { class: 'topo-linha' },
        h('h1', null, 'Vistoria preliminar', h('small', null, 'de sinistro · OVMS')),
        h('a', { href: '#/perfil', class: 'btn mini', 'aria-label': 'Perfil e ajustes' }, icone('usuario', 20), 'Perfil'))),
    h('main', { class: 'conteudo' },
      versaoInfo(),
      !perfil?.nome ? h('a', { href: '#/perfil', class: 'pend alerta bloco' }, icone('usuario', 20), h('span', null, h('strong', null, 'Configure seu perfil. '), 'Nome e assinatura saem em todas as vistorias.')) : null,
      antigas.length ? h('div', { class: 'pend alerta' },
        h('p', null, icone('alerta', 20), `${antigas.length} vistoria(s) enviada(s) há mais de ${aj.diasApagar} dias continuam neste aparelho com dados pessoais.`),
        h('button', {
          type: 'button', class: 'btn perigo', onclick: async () => {
            if (!(await confirmar('Apagar vistorias antigas?', `${antigas.length} vistoria(s) enviada(s) há mais de ${aj.diasApagar} dias serão apagadas deste aparelho, com fotos e assinaturas.`, 'Apagar', true))) return;
            for (const v of antigas) await excluir(v.id);
            aviso('Vistorias antigas apagadas.', 'ok'); telaLista(raiz);
          },
        }, 'Apagar agora')) : null,
      h('button', { type: 'button', class: 'btn pri grande', onclick: nova }, icone('mais', 28), 'Nova vistoria'),
      lista.length
        ? h('ul', { class: 'vlista' }, ...lista.map(cartao))
        : h('p', { class: 'vazio' }, 'Nenhuma vistoria neste aparelho ainda.'),
      h('div', { class: 'acoes-linha fim' },
        h('button', { type: 'button', class: 'btn', onclick: () => importar.click() }, 'Importar backup (JSON, v1 ou v2)'), importar),
      h('p', { class: 'nota' }, 'Tudo fica só neste aparelho até você compartilhar o PDF.')));
  document.title = 'Vistoria preliminar de sinistro';
}

/* ---------- backup em JSON (M-07, M-08) ---------- */

const paraDataUrl = (b: Blob) => new Promise<string>((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = erro; r.readAsDataURL(b); });

async function exportar(v: Vistoria) {
  const fotos: Record<string, string> = {};
  for (const f of v.fotos) { const b = await obterFoto(f.id); if (b) fotos[f.id] = await paraDataUrl(b); }
  const blob = new Blob([JSON.stringify({ formato: 'vistoria-preliminar-v2', vistoria: v, fotos })], { type: 'application/json' });
  const nome = `Backup vistoria${v.f.os ? ' OS ' + v.f.os : ''} ${v.f.dtv || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]/g, '').trim() + '.json';
  baixar(blob, nome);
  aviso('Backup baixado. Ele contém dados pessoais: guarde com cuidado.', 'info', 6000);
}

async function importarArquivo(txt: string): Promise<Vistoria> {
  const json = JSON.parse(txt);
  let v: Vistoria, fotos: { id: string; dataUrl: string }[];
  if (json?.formato === 'vistoria-preliminar-v2') {
    v = json.vistoria as Vistoria;
    const novoIdV = novoId();
    fotos = v.fotos.map(f => { const antigo = f.id; f.id = novoId(); return { id: f.id, dataUrl: json.fotos?.[antigo] }; }).filter(x => x.dataUrl);
    v.id = novoIdV;
  } else {
    // rascunho da v1 (conteúdo da chave ovms-vistoria-prelim-v1)
    const r = importarV1(json);
    v = r.v; fotos = r.fotos.map(x => ({ id: x.meta.id, dataUrl: x.dataUrl }));
  }
  for (const f of fotos) await salvarFoto(f.id, v.id, await (await fetch(f.dataUrl)).blob());
  v.fotos = v.fotos.filter(f => fotos.some(x => x.id === f.id));
  await salvar(v);
  return v;
}
