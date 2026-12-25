// Convierte lo que dice el QR de SUNAT y las letras del comprobante en los datos del gasto.
// Lo que no es seguro queda marcado para que quien compró lo revise.

export const RUC_BUCKNER = '20513860511';
export type Dato = 'tipo' | 'serie' | 'numero' | 'fecha' | 'total' | 'rucEmisor' | 'tienda';

export interface Lectura {
  tipo: 'F' | 'B' | null;
  serie: string;
  numero: string;
  fecha: string; // AAAA-MM-DD
  total: number | null;
  rucEmisor: string;
  rucCliente: string;
  tienda: string;
  seguros: Set<Dato>;
}

export function lecturaVacia(): Lectura {
  return { tipo: null, serie: '', numero: '', fecha: '', total: null, rucEmisor: '', rucCliente: '', tienda: '', seguros: new Set() };
}

// El último número del RUC se calcula con los otros diez: así se detecta uno mal leído
export function rucValido(r: string): boolean {
  if (!/^(10|15|16|17|20)\d{9}$/.test(r)) return false;
  const s = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((a, p, i) => a + p * Number(r[i]), 0);
  return (11 - (s % 11)) % 10 === Number(r[10]);
}

const sinCeros = (n: string) => n.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
const tipoDe = (codigo: number, serie: string): 'F' | 'B' | null => (codigo === 1 ? 'F' : codigo === 3 ? 'B' : /^F/.test(serie) ? 'F' : /^B/.test(serie) ? 'B' : null);
function fechaISO(t: string): string {
  const a = /(20\d{2})-(\d{2})-(\d{2})/.exec(t);
  if (a) return a[0];
  const b = /\b(\d{2})[/-](\d{2})[/-](20\d{2}|\d{2})\b/.exec(t);
  return b ? `${b[3].length === 2 ? '20' + b[3] : b[3]}-${b[2]}-${b[1]}` : '';
}
function esFecha(f: string): boolean {
  const d = new Date(f + 'T00:00:00');
  return /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(d.getTime()) && d.getDate() === Number(f.slice(8));
}

// RUC|tipo|serie|número|IGV|total|fecha|tipo de documento del cliente|documento|
export function deQR(texto: string): Lectura {
  const l = lecturaVacia();
  const p = texto.split('|').map((x) => x.trim());
  if (p.length < 7) return l;
  const pon = (d: Dato, ok: boolean) => { if (ok) l.seguros.add(d); };
  if (rucValido(p[0])) { l.rucEmisor = p[0]; pon('rucEmisor', true); }
  l.serie = p[2].toUpperCase();
  l.numero = sinCeros(p[3]);
  l.tipo = tipoDe(Number(p[1]), l.serie);
  pon('serie', /^[A-Z0-9]{4}$/.test(l.serie)); pon('numero', !!l.numero); pon('tipo', !!l.tipo);
  const total = Number(p[5].replace(/,/g, ''));
  if (total > 0) { l.total = Math.round(total * 100) / 100; pon('total', true); }
  const f = fechaISO(p[6]);
  if (esFecha(f)) { l.fecha = f; pon('fecha', true); }
  // Si el cliente se identificó con DNI no se guarda: solo interesa el RUC de la empresa
  if (/^\d{11}$/.test(p[8] ?? '')) l.rucCliente = p[8];
  return l;
}

const monto = (t: string): number | null => {
  const m = /(\d{1,3}(?:,\d{3})+|\d+)[.:]\s?(\d{2})\s*-?\s*$/.exec(t.trim());
  return m ? Number(m[1].replace(/,/g, '') + '.' + m[2]) : null;
};

