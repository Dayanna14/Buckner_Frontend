import type { Workbook } from 'exceljs';
import { FilaInformeDTO, InformeMesDTO } from '../../models/InformeMesDTO';
import { MESES, mesAnterior, nombreMes } from './gasto-util';

// El informe económico con el mismo formato que usa la administración: un bloque por grupo,
// el saldo se arrastra de fila en fila con fórmulas y al final está la devolución.
const TITULOS: Record<string, string> = {
  'Alimentación': 'ALIMENTACIÓN', 'Educación': 'EDUCACIÓN', 'Salud': 'SALUD', 'Aseo, vivienda y vestido': 'UTILES DE ASEO PERSONAL, VIVIENDA Y VESTIDO',
  'Actividades': 'ACTIVIDADES', 'Mantenimiento': 'SERVICIOS DE MANTENIMIENTO', 'Movilidad': 'MOVILIDADES', 'Gastos administrativos': 'GASTOS ADMINISTRATIVOS',
};
const MONEDA = '_-"S/."* #,##0.00_-;\\-"S/."* #,##0.00_-;_-"S/."* "-"??_-;_-@_-';
const redondo = (n: number) => Math.round(n * 100) / 100;

export interface GrupoInforme { nombre: string; codigo: string; filas: FilaInformeDTO[] }

// Los grupos del mes, en orden, cada uno con sus gastos
export function agrupar(i: InformeMesDTO): GrupoInforme[] {
  return i.periodo.grupos.map((g) => ({ nombre: g.nombre, codigo: g.codigo ?? '', filas: i.filas.filter((f) => f.idCategoria === g.idCategoria) }));
}

// Los comprobantes de antes no tenían tipo: se deduce de la serie
export function tipoDe(f: FilaInformeDTO): string {
  return f.tipo ?? (/^F/i.test(f.serie ?? '') ? 'F' : /^B/i.test(f.serie ?? '') ? 'B' : '');
}

export function armarExcel(w: Workbook, i: InformeMesDTO): void {
  const p = i.periodo;
  w.calcProperties.fullCalcOnLoad = true; // Excel recalcula al abrir
  const mes = nombreMes(p.mes).toUpperCase(), anio = p.mes.slice(0, 4);
  const antes = mesAnterior(p.mes);
  const s = w.addWorksheet(`${mes} ${anio}`, { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  [11.4, 13.3, 26, 9, 17, 42, 18, 18, 16, 8].forEach((x, k) => (s.getColumn(k + 1).width = x));
  const linea = { style: 'thin' as const, color: { argb: 'FF000000' } };
  let n = 0;
  const fila = (v: any[], color?: string, negrita = false): number => {
    n++;
    const r = s.getRow(n);
    for (let k = 1; k <= 10; k++) {
      const c = r.getCell(k), x = v[k - 1];
      if (x !== '' && x !== undefined && x !== null) c.value = x;
      c.border = { top: linea, left: linea, bottom: linea, right: linea };
      c.font = { name: 'Calibri', size: 11, bold: negrita };
      c.alignment = { vertical: 'middle', wrapText: k === 3 || k === 6, horizontal: [1, 2, 4, 5, 10].includes(k) ? 'center' : undefined };
      if (color) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      if (k > 6 && k < 10) c.numFmt = MONEDA;
      if (k === 2) c.numFmt = 'd/m/yyyy';
    }
    return n;
  };
  const f = (formula: string, result: number) => ({ formula, result: redondo(result) });
  const cab = ['FECHA', 'RAZON SOCIAL', 'T/ D', 'Nro'], fin = ['INGRESOS', 'EGRESOS', 'SALDO', 'ITEM'];

  for (const t of ['BUCKNER- HTL', `INFORME ECONOMICO MES DE ${mes} ${anio}`]) {
    fila([t], 'FFBDD6EE', true);
    s.mergeCells(n, 1, n, 10);
    s.getCell(n, 1).alignment = { horizontal: 'center' };
  }
  const recibido = Number(p.montoRecibido), comision = Number(p.comisionBancaria);
  fila(['', ...cab, 'DETALLE', ...fin], 'FFF7CAAC', true);
  fila(['', '', 'BCP', '', '', `Saldo del mes de ${MESES[Number(antes.slice(5)) - 1].toUpperCase()} del ${antes.slice(0, 4)}`, 0, 0], 'FFADB9CA', true);
  fila(['', p.fechaRecepcion ? new Date(p.fechaRecepcion + 'T00:00:00Z') : '', 'BCP', '', '', 'Cargo a cuenta de la administración', recibido]);
  fila(['', '', '', '', '', 'Comisión mantenimiento e ITF', '', comision]);
  let saldo = recibido - comision;
  fila(['', '', '', '', '', 'TOTAL', f('SUM(G4:G6)', recibido), f('SUM(H4:H6)', comision), f('G7-H7', saldo)], 'FFADB9CA', true);

  let anterior = 'I7';
  const totales = ['H7'];
  for (const g of agrupar(i)) {
    const titulo = TITULOS[g.nombre] ?? g.nombre.toUpperCase();
    fila(['COD', ...cab, titulo, ...fin], 'FFF7CAAC', true);
    const desde = n + 1;
    let previo = anterior, suma = 0;
    g.filas.forEach((x, k) => {
      const monto = Number(x.monto);
      saldo -= monto;
      suma += monto;
      const numero = (x.numero ?? '').replace(/^0+(?=\d)/, '');
      const r = n + 1;
      fila([g.codigo, new Date(x.fecha + 'T00:00:00Z'), x.tienda ?? '', tipoDe(x), /^\d{1,15}$/.test(numero) ? Number(numero) : numero, x.detalle, '', monto, f(`${previo}-H${r}`, saldo), k + 1]);
      previo = `I${r}`;
    });
    const r = n + 1;
    fila(['', '', '', '', '', 'TOTAL ' + titulo, '', g.filas.length ? f(`SUM(H${desde}:H${r - 1})`, suma) : 0, f(`${anterior}-H${r}`, saldo)], 'FFC5E0B3', true);
    anterior = `I${r}`;
    totales.push(`H${r}`);
  }
  const t = n + 1;
  fila(['', '', '', '', '', `TOTALES ${mes}`, f('G7', recibido), f(totales.join('+'), recibido - saldo), f(`G${t}-H${t}`, saldo)], 'FFFFE598', true);
  const devuelto = Number(p.montoDevuelto ?? 0);
  fila(['', p.fechaDevolucion ? new Date(p.fechaDevolucion + 'T00:00:00Z') : '', 'BCP', '', '', 'Devolución saldo a la CTA Buckner Perú', '', devuelto, f(`I${t}-H${t + 1}`, saldo - devuelto)], 'FFADB9CA', true);
  s.pageSetup.printArea = `A1:J${n}`;
  s.views = [{ state: 'frozen', ySplit: 3 }];
}
