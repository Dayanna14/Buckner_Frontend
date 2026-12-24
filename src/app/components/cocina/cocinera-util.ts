import { TurnoDTO } from '../../models/TurnoDTO';
import { ExcepcionTurnoDTO } from '../../models/ExcepcionTurnoDTO';
import { UsersListDTO } from '../../models/UsersListDTO';

// A quién le toca una actividad en una fecha ("AAAA-MM-DD"). Vacío si no hay turno.
// Si ya se aprobó un cambio, sale la chica que la reemplaza. A la que mira la pantalla le sale «Tú».
// Cocina se guarda con su día; basura y compras, con el domingo de su semana.
export function quienTiene(tipo: string, fecha: string, turnos: TurnoDTO[], usuarias: UsersListDTO[], cambios: ExcepcionTurnoDTO[] = [], miId?: number): string {
  const ids = turnos
    .filter((t) => t.tipoActividad === tipo && t.estado !== 'CANCELADO' && t.fechaProgramada.slice(0, 10) === fecha)
    .map((t) => cambios.find((c) => c.estado === 'APROBADA' && c.idTurno === t.idTurno && c.idSustituta)?.idSustituta ?? t.idUsuario);
  const n = [...new Set(ids)]
    .map((id) => (id && id === miId ? 'Tú' : usuarias.find((u) => u.id === id)?.apodo ?? ''))
    .filter(Boolean);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0] ?? '';
}

export function cocineraDe(fecha: string, turnos: TurnoDTO[], usuarias: UsersListDTO[], cambios: ExcepcionTurnoDTO[] = [], miId?: number): string {
  return quienTiene('COCINA', fecha, turnos, usuarias, cambios, miId);
}

// El siguiente día con turno de cocina después de una fecha
export function proximaCocina(despuesDe: string, turnos: TurnoDTO[], usuarias: UsersListDTO[], cambios: ExcepcionTurnoDTO[] = [], miId?: number): { fecha: string; quien: string } | null {
  const fechas = [...new Set(turnos.filter((t) => t.tipoActividad === 'COCINA' && t.estado !== 'CANCELADO').map((t) => t.fechaProgramada.slice(0, 10)))]
    .filter((f) => f > despuesDe).sort();
  for (const fecha of fechas) {
    const quien = cocineraDe(fecha, turnos, usuarias, cambios, miId);
    if (quien) return { fecha, quien };
  }
  return null;
}
