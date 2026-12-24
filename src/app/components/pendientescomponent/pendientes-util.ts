import { PendienteCasaDTO } from '../../models/PendienteCasaDTO';

export interface TipoPendiente { valor: string; texto: string; titulo: string; icono: string; ayuda: string; }

export const TIPOS_PENDIENTE: TipoPendiente[] = [
  { valor: 'PLATOS_SUCIOS', texto: 'Platos sucios', titulo: 'Hay platos sucios', icono: 'local_dining', ayuda: 'Cada una dirá si son suyos.' },
  { valor: 'SIN_GUARDAR', texto: 'Cosas sin guardar', titulo: 'Hay cosas sin guardar', icono: 'inventory_2', ayuda: 'Servicios sin secar o fuera de su lugar.' },
  { valor: 'DE_QUIEN_ES', texto: '¿De quién es?', titulo: '¿De quién es esto?', icono: 'help', ayuda: 'Se pregunta a todas y responde la dueña.' },
  { valor: 'ROPA', texto: 'Ropa', titulo: 'Hay ropa por recoger', icono: 'checkroom', ayuda: 'En la lavadora o en el tendal.' },
  { valor: 'BASURA', texto: 'Basura', titulo: 'Hay basura por sacar', icono: 'delete', ayuda: 'Tachos llenos o bolsas olvidadas.' },
  { valor: 'NO_TOCAR', texto: 'No tocar, es mío', titulo: 'No tocar, tiene dueña', icono: 'front_hand', ayuda: 'Todas confirman que lo leyeron. Dura 2 días.' },
  { valor: 'PARA_TODAS', texto: 'Hay para todas', titulo: 'Hay para todas', icono: 'volunteer_activism', ayuda: 'Pan, pizza o lo que quieras compartir.' },
  { valor: 'OTRO', texto: 'Otra cosa', titulo: 'Pendiente de la casa', icono: 'campaign', ayuda: 'Cuéntalo con tus palabras.' },
];
export const LUGARES = ['Cocina', 'Lavadero', 'Refrigeradora', 'Sala y comedor', 'Baño', 'Lavandería', 'Tendal', 'Patio'];

export const tipoDe = (p: PendienteCasaDTO): TipoPendiente => TIPOS_PENDIENTE.find((t) => t.valor === p.tipo) ?? TIPOS_PENDIENTE[TIPOS_PENDIENTE.length - 1];
export const soloInforma = (p: PendienteCasaDTO): boolean => p.tipo === 'NO_TOCAR' || p.tipo === 'PARA_TODAS';

// «hace 5 min», «hace 3 h», «ayer, 8:10 p. m.»
export function cuando(f: string | null): string {
  if (!f) return '';
  const d = new Date(f);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 60 * 12) return `hace ${Math.floor(min / 60)} h`;
  return d.toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