export function deLetras(renglones: string[], hoy: string): Lectura {
  const l = lecturaVacia();
  const R = renglones.map((x) => x.trim()).filter(Boolean);
  const U = R.join('\n').toUpperCase();
  // En los números la O y la I son 0 y 1 mal leídos
  const rucs = [...U.replace(/[^\S\n]/g, ' ').matchAll(/(?:^|\D)((?:10|15|16|17|20)\d{9})(?!\d)/g)].map((m) => m[1]).filter(rucValido);
  l.rucEmisor = rucs.find((x) => x !== RUC_BUCKNER) ?? '';
  if (l.rucEmisor) l.seguros.add('rucEmisor'); // el dígito de control ya lo comprueba
  if (rucs.includes(RUC_BUCKNER)) l.rucCliente = RUC_BUCKNER;

  const s = /\b([FBE][A-Z0-9]{3})\s*-\s*(\d{1,8})\b/.exec(U);
  if (s) { l.serie = s[1][0] + s[1].slice(1).replace(/O/g, '0'); l.numero = sinCeros(s[2]); }
  l.tipo = /FACTURA/.test(U) ? 'F' : /BOLETA/.test(U) ? 'B' : tipoDe(0, l.serie);

  for (const r of R) {
    let f = fechaISO(r);
    if (!esFecha(f)) continue;
    // Una compra es de este año o del anterior: «2020» suele ser «2026» mal leído
    if (f > hoy || Number(hoy.slice(0, 4)) - Number(f.slice(0, 4)) > 1) f = hoy.slice(0, 4) + f.slice(4);
    if (esFecha(f) && f <= hoy) { l.fecha = f; break; }
  }

  // Total: el que más se repite en las líneas de total; es seguro si cuadra con el IGV
  const cuenta = new Map<number, number>();
  for (const r of R) {
    if (!/T[O0]TA|PAGAR|IMP[O0]RTE/i.test(r) || /SUB|D[EI]SC|DSCT|AHORR/i.test(r)) continue;
    const m = monto(r);
    if (m) cuenta.set(m, (cuenta.get(m) ?? 0) + 1);
  }
  const igv = R.filter((r) => /I\.?\s?G\.?\s?V/i.test(r)).map(monto).find((x) => x);
  const cuadra = (t: number) => !!igv && Math.abs((t / 1.18) * 0.18 - igv) < 0.02;
  const orden = [...cuenta.entries()].sort((a, b) => Number(cuadra(b[0])) - Number(cuadra(a[0])) || b[1] - a[1] || b[0] - a[0]);
  if (orden.length) { l.total = orden[0][0]; if (cuadra(l.total)) l.seguros.add('total'); }

  // El nombre de la tienda es el primer renglón con letras, antes del RUC y sin ser una dirección
  const i = R.findIndex((r) => /R\.?\s?U\.?\s?C/i.test(r));
  l.tienda = ((i > 0 ? R.slice(0, i) : R.slice(0, 3)).find((r) => /[A-ZÁÉÍÓÚÑ]{4}/i.test(r) && !/^(CAL|AV|JR|LT|MZ|CALLE|LOTE|PSJE|URB)\b/i.test(r)) ?? '').slice(0, 80);
  return l;
}

// Junta las tres fuentes: manda el QR; si solo se leyó en parte, sus votos; el resto sale de las letras
export function juntar(qr: string | null, votos: Record<string, number>, renglones: string[], hoy: string): Lectura {
  const a = qr ? deQR(qr) : lecturaVacia();
  const b = deLetras(renglones, hoy);
  const mejor = Object.entries(votos).sort((x, y) => y[1] - x[1])[0];
  if (!qr && mejor) {
    const [t, serie, n, total] = mejor[0].split('|');
    a.serie = serie; a.numero = n; a.total = Number(total); a.tipo = tipoDe(Number(t), serie);
    if (mejor[1] > 1) (['serie', 'numero', 'total', 'tipo'] as Dato[]).forEach((d) => a.seguros.add(d));
  }
  const r = lecturaVacia();
  for (const k of ['tipo', 'serie', 'numero', 'fecha', 'total', 'rucEmisor', 'tienda'] as Dato[]) {
    const de = a[k] ? a : b;
    (r as any)[k] = de[k];
    if (de.seguros.has(k)) r.seguros.add(k);
  }
  // La fecha del QR no puede ser futura; con una fecha rara es mejor preguntar
  if (r.fecha > hoy) { r.fecha = ''; r.seguros.delete('fecha'); }
  r.rucCliente = a.rucCliente || b.rucCliente;
  return r;
}

// Propone el grupo por palabras del comprobante; quien compró lo puede cambiar
const PISTAS: [string, RegExp][] = [
  ['Mantenimiento', /SOLGAS|\bGAS\b|FERRET|SEDAPAL|\bLUZ DEL SUR|\bPLUZ\b|GASFIT|PINTURA/],
  ['Salud', /FARMA|BOTICA|CLINICA|MEDIC/],
  ['Educación', /LIBRER|CUADERNO|LAPIC|COPIAS|PAPELER/],
  ['Movilidad', /TAXI|PEAJE|PASAJE|ESTACIONAMIENTO/],
  ['Aseo, vivienda y vestido', /DETERG|LEJIA|JAB[O0]N|SHAMP|PALM[O0]L|C[O0]LGATE|PAPEL HIG|DESINF|SUAVIZ/],
  ['Alimentación', /ARR[O0]Z|LECHE|P[O0]LL[O0]|ACEITE|AZ[UÚ]CAR|FRUTA|VERDURA|\bPAN\b|AVENA|HUEV|FIDE[O0]/],
];
export function grupoSugerido(renglones: string[]): string | null {
  const t = renglones.join(' ').toUpperCase();
  return PISTAS.find(([, r]) => r.test(t))?.[0] ?? null;
}
