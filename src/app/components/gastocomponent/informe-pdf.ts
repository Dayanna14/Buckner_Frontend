import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { InformeMesDTO } from '../../models/InformeMesDTO';
import { agrupar } from './informe-excel';
import { mesConAnio, soles } from './gasto-util';

// Los comprobantes del mes en un solo PDF: carátula y una hoja por comprobante, en el mismo orden del Excel.
// Se adjunta al correo y se imprime para las copias.
const TINTA = rgb(0.114, 0.122, 0.353), GRIS = rgb(0.36, 0.37, 0.5);
const limpio = (t: string) => t.replace(/[^\x20-\x7e\u00a0-\u00ff–]/g, '');

export interface PdfListo { archivo: Blob; sinFoto: string[] } // sinFoto: comprobantes que quedaron sin imagen

export async function armarPdf(i: InformeMesDTO, avance: (hechas: number, total: number) => void): Promise<PdfListo> {
  const d = await PDFDocument.create();
  d.setTitle(`Comprobantes ${mesConAnio(i.periodo.mes)}`);
  const n = await d.embedFont(StandardFonts.Helvetica), b = await d.embedFont(StandardFonts.HelveticaBold);
  const pon = (p: PDFPage, t: string, x: number, y: number, size: number, font: PDFFont, color = TINTA) => p.drawText(limpio(t), { x, y, size, font, color });
  const der = (p: PDFPage, t: string, x: number, y: number, size: number, font: PDFFont, color = TINTA) => pon(p, t, x - font.widthOfTextAtSize(limpio(t), size), y, size, font, color);
  const corto = (t: string, font: PDFFont, size: number, ancho: number) => { let r = limpio(t); while (r.length > 3 && font.widthOfTextAtSize(r, size) > ancho) r = r.slice(0, -4) + '...'; return r; };
  const grupos = agrupar(i);
  const total = i.filas.length;
  const tope = Math.min(PESO_HOJA, PESO_TOTAL / Math.max(1, total));

  // ----- Carátula -----
  const p = d.addPage([595, 842]);
  const [l1, l2] = await Promise.all(['img/logo/redbeca-claro.png', 'img/logo/buckner-peru-blanco.png'].map(async (u) => d.embedPng(await (await fetch(u)).arrayBuffer())));
  p.drawImage(l1, { x: 48, y: 758, ...l1.scaleToFit(150, 58) });
  p.drawRectangle({ x: 407, y: 752, width: 140, height: 52, color: TINTA });
  const e2 = l2.scaleToFit(118, 36);
  p.drawImage(l2, { x: 407 + (140 - e2.width) / 2, y: 752 + (52 - e2.height) / 2, ...e2 });
  p.drawRectangle({ x: 48, y: 738, width: 499, height: 3, color: rgb(0.796, 0.635, 0.918) });
  pon(p, 'Informe económico', 48, 690, 28, b);
  pon(p, mesConAnio(i.periodo.mes), 48, 664, 16, n, GRIS);
  ([['Llegó', i.periodo.montoRecibido, rgb(0.89, 0.95, 0.98)], ['Se gastó', Number(i.periodo.gastado) + Number(i.periodo.comisionBancaria), rgb(0.99, 0.93, 0.88)], ['Saldo', i.periodo.saldo, rgb(0.87, 0.97, 0.93)]] as const).forEach(([t, v, c], k) => {
    p.drawRectangle({ x: 48 + k * 170, y: 584, width: 159, height: 58, color: c });
    pon(p, t, 60 + k * 170, 622, 11, n, GRIS);
    pon(p, soles(v), 60 + k * 170, 598, 18, b);
  });
  let y = 548;
  pon(p, 'Código', 48, y, 11, b, GRIS); pon(p, 'Grupo', 112, y, 11, b, GRIS); der(p, 'Gastos', 430, y, 11, b, GRIS); der(p, 'Total', 547, y, 11, b, GRIS);
  for (const g of grupos) {
    y -= 27;
    p.drawLine({ start: { x: 48, y: y + 18 }, end: { x: 547, y: y + 18 }, thickness: 0.7, color: rgb(0.89, 0.86, 0.95) });
    pon(p, g.codigo ? 'HTL ' + g.codigo : '', 48, y, 12, b); pon(p, g.nombre, 112, y, 12, n);
    der(p, String(g.filas.length), 430, y, 12, n); der(p, soles(g.filas.reduce((s, x) => s + Number(x.monto), 0)), 547, y, 12, b);
  }
  y -= 27;
  pon(p, 'Comisión del banco', 112, y, 12, n); der(p, soles(i.periodo.comisionBancaria), 547, y, 12, b);
  for (const [x, t] of [[70, 'Administración'], [340, 'Revisión']] as const) { p.drawLine({ start: { x, y: 120 }, end: { x: x + 185, y: 120 }, thickness: 1, color: TINTA }); pon(p, t, x + 50, 104, 11, n, GRIS); }

  // ----- Una hoja por comprobante -----
  const sinFoto: string[] = [];
  let k = 0;
  for (const g of grupos) for (const [j, x] of g.filas.entries()) {
    k++;
    const doc = [x.serie && !['R', 'O', 'RHE'].includes(x.serie) ? x.serie : '', x.numero].filter(Boolean).join('-');
    const nombre = x.tienda || x.detalle;
    let partes: Uint8Array[] = [];
    if (x.fotoUrl) { try { partes = await foto(x.fotoUrl, tope); } catch { /* se avisa en sinFoto */ } }
    if (!partes.length) sinFoto.push(`${nombre} · ${soles(x.monto)}`);
    for (let q = 0; q < Math.max(1, partes.length); q++) {
      const h = d.addPage([595, 842]);
      pon(h, g.codigo ? 'HTL ' + g.codigo : g.nombre, 48, 776, 27, b);
      pon(h, `${g.nombre} · Ítem ${j + 1}${partes.length > 1 ? ` (parte ${q + 1} de ${partes.length})` : ''}`, 48, 756, 12, n, GRIS);
      der(h, `${k} de ${total}`, 547, 782, 12, b, GRIS);
      const [a, m, dia] = x.fecha.split('-');
      pon(h, corto([nombre, doc, `${dia}/${m}/${a}`, soles(x.monto)].filter(Boolean).join(' · '), n, 11, 499), 48, 738, 11, n);
      if (partes[q]) {
        const im = await d.embedJpg(partes[q]);
        const e = im.scaleToFit(499, 676);
        h.drawImage(im, { x: 48 + (499 - e.width) / 2, y: 722 - e.height, ...e });
      } else {
        pon(h, 'No tiene foto del comprobante.', 48, 690, 13, b);
        pon(h, corto(x.detalle, n, 12, 499), 48, 668, 12, n, GRIS);
      }
    }
    avance(k, total);
  }
  return { archivo: new Blob([(await d.save()) as BlobPart], { type: 'application/pdf' }), sinFoto };
}

