/* Perfil do vistoriador e ajustes do aplicativo. */
import { apagarConfig, gravarAjustes, gravarConfig, gravarPerfil, lerAjustes, lerConfig, lerPerfil, type ArquivoGuardado } from '../store';
import type { Perfil } from '../model';
import { esquecerFontes } from '../pdf/navegador';
import { abrirAssinatura } from './assinatura';
import { aviso, confirmar, h, icone } from './dom';

export async function telaPerfil(raiz: HTMLElement) {
  const p: Perfil = { nome: '', registro: '', unidade: 'Sabesp – OVMS', ...(await lerPerfil()) };
  const aj = await lerAjustes();
  const logo = await lerConfig<ArquivoGuardado>('logo');
  const tahoma = await lerConfig<{ regular?: ArquivoGuardado; bold?: ArquivoGuardado }>('fonteTahoma');
  const gravar = async () => { await gravarPerfil(p); };

  const campo = (k: 'nome' | 'registro' | 'unidade', rot: string, ph: string) =>
    h('div', { class: 'campo' }, h('label', { for: 'p-' + k }, rot),
      h('input', { id: 'p-' + k, value: p[k], placeholder: ph, autocomplete: k === 'nome' ? 'name' : 'off', oninput: (e: Event) => { p[k] = (e.target as HTMLInputElement).value; gravar(); } }));

  const arquivo = (accept: string, cb: (a: ArquivoGuardado) => Promise<void>) => {
    const i = h('input', { type: 'file', accept, hidden: true });
    i.addEventListener('change', async () => {
      const f = i.files?.[0]; i.value = '';
      if (f) await cb({ nome: f.name, tipo: f.type || (f.name.endsWith('.ttf') ? 'font/ttf' : ''), dados: await f.arrayBuffer() });
    });
    return i;
  };
  const inLogo = arquivo('image/jpeg,image/png', async a => { await gravarConfig('logo', a); aviso('Logo gravado.', 'ok'); telaPerfil(raiz); });
  const inTR = arquivo('.ttf,font/ttf', async a => { await gravarConfig('fonteTahoma', { ...tahoma, regular: a }); esquecerFontes(); aviso('Fonte gravada.', 'ok'); telaPerfil(raiz); });
  const inTB = arquivo('.ttf,font/ttf', async a => { await gravarConfig('fonteTahoma', { ...tahoma, bold: a }); esquecerFontes(); aviso('Fonte gravada.', 'ok'); telaPerfil(raiz); });

  raiz.replaceChildren(
    h('header', { class: 'topo' }, h('div', { class: 'topo-linha' },
      h('a', { href: '#/', class: 'btn mini' }, icone('voltar', 20), 'Vistorias'),
      h('span', { class: 'topo-tit' }, 'Perfil e ajustes'))),
    h('main', { class: 'conteudo' },
      h('h1', { class: 'etapa-tit' }, 'Meu perfil'),
      h('div', { class: 'etapa' },
        campo('nome', 'Nome', 'ex.: Eng. Nome Sobrenome'),
        campo('registro', 'Registro profissional', 'ex.: CREA 0000000000-SP'),
        campo('unidade', 'Unidade', 'Sabesp – OVMS'),
        h('div', { class: 'cartao' },
          h('h3', null, 'Assinatura salva (opcional)'),
          h('p', { class: 'nota' }, 'Fica só neste aparelho e pode ser reutilizada nas vistorias.'),
          p.assinatura ? h('figure', { class: 'sig-quadro' }, h('img', { src: p.assinatura.img, alt: 'Assinatura salva' })) : null,
          h('div', { class: 'grade' },
            h('button', { type: 'button', class: 'btn pri', onclick: async () => { const s = await abrirAssinatura({ titulo: 'Minha assinatura', subtitulo: p.nome }); if (s) { p.assinatura = s; await gravar(); telaPerfil(raiz); } } }, icone('caneta'), p.assinatura ? 'Refazer' : 'Assinar'),
            p.assinatura ? h('button', { type: 'button', class: 'btn perigo', onclick: async () => { delete p.assinatura; await gravar(); telaPerfil(raiz); } }, 'Apagar') : null))),

      h('h2', { class: 'etapa-tit' }, 'Ajustes'),
      h('div', { class: 'etapa' },
        h('label', { class: 'linha-sw' }, h('input', { type: 'checkbox', class: 'sw', checked: aj.localizacao, onchange: async (e: Event) => { aj.localizacao = (e.target as HTMLInputElement).checked; await gravarAjustes(aj); } }), h('span', null, 'Registrar a localização nas fotos da câmera')),
        h('div', { class: 'campo' }, h('label', { for: 'dias' }, 'Lembrar de apagar vistorias enviadas há mais de (dias)'),
          h('input', { id: 'dias', type: 'number', inputmode: 'numeric', min: 1, max: 365, value: aj.diasApagar, onchange: async (e: Event) => { const n = parseInt((e.target as HTMLInputElement).value, 10); if (n > 0) { aj.diasApagar = n; await gravarAjustes(aj); } } })),

        h('div', { class: 'cartao' },
          h('h3', null, 'Logo do cabeçalho do PDF'),
          h('p', { class: 'nota' }, logo ? `Usando ${logo.nome}.` : 'Sem logo próprio: o PDF usa o logo do aplicativo, se houver.'),
          h('div', { class: 'grade' },
            h('button', { type: 'button', class: 'btn', onclick: () => inLogo.click() }, 'Escolher imagem'),
            logo ? h('button', { type: 'button', class: 'btn perigo', onclick: async () => { await apagarConfig('logo'); telaPerfil(raiz); } }, 'Remover') : null),
          inLogo),

        h('div', { class: 'cartao' },
          h('h3', null, 'Fonte Tahoma no PDF'),
          h('p', { class: 'nota' }, 'A Tahoma é licenciada e não vem com o aplicativo. Se você tem os arquivos tahoma.ttf e tahomabd.ttf, carregue-os aqui: ficam só neste aparelho. Sem eles, o PDF usa a DejaVu Sans Condensed.'),
          h('p', null, tahoma?.regular ? `Normal: ${tahoma.regular.nome}` : 'Normal: não carregada', h('br'), tahoma?.bold ? `Negrito: ${tahoma.bold.nome}` : 'Negrito: não carregada'),
          h('div', { class: 'grade' },
            h('button', { type: 'button', class: 'btn', onclick: () => inTR.click() }, 'tahoma.ttf'),
            h('button', { type: 'button', class: 'btn', onclick: () => inTB.click() }, 'tahomabd.ttf')),
          tahoma?.regular ? h('button', { type: 'button', class: 'btn perigo', onclick: async () => { if (await confirmar('Remover a Tahoma?', 'O PDF volta a usar a DejaVu Sans Condensed.', 'Remover', true)) { await apagarConfig('fonteTahoma'); esquecerFontes(); telaPerfil(raiz); } } }, 'Remover Tahoma') : null,
          inTR, inTB)),
      h('p', { class: 'nota' }, `Versão ${__VERSAO__}`)));
  document.title = 'Perfil e ajustes';
}
