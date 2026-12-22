import { inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ConfigCrud, Opcion } from '../crudcomponent/crudcomponent';
import { Zonasservice } from '../../services/zonasservice';
import { Itemsrevisionservice } from '../../services/itemsrevisionservice';
import { Compatibilidadservice } from '../../services/compatibilidadservice';
import { ZonaDTO } from '../../models/ZonaDTO';
import { FRECUENCIAS } from './limpieza-util';

const opcionesZonas = (zonas: ZonaDTO[]): Opcion[] =>
  [...zonas].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((z) => ({ valor: z.idZona, texto: z.nombre + (z.activa ? '' : ' (inactiva)') }));
const nombreZona = (zonas: ZonaDTO[], id: number | null) => zonas.find((z) => z.idZona === id)?.nombre ?? '—';

// Mockup 05_modulo_09: Zonas · /api/zonas
export function configZonas(): ConfigCrud {
  const zS = inject(Zonasservice);
  let todas: ZonaDTO[] = [];
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'cleaning_services',
    titulo: 'Zonas',
    subtitulo: 'Qué se limpia y con qué frecuencia.',
    nuevoTexto: 'Nueva zona',
    nombre: 'zona',
    idCampo: 'idZona',
    columnas: [
      { campo: 'nombre', titulo: 'Nombre' },
      { campo: 'frecuencia', titulo: 'Frecuencia' },
      { campo: 'esfuerzoEstimado', titulo: 'Esfuerzo', valor: (z) => z.esfuerzoEstimado ?? '—' },
      { campo: 'agrupable', titulo: 'Agrupable', tipo: 'si-no' },
      { campo: 'activa', titulo: 'Activa', tipo: 'si-no' },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 80, completo: true },
      { campo: 'descripcion', label: 'Descripción', tipo: 'area', max: 255 },
      { campo: 'frecuencia', label: 'Frecuencia', tipo: 'select', requerido: true, opciones: () => FRECUENCIAS, porDefecto: () => 'SEMANAL' },
      { campo: 'esfuerzoEstimado', label: 'Esfuerzo estimado', tipo: 'numero', max: 10, ayuda: 'De 0 a 10. Sirve para que los grupos queden parejos.' },
      { campo: 'agrupable', label: 'Agrupable', tipo: 'si-no', ayuda: 'Si puede ir junto con otras zonas en un grupo.' },
      { campo: 'activa', label: 'Activa', tipo: 'si-no' },
    ],
    filtros: [
      { texto: 'Por frecuencia', opciones: () => FRECUENCIAS, cumple: (z, v) => z.frecuencia === v },
      { texto: 'Estado', opciones: () => [{ valor: 'si', texto: 'Activas' }, { valor: 'no', texto: 'Inactivas' }], cumple: (z, v) => (v === 'si') === !!z.activa },
    ],
    buscarEn: (z) => `${z.nombre} ${z.descripcion ?? ''} ${z.frecuencia}`,
    subtituloPanel: (z) => `Frecuencia: ${z.frecuencia}`,
    listar: () => zS.list().pipe(map((l) => (todas = l).sort((a, b) => a.nombre.localeCompare(b.nombre)))),
    guardar: (z, esNuevo) => (esNuevo ? zS.insert({ ...z, idZona: null }) : zS.update(z)),
    eliminar: (z) => zS.delete(z.idZona),
    textoEliminar: { titulo: '¿Eliminar esta zona?', detalle: 'Si ya tiene turnos o ítems, mejor desactívala: así no se pierde el historial.', boton: 'Eliminar' },
    validar: (z) => {
      if (z.esfuerzoEstimado != null && z.esfuerzoEstimado < 0) return 'El esfuerzo no puede ser negativo.';
      const repetida = todas.some((x) => x.idZona !== z.idZona && x.nombre.trim().toLowerCase() === z.nombre.trim().toLowerCase());
      return repetida ? 'Ya existe una zona con ese nombre.' : null;
    },
    mensajeGuardado: (n) => (n ? 'Zona registrada.' : 'Zona actualizada.'),
  };
}

