// Recordatorios amables de Yady en «Hoy»: si algo vence pronto, se lo dice con cariño,
// sin regañar. Se arma en el navegador, sin IA externa ni claves.

export interface DatosRecordatorio {
  nombre: string;
  hoy: string; // AAAA-MM-DD
  limpieza: { zona: string; dias: number; corregir: boolean } | null;
  semanales: string[]; // 'BASURA' | 'COMPRAS' pendientes esta semana
  cocinaHoy: boolean;
  porRevisar: number;
}

const ANIMOS = ['¡Tú puedes! 💪', 'Gracias por cuidar la casa 💜', '¡Vamos que se puede! ✨', 'La casa te lo agradece 🏡'];

// Elige siempre la misma frase en el mismo día, para que no cambie cada vez que se abre
function animo(hoy: string, extra: number): string {
  const n = [...hoy].reduce((a, c) => a + c.charCodeAt(0), extra);
  return ANIMOS[n % ANIMOS.length];
}

export function recordatorioAmable(d: DatosRecordatorio): string {
  const dia = new Date(d.hoy + 'T12:00:00').getDay(); // 0 = domingo
  const ok = animo(d.hoy, d.nombre.length);
  const l = d.limpieza;

  if (l && l.dias === 0) {
    return l.corregir
      ? `${d.nombre}, hoy es el último día para corregir ${l.zona}. Con un ratito queda lista. ${ok}`
      : `${d.nombre}, hoy vence la entrega de ${l.zona}. Marca lo que limpiaste y sube tu foto. ${ok}`;
  }
  if (d.cocinaHoy) return `Hoy te toca cocinar 🍳. En el menú tienes el video del plato por si lo necesitas. ${ok}`;
  if (d.semanales.length && dia === 0) {
    const que = d.semanales.map((t) => (t === 'BASURA' ? 'la basura' : 'las compras')).join(' y ');
    return `Hoy domingo cierra tu semana de ${que}. Si ya está hecho, ¡gracias! ${ok}`;
  }
  if (l && l.dias === 1) return `Mañana vence la entrega de ${l.zona}. Si la avanzas hoy, mañana vas tranquila. ${ok}`;
  if (d.porRevisar) return `Una compañera espera tu revisión. Revísala cuando puedas, así ella sabe cómo le fue. ${ok}`;
  return '';
}
