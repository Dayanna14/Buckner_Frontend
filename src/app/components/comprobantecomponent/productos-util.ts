import { ProductoDTO } from '../../models/ProductoDTO';

// Convierte los renglones de una boleta o factura en productos: nombre, cuántos y cuánto costó.
// La suma tiene que dar el total del comprobante; así se sabe si se leyó bien.

export interface Renglon {
  texto: string;          // como sale en el papel
  codigo: string | null;  // código de barras, solo si su dígito de control es correcto
  unidades: number;
  importe: number;        // ya con sus descuentos
  porPeso: boolean;       // las unidades son kilos
  comprobado: boolean;    // cantidad por precio da el importe
}

const FIN = /^\W*(SUB\s?T[O0]TAL|T[O0]TAL(\s+(A|DE|DESC|DSCT|S|IMP|VENTA|GRAV)|\s*[:.]|\s+[\d.,]+$|$)|[O0]P\.?\s?(GRAV|EX[O0]|INAF|GRAT)|I\.?\s?G\.?\s?V|.?MP[O0]RTE\s+T|VAL[O0]R\s+(DE\s+)?VENTA|S[O0]N\s*:)/i;
const DESCUENTO = /DESCUENT|DSCT|DCT[O0]|AUSPICIAD|AH[O0]RR[O0]|^\W*(PR[O0]M[O0]|REBAJA|CUP[O0]N)/i;
const UNIDAD = '(?:NIU|UN\\w*|U|KGM?S?|KILOS?|BX|CJA?|PAQ\\w*|PQT?E?|LTR?S?|PZA?S?|BOL\\w*|DOC\\w*|ZZ|PK|BG)';
const num = (t: string) => Number(t.replace(',', '.'));
const red = (n: number) => Math.round(n * 100) / 100;
const cerca = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.06, b * 0.004);

function eanValido(c: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const d = [...c].map(Number), control = d.pop()!;
  const s = d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0);
  return (10 - (s % 10)) % 10 === control;
}

// Lo pesado en la tienda lleva un código propio que empieza con 2 y cambia con el peso: no sirve para reconocer
const codigoUtil = (c: string | undefined) => (c && eanValido(c) && !c.startsWith('2') ? c : null);

