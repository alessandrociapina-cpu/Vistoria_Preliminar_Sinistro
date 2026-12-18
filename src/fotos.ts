/* Fotos: orientação EXIF, redução para 1600 px, data/hora e localização. */

export interface FotoProcessada { blob: Blob; w: number; h: number; em: string; lat?: number; lng?: number }

const LADO = 1600, QUALIDADE = 0.7;

/** Lê DateTimeOriginal e GPS do EXIF de um JPEG. Devolve vazio se não houver. */
export function lerExif(buf: ArrayBuffer): { em?: string; lat?: number; lng?: number } {
  const dv = new DataView(buf);
  if (dv.byteLength < 4 || dv.getUint16(0) !== 0xffd8) return {};
  let p = 2;
  while (p + 4 < dv.byteLength) {
    const marca = dv.getUint16(p), tam = dv.getUint16(p + 2);
    if (marca === 0xffe1 && dv.getUint32(p + 4) === 0x45786966) return lerTiff(dv, p + 10);
    if ((marca & 0xff00) !== 0xff00 || marca === 0xffda) break;
    p += 2 + tam;
  }
  return {};
}

function lerTiff(dv: DataView, t: number): { em?: string; lat?: number; lng?: number } {
  try {
    const le = dv.getUint16(t) === 0x4949;
    const u16 = (o: number) => dv.getUint16(t + o, le), u32 = (o: number) => dv.getUint32(t + o, le);
    const ifd = (o: number) => {
      const n = u16(o), m = new Map<number, { tipo: number; qtd: number; off: number }>();
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12;
        m.set(u16(e), { tipo: u16(e + 2), qtd: u32(e + 4), off: e + 8 });
      }
      return m;
    };
    const ascii = (e: { qtd: number; off: number }) => {
      const o = e.qtd > 4 ? u32(e.off) : e.off;
      let s = '';
      for (let i = 0; i < e.qtd - 1; i++) s += String.fromCharCode(dv.getUint8(t + o + i));
      return s;
    };
    const rac = (e: { off: number }, k: number) => { const o = u32(e.off) + k * 8; return u32(o) / (u32(o + 4) || 1); };
    const res: { em?: string; lat?: number; lng?: number } = {};
    const ifd0 = ifd(u32(4));
    const exifP = ifd0.get(0x8769);
    if (exifP) {
      const ex = ifd(u32(exifP.off));
      const dt = ex.get(0x9003) ?? ifd0.get(0x0132);
      if (dt) {
        const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(ascii(dt));
        if (m) res.em = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).toISOString();
      }
    }
    const gpsP = ifd0.get(0x8825);
    if (gpsP) {
      const g = ifd(u32(gpsP.off));
      const la = g.get(2), lo = g.get(4), laR = g.get(1), loR = g.get(3);
      if (la && lo) {
        const dms = (e: { off: number }) => rac(e, 0) + rac(e, 1) / 60 + rac(e, 2) / 3600;
        const ref = (e: { off: number } | undefined) => (e ? String.fromCharCode(dv.getUint8(t + e.off)) : '');
        let lat = dms(la), lng = dms(lo);
        if (ref(laR) === 'S') lat = -lat;
        if (ref(loR) === 'W') lng = -lng;
        if (lat || lng) { res.lat = lat; res.lng = lng; }
      }
    }
    return res;
  } catch {
    return {};
  }
}

async function decodificar(file: Blob): Promise<{ fonte: CanvasImageSource; w: number; h: number; fechar(): void }> {
  if ('createImageBitmap' in window) {
    try {
      const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { fonte: b, w: b.width, h: b.height, fechar: () => b.close() };
    } catch { /* cai para <img> */ }
  }
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.decoding = 'async';
  im.src = url;
  await im.decode();
  return { fonte: im, w: im.naturalWidth, h: im.naturalHeight, fechar: () => URL.revokeObjectURL(url) };
}

export async function processarFoto(file: File, posicao?: GeolocationPosition | null): Promise<FotoProcessada> {
  const exif = /jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name) ? lerExif(await file.slice(0, 256 * 1024).arrayBuffer()) : {};
  const img = await decodificar(file);
  const k = Math.min(1, LADO / Math.max(img.w, img.h));
  const w = Math.round(img.w * k), h = Math.round(img.h * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.drawImage(img.fonte, 0, 0, w, h);
  img.fechar();
  const blob = await new Promise<Blob>((ok, erro) => c.toBlob(b => (b ? ok(b) : erro(new Error('Falha ao reduzir a foto'))), 'image/jpeg', QUALIDADE));
  c.width = c.height = 0;
  const lat = exif.lat ?? posicao?.coords.latitude, lng = exif.lng ?? posicao?.coords.longitude;
  return { blob, w, h, em: exif.em ?? new Date().toISOString(), ...(lat != null && lng != null ? { lat, lng } : {}) };
}

/** Posição atual, ou null se o usuário negar ou o GPS demorar. */
export function posicaoAtual(espera = 8000): Promise<GeolocationPosition | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise(ok => {
    const t = setTimeout(() => ok(null), espera + 500);
    navigator.geolocation.getCurrentPosition(p => { clearTimeout(t); ok(p); }, () => { clearTimeout(t); ok(null); },
      { enableHighAccuracy: true, timeout: espera, maximumAge: 120000 });
  });
}
