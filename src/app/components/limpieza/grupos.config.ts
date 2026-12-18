import { inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ConfigCrud, Opcion } from '../../shared/crud/crud';
import { Grupolimpiezaservice } from '../../services/grupolimpiezaservice';
import { Grupozonaservice } from '../../services/grupozonaservice';
import { Zonasservice } from '../../services/zonasservice';
import { Compatibilidadservice } from '../../services/compatibilidadservice';
import { Participacionservice } from '../../services/participacionservice';
import { Usersservice } from '../../services/usersservice';
import { GrupoLimpiezaDTO } from '../../models/GrupoLimpiezaDTO';
import { ZonaDTO } from '../../models/ZonaDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { hoyISO, opcionesUsuarias, apodoDe } from '../../shared/usuarias-util';
import { TIPOS_TURNO } from '../../shared/limpieza-util';

export const opcionesGrupos = (g: GrupoLimpiezaDTO[]): Opcion[] => g.map((x) => ({ valor: x.idGrupo, texto: x.nombre }));
const nombreGrupo = (g: GrupoLimpiezaDTO[], id: number | null) => g.find((x) => x.idGrupo === id)?.nombre ?? '—';
const nombreZona = (z: ZonaDTO[], id: number | null) => z.find((x) => x.idZona === id)?.nombre ?? '—';
const vigente = (g: any) => { const h = hoyISO(); return g.fechaInicio <= h && (!g.fechaFin || g.fechaFin >= h); };

// Mockup 05_modulo_12: Grupos de limpieza · /api/grupos-limpieza
export function configGrupos(): ConfigCrud {
  const gS = inject(Grupolimpiezaservice);
  let todos: GrupoLimpiezaDTO[] = [];
  return {
    titulo: 'Grupos de limpieza',
    subtitulo: 'Zonas que se limpian juntas. Cada usuaria recibe un grupo por mes.',
    nuevoTexto: 'Nuevo grupo',
    nombre: 'grupo',
    idCampo: 'idGrupo',
    columnas: [
      { campo: 'nombre', titulo: 'Nombre' },
      { campo: 'fechaInicio', titulo: 'Inicio', tipo: 'fecha' },
      { campo: 'fechaFin', titulo: 'Fin', tipo: 'fecha' },
      { campo: 'esfuerzoTotal', titulo: 'Esfuerzo', valor: (g) => g.esfuerzoTotal ?? '—' },
      { campo: 'vigente', titulo: 'Estado', tipo: 'chip', valor: (g) => (vigente(g) ? 'VIGENTE' : g.fechaInicio > hoyISO() ? 'PRÓXIMO' : 'TERMINADO'), chip: (g) => (vigente(g) ? 't-ok' : g.fechaInicio > hoyISO() ? 't-pro' : 't-rev') },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 100, completo: true, sugerencias: ['Grupo Celeste', 'Grupo Lavanda', 'Grupo Durazno', 'Grupo Oro', 'Grupo Menta'] },
      { campo: 'fechaInicio', label: 'Fecha de inicio', tipo: 'fecha', requerido: true, porDefecto: hoyISO },
      { campo: 'fechaFin', label: 'Fecha de fin', tipo: 'fecha', ayuda: 'Vacío si sigue sin fecha de término.' },
      { campo: 'esfuerzoTotal', label: 'Esfuerzo total', tipo: 'numero', max: 100, ayuda: 'Se calcula solo al agregar o quitar zonas.' },
    ],
    filtros: [{ texto: 'Estado', opciones: () => [{ valor: 'si', texto: 'Vigentes' }, { valor: 'no', texto: 'No vigentes' }], cumple: (g, v) => (v === 'si') === vigente(g) }],
    buscarEn: (g) => g.nombre,
    listar: () => gS.list().pipe(map((l) => (todos = l))),
    guardar: (g, esNuevo) => (esNuevo ? gS.insert({ ...g, idGrupo: null }) : gS.update(g)),
    eliminar: (g) => gS.delete(g.idGrupo),
    textoEliminar: { titulo: '¿Eliminar este grupo?', detalle: 'Si ya tiene turnos, mejor ponle fecha de fin.', boton: 'Sí, eliminar' },
    validar: (g) => {
      if (g.fechaFin && g.fechaFin < g.fechaInicio) return 'La fecha de fin no puede ser anterior a la fecha de inicio.';
      if (g.esfuerzoTotal != null && g.esfuerzoTotal < 0) return 'El esfuerzo no puede ser negativo.';
      if (todos.some((x) => x.idGrupo !== g.idGrupo && x.nombre.trim().toLowerCase() === g.nombre.trim().toLowerCase() && vigente(x))) return 'Ya hay un grupo vigente con ese nombre.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Grupo registrado.' : 'Grupo actualizado.'),
  };
}

