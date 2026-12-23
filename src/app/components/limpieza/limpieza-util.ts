import { Opcion } from '../crudcomponent/crudcomponent';
import { TurnoDTO } from '../../models/TurnoDTO';
import { ZonaDTO } from '../../models/ZonaDTO';

// ===== Bloque 3: valores que usa el backend =====
export const FRECUENCIAS: Opcion[] = ['DIARIA', 'SEMANAL', 'QUINCENAL', 'MENSUAL'].map((v) => ({ valor: v, texto: v }));
export const TIPOS_TURNO: Opcion[] = [
  { valor: 'LIMPIEZA', texto: 'Limpieza' },
  { valor: 'COCINA', texto: 'Cocina' },
  { valor: 'COMPRAS', texto: 'Compras' },
  { valor: 'BASURA', texto: 'Basura' },
];
export const ESTADOS_TURNO: Opcion[] = ['PENDIENTE', 'CUMPLIDO', 'INCUMPLIDO', 'CANCELADO'].map((v) => ({ valor: v, texto: v }));
export const ESTADOS_EXCEPCION: Opcion[] = ['PENDIENTE', 'APROBADA', 'RECHAZADA'].map((v) => ({ valor: v, texto: v }));
// PENDIENTE: espera revisión · OBSERVADA: la revisora pidió corregir · ACEPTADA / ACEPTADA_AUTOMATICA: cerrada
export const ESTADOS_ENTREGA: Opcion[] = ['PENDIENTE', 'EN_REVISION', 'OBSERVADA', 'RECHAZADA', 'ACEPTADA', 'ACEPTADA_AUTOMATICA'].map((v) => ({ valor: v, texto: v.replace('_', ' ') }));

export function chipTurno(e: string): string {
  return ({ PENDIENTE: 't-pen', CUMPLIDO: 't-ok', INCUMPLIDO: 't-mal', CANCELADO: 't-rev' } as Record<string, string>)[e] ?? 't-rev';
}
export function chipExcepcion(e: string): string {
  return ({ PENDIENTE: 't-pen', APROBADA: 't-ok', RECHAZADA: 't-mal' } as Record<string, string>)[e] ?? 't-rev';
}
export function chipEntrega(e: string): string {
  if (e?.startsWith('ACEPTADA')) return 't-ok';
  return ({ PENDIENTE: 't-pro', EN_REVISION: 't-pro', OBSERVADA: 't-pen', CORREGIDA: 't-pro', RECHAZADA: 't-mal' } as Record<string, string>)[e] ?? 't-rev';
}
export function textoEntrega(e: string): string {
  return ({ PENDIENTE: 'POR REVISAR', EN_REVISION: 'EN REVISIÓN', OBSERVADA: 'OBSERVADA', CORREGIDA: 'CORREGIDA', RECHAZADA: 'RECHAZADA', ACEPTADA: 'ACEPTADA', ACEPTADA_AUTOMATICA: 'ACEPTADA (AUTO)' } as Record<string, string>)[e] ?? e;
}
export const aceptada = (e: string | null | undefined) => !!e && e.startsWith('ACEPTADA');

// Ícono de una zona según su nombre (como en el mockup)
export function iconoZona(nombre: string): string {
  const n = (nombre ?? '').toLowerCase();
  if (n.includes('cocina')) return 'kitchen';
  if (n.includes('sala') || n.includes('comedor')) return 'weekend';
  if (n.includes('baño') || n.includes('bano')) return 'bathtub';
  if (n.includes('lavander')) return 'local_laundry_service';
  if (n.includes('patio') || n.includes('jard')) return 'yard';
  if (n.includes('escaler')) return 'stairs';
  if (n.includes('dormi') || n.includes('cuarto')) return 'bed';
  return 'cleaning_services';
}

