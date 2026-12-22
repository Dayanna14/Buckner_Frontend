import { UsersListDTO } from '../../models/UsersListDTO';
import { Opcion } from '../crudcomponent/crudcomponent';

// Estados del período (entidad PeriodoDelegada)
export const ESTADOS_PERIODO: Opcion[] = [
  { valor: 'PROPUESTA', texto: 'PROPUESTA' },
  { valor: 'PROGRAMADA', texto: 'PROGRAMADA' },
  { valor: 'ACTIVA', texto: 'ACTIVA' },
  { valor: 'FINALIZADA', texto: 'FINALIZADA' },
  { valor: 'ANTICIPADA', texto: 'ANTICIPADA' },
];

export function chipPeriodo(estado: string): string {
  return ({ ACTIVA: 't-ok', PROGRAMADA: 't-pro', PROPUESTA: 't-pen', FINALIZADA: 't-rev', ANTICIPADA: 't-dur' } as Record<string, string>)[estado] ?? 't-rev';
}

// Mismas reglas que el backend, más las que evitan datos raros
export function validarPeriodo(p: any, todos: any[], usuarias: UsersListDTO[]): string | null {
  if (p.fechaFin < p.fechaInicio) return 'La fecha de fin no puede ser anterior a la fecha de inicio.';
  const otros = todos.filter((x) => x.idPeriodo !== p.idPeriodo);
  if ((p.estado === 'PROGRAMADA' || p.estado === 'ACTIVA')
      && otros.some((x) => (x.estado === 'PROGRAMADA' || x.estado === 'ACTIVA') && x.fechaInicio <= p.fechaFin && x.fechaFin >= p.fechaInicio)) {
    return 'Las fechas se cruzan con otro período de delegada PROGRAMADA o ACTIVA.';
  }
  if (p.estado === 'ACTIVA' && otros.some((x) => x.estado === 'ACTIVA')) return 'Ya hay una delegada ACTIVA. Termina ese período primero.';
  if (p.estado === 'ANTICIPADA') {
    if (!p.motivoCambio?.trim()) return 'Escribe el motivo: el período terminó antes de tiempo.';
    if (!p.fechaFinEfectiva) return 'Pon la fecha en que terminó (fin efectivo).';
  }
  if (p.fechaFinEfectiva && (p.fechaFinEfectiva < p.fechaInicio || p.fechaFinEfectiva > p.fechaFin)) {
    return 'El fin efectivo tiene que estar entre la fecha de inicio y la de fin.';
  }
  const u = usuarias.find((x) => x.id === p.idUsuario);
  if (u && !u.enabled && (p.estado === 'ACTIVA' || p.estado === 'PROGRAMADA')) return `La cuenta de ${u.apodo} está de baja.`;
  return null;
}