export function leerRenglones(renglones: string[], total: number | null): { items: Renglon[]; cuadra: boolean } {
  const items: Renglon[] = [];
  let espera: { texto: string; codigo: string | null } | null = null;
  let bruto = 0; // importe del último sin descuentos
  const pon = (texto: string, codigo: string | null, unidades: number, importe: number, unidad = '', comprobado = false) => {
    const t = texto.replace(/^[\s.:|*-]+|[\s.:|*-]+$/g, '').replace(/\s{2,}/g, ' ').slice(0, 120);
    if ((t.match(/[A-ZÁÉÍÓÚÑ]/gi) ?? []).length < 3 || !(unidades > 0) || !(importe > 0)) return;
    items.push({ texto: t, codigo, unidades, importe: red(importe), porPeso: /^(KG|KILO)/i.test(unidad), comprobado });
    bruto = red(importe);
    espera = null;
  };

  for (const crudo of renglones) {
    const linea = crudo.replace(/∪/g, 'U').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
    if (!linea) continue;
    if (items.length && FIN.test(linea)) break;
    if (/R\.?\s?U\.?\s?C\b|\d{2}[/-]\d{2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}/i.test(linea)) { espera = null; continue; }

    const m = /(-?)\s*(?:S\/\.?\s*)?(-?)(\d{1,3}(?:,\d{3})+|\d+)[.,](\d{2})\s*(-?)$/.exec(linea);
    const monto = m ? Number(m[3].replace(/,/g, '') + '.' + m[4]) : null;
    let resto = m ? linea.slice(0, m.index).trim() : linea;

    if (monto !== null && (DESCUENTO.test(resto) || ((m![1] || m![2] || m![5]) && items.length))) {
      const u = items[items.length - 1];
      if (u && monto < u.importe) u.importe = red(u.importe - monto);
      espera = null;
      continue;
    }

    // «2 UN X 4.10  8.20», debajo del nombre
    const q = new RegExp(`^(\\d+(?:[.,]\\d{1,3})?)\\s*(${UNIDAD})?\\s*[X*@]\\s*(?:S\\/\\.?\\s*)?(\\d+[.,]\\d{2,4})$`, 'i');
    const a = q.exec(resto), b = a ? null : q.exec(linea);
    if (a || b) {
      const n = num((a ?? b)![1]), unidad = (a ?? b)![2] ?? '', pu = num((a ?? b)![3]), imp = a ? monto! : red(n * pu);
      const u = items[items.length - 1];
      if (espera) pon((espera as { texto: string }).texto, (espera as { codigo: string | null }).codigo, n, imp, unidad, cerca(n * pu, imp));
      else if (u && cerca(n * pu, bruto)) { u.unidades = n; u.comprobado = true; u.porPeso = /^(KG|KILO)/i.test(unidad); }
      continue;
    }

    let codigo: string | undefined;
    const saca = (t: string) => { const k = /^(\d{6,14})\s*(?=\D)(.*)$/.exec(t); if (k) codigo ??= k[1]; return k ? k[2].trim() : t; };
    resto = saca(resto);
    if (monto === null) { espera = /[A-ZÁÉÍÓÚÑ]{3}/i.test(resto) ? { texto: resto, codigo: codigoUtil(codigo) } : espera; continue; }
    if (!resto) { if (espera) pon((espera as { texto: string }).texto, (espera as { codigo: string | null }).codigo, 1, monto); continue; }

    // Tabla de factura: «3 NIU ARROZ 5KG 24.50 73.50»
    const t = new RegExp(`^(\\d+(?:[.,]\\d{1,3})?)\\s+(${UNIDAD}\\s+)?(.+?)\\s+(\\d+[.,]\\d{2,6})$`, 'i').exec(resto);
    if (t && cerca(num(t[1]) * num(t[4]), monto)) { const n = saca(t[3]); pon(n, codigoUtil(codigo), num(t[1]), monto, t[2] ?? '', true); continue; }
    // «ARROZ 5KG 3 24.50 73.50»
    const t2 = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d{1,3})?)\\s*(${UNIDAD})?\\s+(\\d+[.,]\\d{2,6})$`, 'i').exec(resto);
    if (t2 && cerca(num(t2[2]) * num(t2[4]), monto)) { pon(t2[1], codigoUtil(codigo), num(t2[2]), monto, t2[3] ?? '', true); continue; }
    // «Producto 1 Un x 17.00»
    const t3 = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d{1,3})?)\\s*(${UNIDAD})?\\s*X$`, 'i').exec(resto);
    if (t3) { pon(t3[1], codigoUtil(codigo), num(t3[2]), num(t3[2]) * monto, t3[3] ?? '', false); continue; }
    pon(resto, codigoUtil(codigo), 1, monto);
  }

  const suma = red(items.reduce((s, x) => s + x.importe, 0));
  // Algunas facturas ponen los precios sin IGV
  if (total && items.length && !cerca(suma, total) && Math.abs(suma * 1.18 - total) < Math.max(0.1, total * 0.002)) {
    items.forEach((x) => (x.importe = red((x.importe * total) / suma)));
    return { items, cuadra: true };
  }
  const cuadra = !!total && items.length > 0 && Math.abs(suma - total) <= Math.max(0.06, items.length * 0.006);
  return { items, cuadra };
}

// ===== ¿Qué producto de la despensa es? =====

const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const VACIAS = new Set(['DE', 'DEL', 'LA', 'EL', 'EN', 'CON', 'PARA', 'Y', 'O', 'A']);
const palabras = (t: string) => plano(t).replace(/\(.*?\)/g, ' ').split(/[^A-Z0-9]+/).map((x) => (/[A-Z]/.test(x) ? x.replace(/(?<=[A-Z])0|0(?=[A-Z]{2})/g, 'O') : x)).filter((x) => x && !VACIAS.has(x));
const raiz = (p: string) => (p.length > 4 ? p.replace(/(?<=[AEIOU])S$|(?<=[LRNDZ])ES$/, '') : p);

