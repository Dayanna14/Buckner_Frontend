import { GastoListDTO } from '../../models/GastoListDTO';

// Ayudas de las pantallas de gastos
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function mesActual(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function mesAnterior(mes: string, n = 1): string {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 - n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function nombreMes(mes: string): string {
  return MESES[Number(mes.slice(5, 7)) - 1] ?? mes;
}

export function rangoMes(mes: string): { inicio: string; fin: string } {
  const [a, m] = mes.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  return { inicio: `${mes}-01`, fin: `${mes}-${String(ultimo).padStart(2, '0')}` };
}

// Mes elegido en la dirección (?mes=AAAA-MM); si no viene o es futuro, el actual
export function mesDe(valor: string | null): string {
  return valor && /^20\d{2}-(0[1-9]|1[0-2])$/.test(valor) && valor <= mesActual() ? valor : mesActual();
}

export function mesConAnio(mes: string): string {
  const n = nombreMes(mes);
  return `${n[0].toUpperCase()}${n.slice(1)} ${mes.slice(0, 4)}`;
}

export function soles(n: number): string {
  return 'S/ ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Descarga los gastos como archivo que abre Excel (CSV con ; y tildes)
export function descargarExcel(nombre: string, gastos: GastoListDTO[], categorias: Map<number, string>): void {
  const filas = [['Fecha', 'Concepto', 'Categoría', 'Monto (S/)', 'Estado', 'Registró'],
    ...gastos.map((g) => [g.fecha, g.concepto, categorias.get(g.idCategoria) ?? '', Number(g.monto).toFixed(2), g.estado, g.apodoRegistradoPor])];
  const csv = '\ufeff' + filas.map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nombre}.csv`;
  a.click();
  // Firefox necesita que el enlace siga vivo un momento después del clic
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// RF-130: un gasto está pendiente de revisión si su boleta no está confirmada
// o si no tiene boleta ni justificación autorizada
export function pendienteRevision(g: GastoListDTO, confirmadas: Set<number>): boolean {
  if (g.estado === 'ANULADO') return false;
  if (g.idComprobante) return !confirmadas.has(g.idComprobante);
  return !g.idJustificacionAutorizadaPor;
}
