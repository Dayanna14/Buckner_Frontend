// Pasa los turnos al calendario del celular (Google Calendar, Calendario de iPhone, Outlook).
// Se arma un archivo .ics (formato estándar y abierto): no necesita cuentas ni claves.
export interface EventoCalendario {
  fecha: string; // AAAA-MM-DD
  hasta?: string; // último día, para turnos de toda la semana
  titulo: string;
  detalle?: string;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const compacta = (f: string) => f.replace(/-/g, '');
const diaSiguiente = (f: string) => {
  const d = new Date(f + 'T12:00:00');
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};

export function crearIcs(eventos: EventoCalendario[]): string {
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RedBeca//Turnos//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:RedBeca · mis turnos'];
  eventos.forEach((e, i) => {
    l.push(
      'BEGIN:VEVENT',
      `UID:redbeca-${compacta(e.fecha)}-${i}-${e.titulo.length}@redbeca`,
      `DTSTAMP:${ahora}`,
      `DTSTART;VALUE=DATE:${compacta(e.fecha)}`,
      `DTEND;VALUE=DATE:${diaSiguiente(e.hasta ?? e.fecha)}`,
      `SUMMARY:${esc(e.titulo)}`,
      `DESCRIPTION:${esc((e.detalle ? e.detalle + '\n' : '') + 'Turno de RedBeca')}`,
      // Recordatorio la noche anterior (20:00)
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.titulo)}`, 'TRIGGER:-PT4H', 'END:VALARM',
      'END:VEVENT',
    );
  });
  l.push('END:VCALENDAR');
  return l.join('\r\n') + '\r\n';
}

/** En el celular abre "Compartir" (para elegir el calendario); en la laptop descarga el archivo. */
export async function guardarEnCalendario(eventos: EventoCalendario[], nombre = 'redbeca-turnos.ics'): Promise<void> {
  const archivo = new File([crearIcs(eventos)], nombre, { type: 'text/calendar' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [archivo] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [archivo], title: 'Mis turnos de RedBeca' });
      return;
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