// Mockup 05_modulo_10: Ítems de revisión · /api/items-revision-zona
export function configItems(): ConfigCrud {
  const iS = inject(Itemsrevisionservice);
  const zS = inject(Zonasservice);
  let zonas: ZonaDTO[] = [];
  let items: any[] = [];
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'checklist',
    titulo: 'Ítems de revisión',
    subtitulo: 'El checklist que se revisa en cada zona.',
    nuevoTexto: 'Nuevo ítem',
    nombre: 'ítem',
    idCampo: 'idItem',
    columnas: [
      { campo: 'zona', titulo: 'Zona', valor: (i) => nombreZona(zonas, i.idZona) },
      { campo: 'descripcion', titulo: 'Descripción' },
      { campo: 'obligatorio', titulo: 'Tipo', tipo: 'chip', valor: (i) => (i.obligatorio ? 'OBLIGATORIO' : 'OPCIONAL'), chip: (i) => (i.obligatorio ? 't-dur' : 't-rev') },
      { campo: 'activo', titulo: 'Activo', tipo: 'si-no' },
    ],
    campos: [
      { campo: 'idZona', label: 'Zona', tipo: 'select', requerido: true, opciones: () => opcionesZonas(zonas), completo: true },
      { campo: 'descripcion', label: 'Descripción', tipo: 'texto', requerido: true, max: 200, completo: true,
        sugerencias: ['Barrer y trapear el piso', 'Limpiar mesas y sillas', 'Vaciar el tacho y cambiar la bolsa', 'Limpiar espejos y lavaderos', 'Sacudir muebles y repisas'] },
      { campo: 'obligatorio', label: 'Obligatorio', tipo: 'si-no', ayuda: 'Si es obligatorio, sin cumplirlo no se puede aceptar la entrega.' },
      { campo: 'activo', label: 'Activo', tipo: 'si-no' },
    ],
    filtros: [
      { texto: 'Por zona', opciones: () => opcionesZonas(zonas), cumple: (i, v) => String(i.idZona) === String(v) },
      { texto: 'Tipo', opciones: () => [{ valor: 'si', texto: 'Obligatorios' }, { valor: 'no', texto: 'Opcionales' }], cumple: (i, v) => (v === 'si') === !!i.obligatorio },
    ],
    buscarEn: (i) => `${nombreZona(zonas, i.idZona)} ${i.descripcion}`,
    subtituloPanel: (i) => `Zona: ${nombreZona(zonas, i.idZona)}`,
    listar: () => forkJoin({ l: iS.list(), z: zS.list() }).pipe(map(({ l, z }) => { zonas = z; items = l; return l.sort((a, b) => nombreZona(z, a.idZona).localeCompare(nombreZona(z, b.idZona))); })),
    guardar: (i, esNuevo) => (esNuevo ? iS.insert({ ...i, idItem: null }) : iS.update(i)),
    eliminar: (i) => iS.delete(i.idItem),
    validar: (i) => (items.some((x) => x.idItem !== i.idItem && x.idZona === i.idZona && x.descripcion.trim().toLowerCase() === i.descripcion.trim().toLowerCase())
      ? 'Esa zona ya tiene ese ítem.' : null),
    mensajeGuardado: (n) => (n ? 'Ítem registrado.' : 'Ítem actualizado.'),
  };
}

// Mockup 05_modulo_11: Compatibilidad de zonas · /api/compatibilidades-zona
export function configCompatibilidad(): ConfigCrud {
  const cS = inject(Compatibilidadservice);
  const zS = inject(Zonasservice);
  let zonas: ZonaDTO[] = [];
  let todas: any[] = [];
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'join_inner',
    titulo: 'Compatibilidad de zonas',
    subtitulo: '¿Un mismo grupo puede tener estas dos zonas?',
    nuevoTexto: 'Nueva regla',
    nombre: 'regla',
    idCampo: 'idCompatibilidad',
    columnas: [
      { campo: 'origen', titulo: 'Zona', valor: (c) => nombreZona(zonas, c.idZonaOrigen) },
      { campo: 'destino', titulo: 'Con la zona', valor: (c) => nombreZona(zonas, c.idZonaDestino) },
      { campo: 'permitida', titulo: '¿Pueden ir juntas?', tipo: 'chip', valor: (c) => (c.permitida ? 'PERMITIDA' : 'NO PERMITIDA'), chip: (c) => (c.permitida ? 't-ok' : 't-mal') },
    ],
    campos: [
      { campo: 'idZonaOrigen', label: 'Zona', tipo: 'select', requerido: true, opciones: () => opcionesZonas(zonas) },
      { campo: 'idZonaDestino', label: 'Con la zona', tipo: 'select', requerido: true, opciones: () => opcionesZonas(zonas) },
      { campo: 'permitida', label: '¿Pueden ir en el mismo grupo?', tipo: 'si-no', completo: true },
    ],
    filtros: [
      { texto: 'Por zona', opciones: () => opcionesZonas(zonas), cumple: (c, v) => String(c.idZonaOrigen) === String(v) || String(c.idZonaDestino) === String(v) },
    ],
    buscarEn: (c) => `${nombreZona(zonas, c.idZonaOrigen)} ${nombreZona(zonas, c.idZonaDestino)}`,
    listar: () => forkJoin({ l: cS.list(), z: zS.list() }).pipe(map(({ l, z }) => { zonas = z; todas = l; return l; })),
    guardar: (c, esNuevo) => (esNuevo ? cS.insert({ ...c, idCompatibilidad: null }) : cS.update(c)),
    eliminar: (c) => cS.delete(c.idCompatibilidad),
    validar: (c) => {
      if (c.idZonaOrigen === c.idZonaDestino) return 'Una zona no puede compararse consigo misma.';
      const par = (x: any) => (x.idZonaOrigen === c.idZonaOrigen && x.idZonaDestino === c.idZonaDestino) || (x.idZonaOrigen === c.idZonaDestino && x.idZonaDestino === c.idZonaOrigen);
      return todas.some((x) => x.idCompatibilidad !== c.idCompatibilidad && par(x)) ? 'Ya hay una regla para esas dos zonas. Edítala.' : null;
    },
    nota: 'Si no hay regla entre dos zonas, se pueden agrupar. Solo hace falta registrar las que NO pueden ir juntas.',
    mensajeGuardado: (n) => (n ? 'Regla registrada.' : 'Regla actualizada.'),
  };
}
