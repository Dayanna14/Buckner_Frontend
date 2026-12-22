import { NotificacionListDTO } from '../../models/NotificacionListDTO';
import { RoleListDTO } from '../../models/RoleListDTO';
import { ahoraLocal } from '../limpieza/limpieza-util';

// «¿Algo no está bien?»: pedidos de ayuda guardados como notificaciones (el backend no se modifica).
// La usuaria le escribe a la delegada; la delegada responde o lo pasa a la administración.
// Si nadie lo atiende en 2 días, pasa solo a la administración. idEvento = quién lo pidió.
export const TIPO_PEDIDO = 'PEDIDO';
export const TIPO_RESPUESTA = 'RESPUESTA';
export const DIAS_PARA_ESCALAR = 2;

export function idsConRol(roles: RoleListDTO[], rol: string): number[] {
  return [...new Set(roles.filter((r) => r.rol === rol).map((r) => r.userId))];
}

// Pedidos a una delegada con más de 2 días sin atender
export function pedidosVencidos(todas: NotificacionListDTO[], roles: RoleListDTO[]): NotificacionListDTO[] {
  const delegadas = idsConRol(roles, 'DELEGADA');
  const admins = idsConRol(roles, 'ADMIN');
  const limite = ahoraLocal(-24 * DIAS_PARA_ESCALAR);
  return todas.filter((n) => n.tipo === TIPO_PEDIDO && !n.leida && delegadas.includes(n.idUsuario)
    && !admins.includes(n.idUsuario) && (n.fecha ?? '') < limite);
}

// Qué puede pedir una chica en «¿Algo no está bien?»
export const MOTIVOS_PEDIDO: Record<string, string> = {
  TURNO: 'No puede cumplir su turno',
  REVISION: 'No está de acuerdo con una revisión',
  DATOS: 'Sus datos están mal',
  OTRA: 'Otra cosa',
};

// El mensaje se guarda como "[CLAVE] texto" para poder mostrar el motivo
export function armarPedido(clave: string, texto: string): string {
  return `[${clave}] ${texto}`.slice(0, 500);
}
export function leerPedido(mensaje: string): { clave: string; categoria: string; texto: string } {
  const m = /^\[([A-Z]+)\]\s*([\s\S]*)$/.exec(mensaje ?? '');
  const clave = m?.[1] ?? 'OTRA';
  return { clave, categoria: MOTIVOS_PEDIDO[clave] ?? 'Otra cosa', texto: m ? m[2] : mensaje };
}
