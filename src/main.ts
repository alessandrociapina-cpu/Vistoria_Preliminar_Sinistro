import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { telaLista } from './ui/lista';
import { telaEditor, salvarAgora, ligarEnterProximo } from './ui/editor';
import { telaPerfil } from './ui/perfil';
import { aviso } from './ui/dom';

const raiz = document.getElementById('app')!;

async function rota() {
  const m = /^#\/v\/([^/]+)(?:\/(\d+))?/.exec(location.hash);
  try {
    if (m) await telaEditor(raiz, decodeURIComponent(m[1]), Number(m[2] || 1));
    else {
      await salvarAgora();
      if (location.hash === '#/perfil') await telaPerfil(raiz);
      else await telaLista(raiz);
    }
    window.scrollTo(0, 0);
  } catch (e) {
    console.error(e);
    aviso('Erro: ' + (e as Error).message, 'erro', 8000);
  }
}
window.addEventListener('hashchange', rota);
ligarEnterProximo();
rota();

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onOfflineReady() { aviso('Pronto para usar sem internet.', 'ok'); },
  });
}