// ===== Fechas =====
export function aISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function deISO(v: string): Date {
  const [a, m, d] = v.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
}
export function mesISO(d = new Date()): string {
  return aISO(d).slice(0, 7);
}
export function finDeMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  return aISO(new Date(a, m, 0));
}
export function nombreMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  const t = new Date(a, m - 1, 1).toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export function sumarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  return mesISO(new Date(a, m - 1 + n, 1));
}
export function fechaLarga(v: string | null | undefined): string {
  if (!v) return '—';
  return deISO(v).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
}
// Cuándo es un turno, según su frecuencia:
// limpieza = todo el mes · basura y compras = toda la semana (lunes a domingo, se guarda el domingo) · cocina = ese día
export function periodoTurno(t: { tipoActividad: string; fechaProgramada: string } | null | undefined, corto = false): string {
  if (!t?.fechaProgramada) return '—';
  const f = t.fechaProgramada.slice(0, 10);
  if (t.tipoActividad === 'LIMPIEZA') return (corto ? '' : 'todo ') + nombreMes(f.slice(0, 7)).toLowerCase();
  if (t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS') {
    const dom = deISO(f);
    const lun = new Date(dom); lun.setDate(dom.getDate() - 6);
    const mes = (d: Date) => d.toLocaleDateString('es-PE', { month: corto ? 'short' : 'long' }).replace('.', '').toLowerCase();
    return lun.getMonth() === dom.getMonth()
      ? `semana del ${lun.getDate()} al ${dom.getDate()} de ${mes(dom)}`
      : `semana del ${lun.getDate()} de ${mes(lun)} al ${dom.getDate()} de ${mes(dom)}`;
  }
  return corto ? deISO(f).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }) : fechaLarga(f);
}

export function fechaHora(v: string | null | undefined): string {
  if (!v) return '—';
  const d = new Date(v);
  return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit' });
}
// LocalDateTime de Java sin zona: "2026-12-18T14:05:00"
export function ahoraLocal(horas = 0): string {
  const d = new Date(Date.now() + horas * 3600000);
  return `${aISO(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

// ===== Entregas del mes según la frecuencia de la zona =====
// MENSUAL: 1 (último día) · QUINCENAL: día 15 y último · SEMANAL: cada domingo · DIARIA: se trata como semanal
export function fechasDeEntrega(mes: string, frecuencia: string): string[] {
  const fin = finDeMes(mes);
  if (frecuencia === 'MENSUAL' || !frecuencia) return [fin];
  if (frecuencia === 'QUINCENAL') return [`${mes}-15`, fin];
  const r: string[] = [];
  const d = deISO(`${mes}-01`);
  while (aISO(d) <= fin) {
    if (d.getDay() === 0) r.push(aISO(d));
    d.setDate(d.getDate() + 1);
  }
  if (!r.length || r[r.length - 1] !== fin) r.push(fin);
  return r;
}

// La más frecuente manda (si una zona del grupo es semanal, se entrega cada semana)
export function frecuenciaDe(zonas: ZonaDTO[]): string {
  const orden = ['DIARIA', 'SEMANAL', 'QUINCENAL', 'MENSUAL'];
  return zonas.map((z) => z.frecuencia).sort((a, b) => orden.indexOf(a) - orden.indexOf(b))[0] ?? 'MENSUAL';
}

// El período de entrega en el que cae una fecha: [desde, hasta]
export function periodoDe(fecha: string, fechas: string[]): [string, string] {
  let desde = fecha.slice(0, 8) + '01';
  for (const f of fechas) {
    if (fecha <= f) return [desde, f];
    const d = deISO(f); d.setDate(d.getDate() + 1); desde = aISO(d);
  }
  return [desde, fechas[fechas.length - 1]];
}

// Fotos de la entrega: el backend guarda un solo texto (máx. 500), así que van separadas por espacio
export const LIMITE_EVIDENCIA = 500;
export function fotosDe(url: string | null | undefined): string[] {
  return (url ?? '').split(/\s+/).filter((x) => /^https?:\/\//.test(x));
}

export function esTurnoDeMes(t: TurnoDTO, mes: string): boolean {
  return (t.fechaProgramada ?? '').startsWith(mes);
}

// «Limpiezas al día» (Panel y Limpieza usan la misma regla): un turno de limpieza del mes está al día
// si su última entrega fue aceptada, o si todavía no vence su plazo y no fue rechazada
export function porcentajeAlDia(turnos: { idTurno: number | null; fechaProgramada: string }[], estadoDe: (idTurno: number | null) => string | null, hoy: string): number {
  if (!turnos.length) return 100;
  const alDia = turnos.filter((t) => {
    const e = estadoDe(t.idTurno) ?? '';
    return e.startsWith('ACEPTADA') || (t.fechaProgramada >= hoy && !e.startsWith('RECHAZADA'));
  });
  return Math.round((alDia.length / turnos.length) * 100);
}