// Mockup 05_modulo_13: Zonas de cada grupo · /api/grupos-limpieza-zonas
export function configGruposZonas(): ConfigCrud {
  const gzS = inject(Grupozonaservice);
  const gS = inject(Grupolimpiezaservice);
  const zS = inject(Zonasservice);
  const cS = inject(Compatibilidadservice);
  const rec = recalcularEsfuerzoCon(gS, gzS, zS); // suma el esfuerzo de las zonas del grupo
  let grupos: GrupoLimpiezaDTO[] = [];
  let zonas: ZonaDTO[] = [];
  let todas: any[] = [];
  let reglas: any[] = [];
  return {
    titulo: 'Zonas por grupo',
    subtitulo: 'Qué zonas tiene cada grupo de limpieza.',
    nuevoTexto: 'Agregar zona a un grupo',
    nombre: 'zona del grupo',
    idCampo: 'idGrupoZona',
    columnas: [
      { campo: 'grupo', titulo: 'Grupo', valor: (x) => nombreGrupo(grupos, x.idGrupo) },
      { campo: 'zona', titulo: 'Zona', valor: (x) => nombreZona(zonas, x.idZona) },
      { campo: 'frecuencia', titulo: 'Frecuencia', valor: (x) => zonas.find((z) => z.idZona === x.idZona)?.frecuencia ?? '—' },
      { campo: 'esfuerzo', titulo: 'Esfuerzo', valor: (x) => zonas.find((z) => z.idZona === x.idZona)?.esfuerzoEstimado ?? '—' },
    ],
    campos: [
      { campo: 'idGrupo', label: 'Grupo', tipo: 'select', requerido: true, opciones: () => opcionesGrupos(grupos.filter(vigente)), completo: true },
      { campo: 'idZona', label: 'Zona', tipo: 'select', requerido: true, opciones: () => zonas.filter((z) => z.activa).map((z) => ({ valor: z.idZona, texto: z.nombre })), completo: true },
    ],
    filtros: [{ texto: 'Por grupo', opciones: () => opcionesGrupos(grupos), cumple: (x, v) => String(x.idGrupo) === String(v) }],
    buscarEn: (x) => `${nombreGrupo(grupos, x.idGrupo)} ${nombreZona(zonas, x.idZona)}`,
    listar: () => forkJoin({ l: gzS.list(), g: gS.list(), z: zS.list(), c: cS.list() }).pipe(map(({ l, g, z, c }) => {
      grupos = g; zonas = z; todas = l; reglas = c;
      return l.sort((a, b) => nombreGrupo(g, a.idGrupo).localeCompare(nombreGrupo(g, b.idGrupo)));
    })),
    guardar: (x, esNuevo) => (esNuevo ? gzS.insert({ ...x, idGrupoZona: null }) : gzS.update(x)).pipe(switchMap((g) => rec(g.idGrupo!).pipe(map(() => g)))),
    eliminar: (x) => gzS.delete(x.idGrupoZona).pipe(switchMap(() => rec(x.idGrupo))),
    textoEliminar: { titulo: '¿Quitar esta zona del grupo?', detalle: 'El grupo deja de tener esa zona desde el próximo turno.', boton: 'Sí, quitar' },
    validar: (x) => {
      const otras = todas.filter((t) => t.idGrupo === x.idGrupo && t.idGrupoZona !== x.idGrupoZona);
      if (otras.some((t) => t.idZona === x.idZona)) return 'La zona ya pertenece a ese grupo.';
      const nueva = zonas.find((z) => z.idZona === x.idZona);
      if (otras.length && nueva && nueva.agrupable === false) return `La zona ${nueva.nombre} no se puede agrupar con otras zonas.`;
      for (const t of otras) {
        const z = zonas.find((zz) => zz.idZona === t.idZona);
        if (z?.agrupable === false) return `El grupo ya tiene la zona ${z.nombre}, que no se puede agrupar.`;
        const prohibida = reglas.some((r) => r.permitida === false && ((r.idZonaOrigen === x.idZona && r.idZonaDestino === t.idZona) || (r.idZonaOrigen === t.idZona && r.idZonaDestino === x.idZona)));
        if (prohibida) return `Las zonas ${nueva?.nombre} y ${z?.nombre} no son compatibles.`;
      }
      return null;
    },
    nota: 'El esfuerzo del grupo se actualiza solo con la suma de sus zonas.',
    mensajeGuardado: (n) => (n ? 'Zona agregada al grupo.' : 'Cambio guardado.'),
  };
}

