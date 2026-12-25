// Lector de comprobantes: corre aparte (Web Worker) para que la pantalla no se congele.
// Usa solo software libre y nada sale del equipo: zxing-wasm (código QR) y PaddleOCR (letras).
// Entra una foto y salen dos mensajes: primero el QR (rápido) y después las letras.
import * as ort from 'onnxruntime-web';
import { PaddleOcrService } from 'ppu-paddle-ocr/web';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { angulo, leerQR } from './qr.mjs';

const BASE = new URL('./', self.location.href).href;
ort.env.wasm.wasmPaths = BASE;
ort.env.wasm.numThreads = 1;
prepareZXingModule({ overrides: { locateFile: (f, p) => (f.endsWith('.wasm') ? BASE + f : p + f) } });

let paddle;
function lectorLetras() {
  paddle ??= (async () => {
    const s = new PaddleOcrService({
      model: { detection: BASE + 'modelos/PP-OCRv6_tiny_det.ort', recognition: BASE + 'modelos/PP-OCRv6_tiny_rec.ort', charactersDictionary: BASE + 'modelos/ppocrv6_tiny_dict.txt' },
    });
    await s.initialize();
    return s;
  })().catch((e) => { paddle = undefined; throw e; }); // si falló la descarga, se puede volver a intentar
  return paddle;
}

export const lienzo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));

// Endereza la foto: el QR de un comprobante bien puesto está derecho
function girar(c, grados) {
  const r = (-grados * Math.PI) / 180;
  const cos = Math.abs(Math.cos(r)), sen = Math.abs(Math.sin(r));
  const n = lienzo(c.width * cos + c.height * sen, c.width * sen + c.height * cos);
  const x = n.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, n.width, n.height);
  x.translate(n.width / 2, n.height / 2);
  x.rotate(r);
  x.drawImage(c, -c.width / 2, -c.height / 2);
  return n;
}

// Une en un renglón las palabras que están a la misma altura
function renglones(lineas) {
  const p = lineas.flat().map((w) => ({ t: w.text, x: w.box.x, y: w.box.y + w.box.height / 2, h: w.box.height, c: w.confidence ?? 1 })).sort((a, b) => a.y - b.y);
  const f = [];
  for (const w of p) {
    const u = f[f.length - 1];
    if (u && Math.abs(u.y - w.y) < Math.min(u.h, w.h) * 0.55) { u.p.push(w); u.y = u.p.reduce((s, z) => s + z.y, 0) / u.p.length; } else f.push({ y: w.y, h: w.h, p: [w] });
  }
  return f.map((r) => r.p.sort((a, b) => a.x - b.x).map((w) => w.t).join(' '));
}

self.onmessage = async (ev) => {
  const { id, foto, soloQR } = ev.data;
  const manda = (m) => self.postMessage({ id, ...m });
  try {
    let c = lienzo(foto.width, foto.height);
    c.getContext('2d', { willReadFrequently: true }).drawImage(foto, 0, 0);
    foto.close?.();
    const opciones = { formats: ['QRCode'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1 };
    const qr = await leerQR(c, lienzo, (datos, errores) => readBarcodes(datos, { ...opciones, returnErrors: !!errores })).catch(() => null);
    manda({ tipo: 'qr', texto: qr?.texto ?? null, votos: qr?.votos ?? {} });
    if (soloQR) return; // el PDF ya trae sus letras
    const g = qr?.pos ? angulo(qr.pos) : 0;
    if (Math.abs(g) > 1.5) c = girar(c, g);
    const s = await lectorLetras();
    const r = await s.recognize(c);
    manda({ tipo: 'letras', renglones: renglones(r.lines ?? []), confianza: r.confidence ?? null, girada: Math.round(g) });
  } catch (e) {
    manda({ tipo: 'error', mensaje: String(e?.message ?? e) });
  }
};
