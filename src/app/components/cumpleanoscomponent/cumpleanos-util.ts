import { UsersListDTO } from '../../models/UsersListDTO';

// Los cumpleaños se guardan solo con mes y día («MM-DD»): el año no se pide
export const MESES_CUMPLE = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const diasDelMes = (mes: number): number => [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1] ?? 31;

export interface Cumple { id: number; apodo: string; fecha: string; dias: number; texto: string; cuando: string; }

export function textoCumple(mmdd: string | null | undefined): string {
  const m = /^(\d{2})-(\d{2})$/.exec(mmdd ?? '');
  return m ? `${Number(m[2])} de ${MESES_CUMPLE[Number(m[1]) - 1]}` : '';
}

// El próximo cumpleaños desde «hoy». El 29 de febrero se celebra el 28 si el año no es bisiesto
export function proximoCumple(mmdd: string, hoy: string): { fecha: string; dias: number } {
  const [a, m, d] = hoy.split('-').map(Number);
  const [mes, dia] = mmdd.split('-').map(Number);
  const base = Date.UTC(a, m - 1, d);
  const en = (anio: number) => Date.UTC(anio, mes - 1, Math.min(dia, new Date(Date.UTC(anio, mes, 0)).getUTCDate()));
  const t = en(a) >= base ? en(a) : en(a + 1);
  return { fecha: new Date(t).toISOString().slice(0, 10), dias: Math.round((t - base) / 864e5) };
}

export function proximosCumples(usuarias: UsersListDTO[], hoy: string): Cumple[] {
  return usuarias.filter((u) => u.enabled && textoCumple(u.cumpleanos)).map((u) => {
    const { fecha, dias } = proximoCumple(u.cumpleanos!, hoy);
    return { id: u.id, apodo: u.apodo, fecha, dias, texto: textoCumple(u.cumpleanos), cuando: dias === 0 ? '¡Hoy!' : dias === 1 ? 'Mañana' : `En ${dias} días` };
  }).sort((a, b) => a.dias - b.dias || a.apodo.localeCompare(b.apodo));
}
