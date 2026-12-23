import { RoleListDTO } from '../../models/RoleListDTO';

// «¿Algo no está bien?»: pedidos de ayuda guardados como notificaciones (el backend no se modifica).
// La usuaria le escribe a la delegada; la delegada responde o lo pasa a la administración.
// Si nadie lo atiende en 2 días, pasa solo a la administración. idEvento = quién lo pidió.
export const TIPO_PEDIDO = 'PEDIDO';
export const TIPO_RESPUESTA = 'RESPUESTA';
export const DIAS_PARA_ESCALAR = 2;

export function idsConRol(roles: RoleListDTO[], rol: string): number[] {
  return [...new Set(roles.filter((r) => r.rol === rol).map((r) => r.userId))];
}

// Los pedidos con 2 días sin atender los pasa el backend a la administración (tareas diarias)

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
