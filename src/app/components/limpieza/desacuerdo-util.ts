import { EntregaDTO } from '../../models/EntregaDTO';
import { TurnoDTO } from '../../models/TurnoDTO';
import { NotificacionListDTO } from '../../models/NotificacionListDTO';
import { ahoraLocal } from './limpieza-util';
import { TIPO_PEDIDO, leerPedido } from '../ayudacomponent/pedidos-util';

// Observada que la responsable ya corrigió: su compañera la vuelve a ver
export const yaCorregida = (e: EntregaDTO): boolean => e.estadoRevision === 'OBSERVADA' && !!e.fechaRevision && (e.fechaEntrega ?? '') > e.fechaRevision;
export const porCorregir = (e: EntregaDTO): boolean => e.estadoRevision === 'OBSERVADA' && !yaCorregida(e);

// Pedidos «No estoy de acuerdo con una revisión» que la administración todavía no atiende
export function pedidosDeRevision(notis: NotificacionListDTO[]): NotificacionListDTO[] {
  return notis.filter((n) => n.tipo === TIPO_PEDIDO && !n.leida && leerPedido(n.mensaje).clave === 'REVISION');
}

// Desacuerdos que esperan a la administración: rechazadas, u observadas cuya dueña pidió que alguien más la mire.
// Cuando ella decide, el servidor guarda la decisión y el caso sale de la lista. Si dio un plazo y venció sin corregir, vuelve.
export function desacuerdosPorDecidir(entregas: EntregaDTO[], turnos: TurnoDTO[], notis: NotificacionListDTO[], ahora: string = ahoraLocal()): EntregaDTO[] {
  const reclaman = new Set(pedidosDeRevision(notis).map((n) => n.idEvento));
  const vencida = (e: EntregaDTO) => e.decisionAdmin === 'NUEVA_CORRECCION' && porCorregir(e) && !!e.fechaLimiteCorreccion && e.fechaLimiteCorreccion < ahora;
  return entregas.filter((e) => vencida(e) || !e.decisionAdmin && (e.estadoRevision === 'RECHAZADA'
    || (porCorregir(e) && reclaman.has(turnos.find((t) => t.idTurno === e.idTurno)?.idUsuario ?? null))));
}

// La corrección que me toca y sigue en plazo. Puede ser de un turno del mes pasado: se entrega el último día y se corrige en el siguiente
export function correccionPendiente(entregas: EntregaDTO[], misTurnos: TurnoDTO[], ahora: string): EntregaDTO | null {
  const mios = new Set(misTurnos.map((t) => t.idTurno));
  return entregas.filter((e) => mios.has(e.idTurno) && porCorregir(e) && (e.fechaLimiteCorreccion ?? '') >= ahora)
    .sort((a, b) => (b.fechaRevision ?? '').localeCompare(a.fechaRevision ?? ''))[0] ?? null;
}
