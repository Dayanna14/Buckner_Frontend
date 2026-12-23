// «Leer la boleta»: saca el total, la fecha y la serie-número de la foto de una boleta.
// Usa Tesseract.js (open source, Apache-2.0) dentro del mismo navegador: la foto no se manda
// a ninguna IA externa y no hace falta ninguna clave. Los archivos del lector se sirven desde
// RedBeca (/tesseract) y solo se descargan la primera vez que alguien lo usa.

export interface DatosBoleta {
  total: number | null;
  fecha: string | null; // AAAA-MM-DD
  serieNumero: string | null; // B021-00045812
  texto: string;
}

// Lee la imagen (una dirección de Cloudinary o un archivo) y devuelve lo que encontró
export async function leerBoleta(imagen: string | Blob, progreso?: (p: number) => void): Promise<DatosBoleta> {
  // tesseract.js se publica como CommonJS: sus funciones llegan dentro de «default»
  const mod: any = await import('tesseract.js');
  const { createWorker } = (mod.default ?? mod) as typeof import('tesseract.js');
  const base = new URL('/tesseract/', location.origin).href;
  const worker = await createWorker('spa', 1 /* OEM.LSTM_ONLY */, {
    workerPath: base + 'worker.min.js',
    corePath: base + 'core',
    langPath: base + 'lang',
    workerBlobURL: false,
    logger: (m) => { if (m.status === 'recognizing text') progreso?.(m.progress); },
  });
  try {
    const { data } = await worker.recognize(imagen);
    return { ...interpretarBoleta(data.text), texto: data.text };
  } finally {
    await worker.terminate();
  }
}

// Convierte «1.234,50», «1,234.50» o «45.90» en número
export function aNumero(s: string): number | null {
  let t = s.replace(/[^\d.,]/g, '');
  if (!t) return null;
  const ultimo = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
  if (ultimo >= 0 && t.length - ultimo - 1 === 2) {
    t = t.slice(0, ultimo).replace(/[.,]/g, '') + '.' + t.slice(ultimo + 1);
  } else {
    t = t.replace(/[.,]/g, '');
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const MONTO = /(\d{1,3}(?:[.,\s]\d{3})*[.,]\d{2}|\d+[.,]\d{2})(?!\d)/g;

export function interpretarBoleta(texto: string): Omit<DatosBoleta, 'texto'> {
  const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const montos = (l: string) => [...l.matchAll(MONTO)].map((m) => aNumero(m[1])).filter((n): n is number => n !== null && n > 0 && n < 100000);

  // 1) La línea del total («TOTAL», «IMPORTE TOTAL», «TOTAL A PAGAR»), sin «SUBTOTAL» ni «TOTAL DSCTO»
  let total: number | null = null;
  for (let i = lineas.length - 1; i >= 0 && total === null; i--) {
    const l = lineas[i].toUpperCase();
    if (/TOTAL/.test(l) && !/SUB ?TOTAL|DSCTO|DESC|AHORR|ITEMS|PRODUCTOS|UNID/.test(l)) {
      const m = montos(lineas[i]);
      if (!m.length && lineas[i + 1]) m.push(...montos(lineas[i + 1])); // el número a veces sale en la línea de abajo
      if (m.length) total = m[m.length - 1];
    }
  }
  // 2) Si no hay línea de total, el monto más alto (casi siempre es el total)
  if (total === null) {
    const todos = lineas.flatMap(montos);
    if (todos.length) total = Math.max(...todos);
  }

  // Fecha dd/mm/aaaa, dd-mm-aaaa o dd/mm/aa
  let fecha: string | null = null;
  const f = texto.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/);
  if (f) {
    const d = Number(f[1]); const m = Number(f[2]); let a = Number(f[3]);
    if (a < 100) a += 2000;
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && a >= 2020 && a <= 2100) {
      fecha = `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // Serie y número de boleta o factura electrónica: B021-00045812, F001-123, EB01-45
  const s = texto.toUpperCase().replace(/\s*-\s*/g, '-').match(/\b([BFE][A-Z0-9]{2,3})-(\d{1,8})\b/);
  const serieNumero = s ? `${s[1].replace(/O/g, '0')}-${s[2]}` : null;

  return { total: total === null ? null : Math.round(total * 100) / 100, fecha, serieNumero };
}