// Recalcula el esfuerzo del grupo con la suma del esfuerzo de sus zonas
export function recalcularEsfuerzoCon(gS: Grupolimpiezaservice, gzS: Grupozonaservice, zS: Zonasservice) {
  return (idGrupo: number): Observable<unknown> =>
    forkJoin({ g: gS.listId(idGrupo), gz: gzS.listarPorGrupo(idGrupo), z: zS.list() }).pipe(
      switchMap(({ g, gz, z }) => {
        const total = gz.reduce((s, x) => s + (z.find((zz) => zz.idZona === x.idZona)?.esfuerzoEstimado ?? 0), 0);
        return gS.update({ ...g, esfuerzoTotal: Math.round(total * 10) / 10 });
      }),
      catchError(() => of(null)),
    );
}

// Mockup 05_modulo_07: Participación en actividades · /api/participaciones
export function configParticipacion(): ConfigCrud {
  const pS = inject(Participacionservice);
  const uS = inject(Usersservice);
  let usuarias: UsersListDTO[] = [];
  let todas: any[] = [];
  return {
    titulo: 'Participación en actividades',
    subtitulo: 'Quién entra en cada rotación. Si está apagada, no recibe turnos de esa actividad.',
    nuevoTexto: 'Nueva participación',
    nombre: 'participación',
    idCampo: 'idParticipacion',
    columnas: [
      { campo: 'usuaria', titulo: 'Usuaria', valor: (p) => apodoDe(usuarias, p.idUsuario) },
      { campo: 'tipoActividad', titulo: 'Actividad', valor: (p) => TIPOS_TURNO.find((t) => t.valor === p.tipoActividad)?.texto ?? p.tipoActividad },
      { campo: 'activa', titulo: 'Participa', tipo: 'si-no' },
    ],
    campos: [
      { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(usuarias), bloqueadoAlEditar: true },
      { campo: 'tipoActividad', label: 'Actividad', tipo: 'select', requerido: true, opciones: () => TIPOS_TURNO, bloqueadoAlEditar: true },
      { campo: 'activa', label: 'Participa', tipo: 'si-no', completo: true },
    ],
    filtros: [
      { texto: 'Por usuaria', opciones: () => opcionesUsuarias(usuarias, false), cumple: (p, v) => String(p.idUsuario) === String(v) },
      { texto: 'Por actividad', opciones: () => TIPOS_TURNO, cumple: (p, v) => p.tipoActividad === v },
    ],
    buscarEn: (p) => `${apodoDe(usuarias, p.idUsuario)} ${p.tipoActividad}`,
    listar: () => forkJoin({ l: pS.list(), u: uS.list() }).pipe(map(({ l, u }) => { usuarias = u; todas = l; return l.sort((a, b) => apodoDe(u, a.idUsuario).localeCompare(apodoDe(u, b.idUsuario))); })),
    guardar: (p, esNuevo) => (esNuevo ? pS.insert({ ...p, idParticipacion: null as any }) : pS.update(p)),
    eliminar: (p) => pS.delete(p.idParticipacion),
    validar: (p) => (todas.some((x) => x.idParticipacion !== p.idParticipacion && x.idUsuario === p.idUsuario && x.tipoActividad === p.tipoActividad)
      ? 'Esa usuaria ya tiene esa actividad registrada: edítala para prenderla o apagarla.' : null),
    mensajeGuardado: (n) => (n ? 'Participación registrada.' : 'Participación actualizada.'),
  };
}
