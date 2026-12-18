import { Opcion } from '../../shared/crud/crud';

// Estados del egreso (entidad Egreso): PROGRAMADO → CONFIRMADO → EJECUTADO
export const ESTADOS_EGRESO: Opcion[] = [
  { valor: 'PROGRAMADO', texto: 'PROGRAMADO' },
  { valor: 'CONFIRMADO', texto: 'CONFIRMADO' },
  { valor: 'EJECUTADO', texto: 'EJECUTADO' },
];

export function chipEgreso(estado: string): string {
  return ({ PROGRAMADO: 't-pro', CONFIRMADO: 't-pen', EJECUTADO: 't-ok' } as Record<string, string>)[estado] ?? 't-rev';
}
