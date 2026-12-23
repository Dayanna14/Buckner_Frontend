import { RoleListDTO } from '../../models/RoleListDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { Opcion } from '../crudcomponent/crudcomponent';

// Ayudas que comparten las pantallas del bloque Usuarias y residencia

// Fecha de hoy como "AAAA-MM-DD" (hora de Lima, no UTC)
export function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Usuarias para un desplegable (por defecto solo las activas; Rocío, la administrativa, no es beneficiaria)
export function opcionesUsuarias(lista: UsersListDTO[], soloActivas = true): Opcion[] {
  return lista
    .filter((u) => !soloActivas || u.enabled)
    .sort((a, b) => (a.apodo ?? '').localeCompare(b.apodo ?? ''))
    .map((u) => ({ valor: u.id, texto: `${u.apodo} (${u.username})` }));
}

export function apodoDe(lista: UsersListDTO[], id: number | null | undefined): string {
  return lista.find((u) => u.id === id)?.apodo ?? (id ? `#${id}` : '—');
}

// Quien inició sesión (para "registrado por")
export function yoDe(lista: UsersListDTO[]): UsersListDTO | undefined {
  const username = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('username') : '') ?? '';
  return lista.find((u) => u.username?.toLowerCase() === username.toLowerCase());
}

export function iniciales(nombre: string): string {
  return (nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('') || '?';
}

// r•••@gmail.com
export function enmascararCorreo(correo: string): string {
  const [u, d] = (correo ?? '').split('@');
  return d ? `${u.charAt(0)}•••@${d}` : '—';
}

// Contraseña temporal fácil de dictar (ej.: Casa-7K2m-Lima); 8 a 72 caracteres como pide el backend
export function generarTemporal(): string {
  const palabras = ['Casa', 'Luna', 'Sol', 'Lima', 'Beca', 'Red', 'Mar', 'Flor'];
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const n = new Uint32Array(6);
  crypto.getRandomValues(n);
  const medio = Array.from(n.slice(0, 4), (x) => letras[x % letras.length]).join('');
  return `${palabras[n[4] % palabras.length]}-${medio}-${palabras[n[5] % palabras.length]}`;
}

// "2026-12-17" → "17/12/2026"
export function fechaCorta(v: string | null | undefined): string {
  if (!v) return '—';
  const [a, m, d] = String(v).substring(0, 10).split('-');
  return d ? `${d}/${m}/${a}` : String(v);
}

// Las 4 actividades de la inducción de una usuaria nueva ("2 de 4 actividades")
export const PASOS_INDUCCION = [
  'Recorrido por la casa y normas',
  'Presentación con el grupo',
  'Primera entrega de limpieza',
  'Conversación sobre convivencia',
];

export const ACTIVIDADES = ['LIMPIEZA', 'COCINA', 'COMPRAS', 'BASURA'];
export const NOMBRE_ACTIVIDAD: Record<string, string> = { LIMPIEZA: 'Limpieza', COCINA: 'Cocina', COMPRAS: 'Compras', BASURA: 'Basura' };
// Cada cuánto toca cada actividad y qué significa estar a cargo
export const FRECUENCIA_ACTIVIDAD: Record<string, { cada: string; detalle: string }> = {
  LIMPIEZA: { cada: 'Mensual', detalle: 'Te encargas de una zona de la casa todo el mes.' },
  COMPRAS: { cada: 'Semanal', detalle: 'Te encargas de las compras toda la semana, de lunes a domingo.' },
  BASURA: { cada: 'Semanal', detalle: 'Te encargas de sacar la basura toda la semana, de lunes a domingo.' },
  COCINA: { cada: 'Diaria', detalle: 'Cocinas el día que te toca, según el menú de la semana.' },
};

// Mensaje del backend (BusinessException, @Valid) o uno por defecto
export function textoError(err: any, porDefecto: string): string {
  const e = err?.error;
  if (e?.message) return e.message;
  if (e && typeof e === 'object') {
    const primero = Object.values(e).find((x) => typeof x === 'string');
    if (primero) return String(primero);
  }
  if (err?.status === 0) return 'No hay conexión con el servidor.';
  if (err?.status === 403) return 'No tienes permiso para hacer esto.';
  return porDefecto;
}

// Encargos fijos de la casa (cargo institucional): no son turnos ni permisos
export const CARGOS_SUGERIDOS = [
  'Encargada de primeros auxilios',
  'Encargada de la mochila de emergencia',
  'Brigadista de evacuación',
  'Encargada de botiquín',
  'Representante de cocina',
  'Representante de limpieza',
  'Encargada de biblioteca',
];

// /api/users no trae los roles: se cruzan con /api/roles (como en Usuarias)
export function conRoles(usuarias: UsersListDTO[], roles: RoleListDTO[]): UsersListDTO[] {
  return usuarias.map((u) => ({ ...u, roles: roles.filter((r) => r.userId === u.id).map((r) => r.rol) }));
}