// 1: está la palabra; menos: una abreviatura («EVAP», «AVN»)
function parecido(p: string, texto: string[]): number {
  const r = raiz(p);
  let mejor = 0;
  for (const t of texto) {
    if (raiz(t) === r || (r.length >= 5 && t.startsWith(r))) return 1;
    if (t.length >= 3 && t[0] === r[0] && t.length < r.length) {
      if (r.startsWith(t)) mejor = Math.max(mejor, t.length >= 4 ? 0.9 : 0.8);
      else if (!/[AEIOU\d]/.test(t.slice(1))) { let k = 0; for (const c of r) if (c === t[k]) k++; if (k === t.length) mejor = Math.max(mejor, 0.7); }
    }
  }
  return mejor;
}

export interface Sugerencia { idProducto: number; seguro: boolean }

// Los más parecidos primero. «seguro» solo si todas sus palabras están, empieza igual y no hay otro igual de bueno
export function sugerir(texto: string, productos: ProductoDTO[], enLista: Set<number>): Sugerencia[] {
  const t = palabras(texto);
  if (!t.length) return [];
  const l = productos.map((p) => {
    const w = palabras(p.nombre), s = w.map((x) => parecido(x, t));
    const puntos = w.length && s[0] > 0 ? (2 * s[0] + s.slice(1).reduce((a, b) => a + b, 0)) / (w.length + 1) : 0;
    return { id: p.idProducto!, puntos, n: w.length, empieza: w.length > 0 && parecido(w[0], [t[0]]) > 0, lista: enLista.has(p.idProducto!) };
  }).filter((x) => x.puntos >= 0.45)
    .sort((a, b) => Number(b.empieza) - Number(a.empieza) || b.puntos - a.puntos || b.n - a.n || Number(b.lista) - Number(a.lista));
  const [a, b] = l;
  const seguro = !!a && a.empieza && a.puntos >= 0.93 && (!b || !b.empieza || b.puntos < 0.93 || b.n < a.n);
  return l.slice(0, 5).map((x, i) => ({ idProducto: x.id, seguro: i === 0 && seguro }));
}

// ===== ¿Cuánto sube la despensa? =====

const EN_BASE: Record<string, [string, number]> = { KG: ['kg', 1], KGS: ['kg', 1], KILO: ['kg', 1], KILOS: ['kg', 1], G: ['kg', 0.001], GR: ['kg', 0.001], GRS: ['kg', 0.001], L: ['L', 1], LT: ['L', 1], LTS: ['L', 1], LTR: ['L', 1], ML: ['L', 0.001], CC: ['L', 0.001] };

// Lo que trae cada unidad comprada, en la unidad del producto; null si el papel no lo dice
export function contenidoDe(r: Renglon, unidad: string): number | null {
  const u = unidad.toLowerCase(), t = plano(r.texto).replace(/(?<=\d)O+(?=\d|\s?(KG|G|ML|L))/g, (x) => '0'.repeat(x.length));
  if (['kg', 'g', 'l', 'ml'].includes(u)) {
    const base = u === 'kg' || u === 'g' ? 'kg' : 'L', chico = u === 'g' || u === 'ml' ? 1000 : 1;
    if (r.porPeso) return base === 'kg' ? chico : null;
    const m = /(\d+(?:[.,]\d+)?)\s?(KGS?|KILOS?|GRS?|G|LTS?|LTR|L|ML|CC)(?![A-Z])/.exec(t);
    if (!m || EN_BASE[m[2]][0] !== base) return null;
    const pack = /\bX\s?(\d{1,2})(?:\s?UN\w*)?$/.exec(t);
    return Math.round(num(m[1]) * EN_BASE[m[2]][1] * chico * (pack && pack.index > m.index ? Number(pack[1]) : 1) * 1000) / 1000;
  }
  if (r.porPeso) return null;
  if (u !== 'unidad') return 1;
  const n = /X\s?(\d{1,3})(?:\s?UN\w*)?$/.exec(t); // «HUEVOS X 30 UND»
  return n && Number(n[1]) > 0 ? Number(n[1]) : 1;
}