// Todo el PDF tiene que entrar en un correo (Gmail acepta 25 MB contando lo que crece al enviarse)
const PESO_TOTAL = 16_000_000, PESO_HOJA = 450_000;
// De mejor a más liviana; todas se leen bien impresas en A4
const CALIDADES = [[1500, 0.82], [1300, 0.75], [1240, 0.62], [1100, 0.55], [1000, 0.45]] as const;

async function trozo(im: ImageBitmap, y0: number, alto: number, tope: number): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  let b: Blob | null = null;
  for (const [ancho, calidad] of CALIDADES) {
    const e = Math.min(1, ancho / im.width);
    c.width = Math.round(im.width * e);
    c.height = Math.round(alto * e);
    const x = c.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, y0, im.width, alto, 0, 0, c.width, c.height);
    b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', calidad));
    if (!b) throw new Error('foto');
    if (b.size <= tope) break;
  }
  return new Uint8Array(await b!.arrayBuffer());
}

// Cloudinary la entrega en JPG y con tamaño de impresión. Una boleta larguísima se parte para que se pueda leer
async function foto(url: string, tope: number): Promise<Uint8Array[]> {
  const r = await fetch(url.replace(/(res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, '$1f_jpg,q_auto:good,c_limit,w_1700/'));
  if (!r.ok) throw new Error('foto');
  const im = await createImageBitmap(await r.blob());
  const cuantas = im.height / im.width > 3.5 ? Math.ceil(im.height / (im.width * 2.6)) : 1;
  const alto = Math.ceil(im.height / cuantas);
  const partes: Uint8Array[] = [];
  for (let z = 0; z < cuantas; z++) partes.push(await trozo(im, z * alto, Math.min(alto, im.height - z * alto), tope));
  im.close();
  return partes;
}
