import { inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ConfigCrud, Opcion } from '../crudcomponent/crudcomponent';
import { Turnosservice } from '../../services/turnosservice';
import { Excepcionservice } from '../../services/excepcionservice';
import { Entregasservice } from '../../services/entregasservice';
import { Revisionesservice } from '../../services/revisionesservice';
import { Historialentregaservice } from '../../services/historialentregaservice';
import { Itemsrevisionservice } from '../../services/itemsrevisionservice';
import { Zonasservice } from '../../services/zonasservice';
import { Grupolimpiezaservice } from '../../services/grupolimpiezaservice';
import { Participacionservice } from '../../services/participacionservice';
import { Usersservice } from '../../services/usersservice';
import { TurnoDTO } from '../../models/TurnoDTO';
import { ZonaDTO } from '../../models/ZonaDTO';
import { GrupoLimpiezaDTO } from '../../models/GrupoLimpiezaDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { EntregaDTO } from '../../models/EntregaDTO';
import { ExcepcionTurnoDTO } from '../../models/ExcepcionTurnoDTO';
import { apodoDe, hoyISO, opcionesUsuarias, yoDe } from '../usuarioscomponent/usuarias-util';
import {
  ESTADOS_ENTREGA, ESTADOS_EXCEPCION, ESTADOS_TURNO, TIPOS_TURNO, LIMITE_EVIDENCIA,
  chipEntrega, chipExcepcion, chipTurno, fechaHora, fotosDe, textoEntrega, deISO, ahoraLocal,
} from './limpieza-util';

// "Basura · dom 20 dic · Lucía"
export function etiquetaTurno(t: TurnoDTO | undefined, usuarias: UsersListDTO[]): string {
  if (!t) return '—';
  const tipo = TIPOS_TURNO.find((x) => x.valor === t.tipoActividad)?.texto ?? t.tipoActividad;
  const f = deISO(t.fechaProgramada).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${tipo} · ${f} · ${apodoDe(usuarias, t.idUsuario)}`;
}

// Reglas del backend para asignar un turno (TurnoController.validarAsignacion), revisadas antes de enviar
export function reglaTurno(t: TurnoDTO, usuarias: UsersListDTO[], turnos: TurnoDTO[], part: { idUsuario: number; tipoActividad: string; activa: boolean }[], zonas: ZonaDTO[]): string | null {
  const u = usuarias.find((x) => x.id === t.idUsuario);
  if (!u) return null;
  if (!u.enabled) return `La usuaria ${u.apodo} está deshabilitada y no puede recibir turnos.`;
  if (u.fechaEgreso && t.fechaProgramada >= u.fechaEgreso) return `${u.apodo} egresa el ${u.fechaEgreso} y no puede recibir turnos desde esa fecha.`;
  if (!part.some((p) => p.idUsuario === u.id && p.activa && p.tipoActividad === t.tipoActividad)) return `${u.apodo} no tiene participación activa en ${t.tipoActividad}. Actívala en Grupos y actividades.`;
  if (turnos.some((x) => x.idTurno !== t.idTurno && x.idUsuario === u.id && x.fechaProgramada === t.fechaProgramada && x.tipoActividad === t.tipoActividad)) {
    return `${u.apodo} ya tiene un turno de ${t.tipoActividad} el ${t.fechaProgramada}.`;
  }
  const z = zonas.find((x) => x.idZona === t.idZona);
  const antes = turnos.find((x) => x.idTurno === t.idTurno);
  if (z && !z.activa && antes?.idZona !== z.idZona) return `La zona ${z.nombre} está inactiva.`;
  return null;
}

// Al aprobar un cambio con reemplazo, el turno pasa a la sustituta (solo la administrativa puede editar turnos)
export function pasarTurnoA(tS: Turnosservice, turno: TurnoDTO, idSustituta: number, motivo: string, titular = ''): Observable<TurnoDTO> {
  const nota = `Cambio de turno aprobado. Titular: ${titular || '—'}. ${motivo}`.slice(0, 255);
  return tS.update({ ...turno, idUsuario: idSustituta, observaciones: nota });
}

// Mockup 05_modulo_14: Turnos · /api/turnos
export function configTurnos(): ConfigCrud {
  const tS = inject(Turnosservice);
  const uS = inject(Usersservice);
  const zS = inject(Zonasservice);
  const gS = inject(Grupolimpiezaservice);
  const pS = inject(Participacionservice);
  let usuarias: UsersListDTO[] = [];
  let zonas: ZonaDTO[] = [];
  let grupos: GrupoLimpiezaDTO[] = [];
  let turnos: TurnoDTO[] = [];
  let part: any[] = [];
  return {
    titulo: 'Turnos',
    subtitulo: 'Limpieza, cocina, compras y basura. La mayoría se generan solos.',
    nuevoTexto: 'Nuevo turno',
    nombre: 'turno',
    idCampo: 'idTurno',
    columnas: [
      { campo: 'tipoActividad', titulo: 'Actividad', valor: (t) => TIPOS_TURNO.find((x) => x.valor === t.tipoActividad)?.texto ?? t.tipoActividad },
      { campo: 'fechaProgramada', titulo: 'Fecha', tipo: 'fecha' },
      { campo: 'usuaria', titulo: 'Usuaria', valor: (t) => apodoDe(usuarias, t.idUsuario) },
      { campo: 'donde', titulo: 'Zona o grupo', valor: (t) => zonas.find((z) => z.idZona === t.idZona)?.nombre ?? grupos.find((g) => g.idGrupo === t.idGrupoLimpieza)?.nombre ?? '—' },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (t) => chipTurno(t.estado) },
      { campo: 'origen', titulo: 'Origen', valor: (t) => t.origen ?? 'MANUAL' },
    ],
    campos: [
      { campo: 'tipoActividad', label: 'Actividad', tipo: 'select', requerido: true, opciones: () => TIPOS_TURNO, porDefecto: () => 'LIMPIEZA' },
      { campo: 'fechaProgramada', label: 'Fecha', tipo: 'fecha', requerido: true, porDefecto: hoyISO, ayuda: 'En limpieza es el último día para entregar.' },
      { campo: 'idUsuario', label: 'Usuaria', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(usuarias), completo: true },
      { campo: 'idGrupoLimpieza', label: 'Grupo de limpieza', tipo: 'select', opciones: () => grupos.map((g) => ({ valor: g.idGrupo, texto: g.nombre })), oculto: (v) => v?.tipoActividad !== 'LIMPIEZA' },
      { campo: 'idZona', label: 'Zona', tipo: 'select', opciones: () => zonas.map((z) => ({ valor: z.idZona, texto: z.nombre + (z.activa ? '' : ' (inactiva)') })), oculto: (v) => v?.tipoActividad !== 'LIMPIEZA' },
      { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_TURNO, porDefecto: () => 'PENDIENTE' },
      { campo: 'observaciones', label: 'Observaciones', tipo: 'area', max: 255, completo: true },
    ],
    filtros: [
      { texto: 'Por actividad', opciones: () => TIPOS_TURNO, cumple: (t, v) => t.tipoActividad === v },
      { texto: 'Por usuaria', opciones: () => opcionesUsuarias(usuarias, false), cumple: (t, v) => String(t.idUsuario) === String(v) },
      { texto: 'Por estado', opciones: () => ESTADOS_TURNO, cumple: (t, v) => t.estado === v },
    ],
    buscarEn: (t) => `${apodoDe(usuarias, t.idUsuario)} ${t.tipoActividad} ${t.estado} ${t.observaciones ?? ''}`,
    subtituloPanel: (t) => etiquetaTurno(t, usuarias),
    listar: () => forkJoin({ l: tS.list(), u: uS.list(), z: zS.list(), g: gS.list(), p: pS.list() }).pipe(map((r) => {
      usuarias = r.u; zonas = r.z; grupos = r.g; turnos = r.l; part = r.p;
      return r.l.sort((a, b) => b.fechaProgramada.localeCompare(a.fechaProgramada));
    })),
    guardar: (t, esNuevo) => {
      const obj = { ...t, idZona: t.tipoActividad === 'LIMPIEZA' ? t.idZona : null, idGrupoLimpieza: t.tipoActividad === 'LIMPIEZA' ? t.idGrupoLimpieza : null };
      return esNuevo ? tS.insert({ ...obj, idTurno: null, origen: 'MANUAL', fechaGeneracion: null }) : tS.update(obj);
    },
    eliminar: (t) => tS.delete(t.idTurno),
    textoEliminar: { titulo: '¿Eliminar este turno?', detalle: 'Si ya tiene entregas o cambios, no se podrá. Mejor márcalo CANCELADO.', boton: 'Eliminar' },
    validar: (t) => {
      if (t.tipoActividad === 'LIMPIEZA' && !t.idZona && !t.idGrupoLimpieza) return 'Un turno de limpieza necesita una zona o un grupo de limpieza.';
      return reglaTurno(t, usuarias, turnos, part, zonas);
    },
    mensajeGuardado: (n) => (n ? 'Turno registrado.' : 'Turno actualizado.'),
  };
}

// Mockup 05_modulo_16: Cambios de turno (excepciones) · /api/excepciones-turno
export function configExcepciones(): ConfigCrud {
  const eS = inject(Excepcionservice);
  const tS = inject(Turnosservice);
  const uS = inject(Usersservice);
  let usuarias: UsersListDTO[] = [];
  let turnos: TurnoDTO[] = [];
  let antes: ExcepcionTurnoDTO[] = [];
  return {
    titulo: 'Cambios de turno',
    subtitulo: 'Cuando una usuaria no puede cumplir su turno: quién la reemplaza o hasta cuándo puede entregar.',
    nuevoTexto: 'Registrar cambio',
    nombre: 'cambio',
    idCampo: 'idExcepcion',
    columnas: [
      { campo: 'turno', titulo: 'Turno', valor: (e) => etiquetaTurno(turnos.find((t) => t.idTurno === e.idTurno), usuarias) },
      { campo: 'apodoSustituta', titulo: 'Reemplaza', valor: (e) => e.apodoSustituta ?? '—' },
      { campo: 'motivo', titulo: 'Motivo' },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (e) => chipExcepcion(e.estado) },
      { campo: 'apodoAutorizadoPor', titulo: 'Decidió', valor: (e) => e.apodoAutorizadoPor ?? '—' },
    ],
    campos: [
      { campo: 'idTurno', label: 'Turno', tipo: 'select', requerido: true, completo: true,
        opciones: () => turnos.filter((t) => t.fechaProgramada >= hoyISO() || antes.some((e) => e.idTurno === t.idTurno)).map((t) => ({ valor: t.idTurno, texto: etiquetaTurno(t, usuarias) })) },
      { campo: 'idSustituta', label: '¿Quién la reemplaza?', tipo: 'select', opciones: () => opcionesUsuarias(usuarias), ayuda: 'Vacío si solo se le da más plazo para entregar.' },
      { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_EXCEPCION, porDefecto: () => 'PENDIENTE' },
      { campo: 'motivo', label: 'Motivo', tipo: 'area', requerido: true, max: 300, completo: true },
    ],
    filtros: [
      { texto: 'Por estado', opciones: () => ESTADOS_EXCEPCION, cumple: (e, v) => e.estado === v },
    ],
    buscarEn: (e) => `${etiquetaTurno(turnos.find((t) => t.idTurno === e.idTurno), usuarias)} ${e.apodoSustituta ?? ''} ${e.motivo}`,
    listar: () => forkJoin({ l: eS.list(), t: tS.list(), u: uS.list() }).pipe(map((r) => {
      usuarias = r.u; turnos = r.t; antes = r.l;
      return r.l.sort((a, b) => (b.fechaRegistro ?? '').localeCompare(a.fechaRegistro ?? ''));
    })),
    guardar: (e, esNuevo) => {
      const previo = antes.find((x) => x.idExcepcion === e.idExcepcion);
      const decide = e.estado !== 'PENDIENTE' && (esNuevo || previo?.estado !== e.estado);
      const obj = { ...e, idAutorizadoPor: decide ? (yoDe(usuarias)?.id ?? null) : e.idAutorizadoPor ?? null };
      const pet = esNuevo ? eS.insert({ ...obj, idExcepcion: null, fechaRegistro: ahoraLocal() }) : eS.update(obj);
      const turno = turnos.find((t) => t.idTurno === e.idTurno);
      // Aprobada con reemplazo: el turno pasa a la sustituta
      return pet.pipe(switchMap((g) => (decide && e.estado === 'APROBADA' && e.idSustituta && turno && turno.idUsuario !== e.idSustituta
        ? pasarTurnoA(tS, turno, e.idSustituta, e.motivo, apodoDe(usuarias, turno.idUsuario)).pipe(map(() => ({ ...g, pasado: true })), catchError((err) => of({ ...g, aviso: 'El cambio se aprobó, pero el turno no pasó a la sustituta: ' + (err?.error?.message ?? 'revisa su participación.') })))
        : of(g))));
    },
    eliminar: (e) => eS.delete(e.idExcepcion),
    validar: (e) => {
      const t = turnos.find((x) => x.idTurno === e.idTurno);
      if (t && e.idSustituta && e.idSustituta === t.idUsuario) return 'La reemplazante no puede ser la misma usuaria del turno.';
      if (antes.some((x) => x.idExcepcion !== e.idExcepcion && x.idTurno === e.idTurno && x.estado === 'PENDIENTE') && e.estado === 'PENDIENTE') return 'Ese turno ya tiene un cambio pendiente.';
      return null;
    },
    mensajeGuardado: (n, g) => g?.aviso ?? (g?.pasado ? 'Cambio aprobado: el turno ya es de la reemplazante.' : n ? 'Cambio registrado.' : 'Cambio actualizado.'),
  };
}

// Registra el cambio de estado de una entrega (para "Mi historial")
export function registrarHistorial(hS: Historialentregaservice, idEntrega: number, anterior: string | null, nuevo: string, idUsuario: number | null, observacion: string | null): Observable<unknown> {
  if (!idUsuario) return of(null);
  return hS.insert({ idHistorial: null, idEntrega, estadoAnterior: anterior, estadoNuevo: nuevo, observacion: observacion ? observacion.slice(0, 300) : null, idUsuario, apodoUsuario: null, fecha: ahoraLocal() })
    .pipe(catchError(() => of(null)));
}

// Mockup 05_modulo_33: Entregas de limpieza · /api/entregas-limpieza
export function configEntregas(): ConfigCrud {
  const eS = inject(Entregasservice);
  const tS = inject(Turnosservice);
  const uS = inject(Usersservice);
  const hS = inject(Historialentregaservice);
  let usuarias: UsersListDTO[] = [];
  let turnos: TurnoDTO[] = [];
  let antes: EntregaDTO[] = [];
  const turnoDe = (e: any) => turnos.find((t) => t.idTurno === e.idTurno);
  return {
    titulo: 'Entregas de limpieza',
    subtitulo: 'Cada entrega con sus fotos, quién la revisa y cómo quedó.',
    nuevoTexto: 'Nueva entrega',
    nombre: 'entrega',
    idCampo: 'idEntrega',
    columnas: [
      { campo: 'usuaria', titulo: 'Usuaria', valor: (e) => apodoDe(usuarias, turnoDe(e)?.idUsuario) },
      { campo: 'fechaEntrega', titulo: 'Entregó', valor: (e) => fechaHora(e.fechaEntrega) },
      { campo: 'revisora', titulo: 'Revisa', valor: (e) => apodoDe(usuarias, e.idRevisora) },
      { campo: 'fotos', titulo: 'Fotos', valor: (e) => fotosDe(e.urlEvidencia).length },
      { campo: 'estadoRevision', titulo: 'Estado', tipo: 'chip', valor: (e) => textoEntrega(e.estadoRevision), chip: (e) => chipEntrega(e.estadoRevision) },
    ],
    campos: [
      { campo: 'idTurno', label: 'Turno de limpieza', tipo: 'select', requerido: true, completo: true, bloqueadoAlEditar: true,
        opciones: () => turnos.filter((t) => t.tipoActividad === 'LIMPIEZA').map((t) => ({ valor: t.idTurno, texto: etiquetaTurno(t, usuarias) })) },
      { campo: 'urlEvidencia', label: 'Links de las fotos', tipo: 'area', requerido: true, max: LIMITE_EVIDENCIA, completo: true, ayuda: 'Separados por espacio. Normalmente los sube la usuaria desde "Mi limpieza".' },
      { campo: 'comentarioUsuaria', label: 'Comentario de la usuaria', tipo: 'area', max: 255, completo: true },
      { campo: 'idRevisora', label: 'Revisora', tipo: 'select', opciones: () => opcionesUsuarias(usuarias) },
      { campo: 'estadoRevision', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_ENTREGA, porDefecto: () => 'PENDIENTE' },
      { campo: 'observacionRevision', label: 'Observación de la revisión', tipo: 'area', max: 255, completo: true },
      { campo: 'tipoAceptacion', label: 'Tipo de aceptación', tipo: 'select', opciones: () => [{ valor: 'EXPRESA', texto: 'EXPRESA' }, { valor: 'AUTOMATICA', texto: 'AUTOMÁTICA' }] },
      { campo: 'motivoExcepcion', label: 'Motivo de plazo excepcional', tipo: 'area', max: 300, completo: true },
    ],
    filtros: [
      { texto: 'Por estado', opciones: () => ESTADOS_ENTREGA, cumple: (e, v) => e.estadoRevision === v },
      { texto: 'Por usuaria', opciones: () => opcionesUsuarias(usuarias, false), cumple: (e, v) => String(turnoDe(e)?.idUsuario) === String(v) },
    ],
    buscarEn: (e) => `${apodoDe(usuarias, turnoDe(e)?.idUsuario)} ${apodoDe(usuarias, e.idRevisora)} ${e.estadoRevision} ${e.comentarioUsuaria ?? ''}`,
    subtituloPanel: (e) => etiquetaTurno(turnoDe(e), usuarias),
    listar: () => forkJoin({ l: eS.list(), t: tS.list(), u: uS.list() }).pipe(map((r) => {
      usuarias = r.u; turnos = r.t; antes = r.l;
      return r.l.sort((a, b) => (b.fechaEntrega ?? '').localeCompare(a.fechaEntrega ?? ''));
    })),
    guardar: (e, esNuevo) => {
      const previo = antes.find((x) => x.idEntrega === e.idEntrega);
      const pet = esNuevo ? eS.insert({ ...e, idEntrega: null }) : eS.update(e);
      const yo = yoDe(usuarias)?.id ?? null;
      return pet.pipe(switchMap((g) => (esNuevo || previo?.estadoRevision !== g.estadoRevision
        ? registrarHistorial(hS, g.idEntrega!, esNuevo ? null : previo?.estadoRevision ?? null, g.estadoRevision, yo, 'Cambio hecho por la administrativa.').pipe(map(() => g))
        : of(g))));
    },
    eliminar: (e) => eS.delete(e.idEntrega),
    validar: (e, esNuevo) => {
      const t = turnoDe(e);
      if (t && e.idRevisora && e.idRevisora === t.idUsuario) return 'La usuaria del turno no puede revisar su propia entrega.';
      if (esNuevo && String(e.estadoRevision).startsWith('ACEPTADA')) return 'Una entrega nueva no puede registrarse como ACEPTADA: primero se revisan sus ítems.';
      if (!fotosDe(e.urlEvidencia).length) return 'Pon al menos un link de foto que empiece con http.';
      return null;
    },
    nota: 'Solo se puede ACEPTAR si todos los ítems obligatorios de la zona están marcados como cumplidos (pestaña Revisión de ítems).',
    mensajeGuardado: (n) => (n ? 'Entrega registrada.' : 'Entrega actualizada.'),
  };
}

// Mockup 05_modulo_34: Revisión de ítems · /api/revisiones-item
export function configRevisiones(): ConfigCrud {
  const rS = inject(Revisionesservice);
  const eS = inject(Entregasservice);
  const iS = inject(Itemsrevisionservice);
  const tS = inject(Turnosservice);
  const uS = inject(Usersservice);
  const zS = inject(Zonasservice);
  let entregas: EntregaDTO[] = [];
  let items: any[] = [];
  let turnos: TurnoDTO[] = [];
  let usuarias: UsersListDTO[] = [];
  let zonas: ZonaDTO[] = [];
  let todas: any[] = [];
  const etqEntrega = (id: number | null) => {
    const e = entregas.find((x) => x.idEntrega === id);
    const t = turnos.find((x) => x.idTurno === e?.idTurno);
    return e ? `#${e.idEntrega} · ${apodoDe(usuarias, t?.idUsuario)} · ${fechaHora(e.fechaEntrega)}` : '—';
  };
  const etqItem = (id: number | null) => {
    const i = items.find((x) => x.idItem === id);
    return i ? `${zonas.find((z) => z.idZona === i.idZona)?.nombre ?? ''} · ${i.descripcion}` : '—';
  };
  return {
    titulo: 'Revisión de ítems',
    subtitulo: 'Lo que marcó la revisora en cada punto del checklist.',
    nuevoTexto: 'Nueva revisión',
    nombre: 'revisión',
    idCampo: 'idRevisionItem',
    columnas: [
      { campo: 'entrega', titulo: 'Entrega', valor: (r) => etqEntrega(r.idEntrega) },
      { campo: 'item', titulo: 'Ítem', valor: (r) => etqItem(r.idItem) },
      { campo: 'cumplido', titulo: 'Resultado', tipo: 'chip', valor: (r) => (r.cumplido ? 'CUMPLE' : 'OBSERVACIÓN'), chip: (r) => (r.cumplido ? 't-ok' : 't-pen') },
      { campo: 'observacion', titulo: 'Observación' },
    ],
    campos: [
      { campo: 'idEntrega', label: 'Entrega', tipo: 'select', requerido: true, completo: true, opciones: () => entregas.map((e) => ({ valor: e.idEntrega, texto: etqEntrega(e.idEntrega) })) },
      { campo: 'idItem', label: 'Ítem', tipo: 'select', requerido: true, completo: true, opciones: () => items.filter((i) => i.activo).map((i) => ({ valor: i.idItem, texto: etqItem(i.idItem) })) },
      { campo: 'cumplido', label: '¿Cumple?', tipo: 'si-no' },
      { campo: 'observacion', label: 'Observación', tipo: 'area', max: 255, completo: true },
    ],
    filtros: [{ texto: 'Resultado', opciones: () => [{ valor: 'si', texto: 'Cumple' }, { valor: 'no', texto: 'Con observación' }], cumple: (r, v) => (v === 'si') === !!r.cumplido }],
    buscarEn: (r) => `${etqEntrega(r.idEntrega)} ${etqItem(r.idItem)} ${r.observacion ?? ''}`,
    listar: () => forkJoin({ l: rS.list(), e: eS.list(), i: iS.list(), t: tS.list(), u: uS.list(), z: zS.list() }).pipe(map((r) => {
      entregas = r.e; items = r.i; turnos = r.t; usuarias = r.u; zonas = r.z; todas = r.l;
      return r.l.sort((a, b) => (b.idEntrega ?? 0) - (a.idEntrega ?? 0));
    })),
    guardar: (r, esNuevo) => (esNuevo ? rS.insert({ ...r, idRevisionItem: null }) : rS.update(r)),
    eliminar: (r) => rS.delete(r.idRevisionItem),
    validar: (r) => {
      if (!r.cumplido && !r.observacion?.trim()) return 'Si no cumple, escribe qué faltó.';
      return todas.some((x) => x.idRevisionItem !== r.idRevisionItem && x.idEntrega === r.idEntrega && x.idItem === r.idItem) ? 'Ese ítem ya está revisado en esa entrega: edítalo.' : null;
    },
    mensajeGuardado: (n) => (n ? 'Revisión registrada.' : 'Revisión actualizada.'),
  };
}

// Mockup 05_modulo_35: Historial de entregas · /api/historial-entregas
export function configHistorial(): ConfigCrud {
  const hS = inject(Historialentregaservice);
  const eS = inject(Entregasservice);
  const uS = inject(Usersservice);
  let entregas: EntregaDTO[] = [];
  let usuarias: UsersListDTO[] = [];
  const estados: Opcion[] = ESTADOS_ENTREGA;
  return {
    titulo: 'Historial de entregas',
    subtitulo: 'Cada cambio de estado de una entrega, quién lo hizo y cuándo.',
    nuevoTexto: 'Nuevo registro',
    nombre: 'registro',
    idCampo: 'idHistorial',
    columnas: [
      { campo: 'idEntrega', titulo: 'Entrega', valor: (h) => `#${h.idEntrega}` },
      { campo: 'cambio', titulo: 'Cambio', valor: (h) => `${h.estadoAnterior ?? '—'} → ${h.estadoNuevo}` },
      { campo: 'apodoUsuario', titulo: 'Quién' },
      { campo: 'fecha', titulo: 'Cuándo', valor: (h) => fechaHora(h.fecha) },
      { campo: 'observacion', titulo: 'Observación' },
    ],
    campos: [
      { campo: 'idEntrega', label: 'Entrega', tipo: 'select', requerido: true, completo: true, opciones: () => entregas.map((e) => ({ valor: e.idEntrega, texto: `#${e.idEntrega} · ${fechaHora(e.fechaEntrega)}` })) },
      { campo: 'estadoAnterior', label: 'Estado anterior', tipo: 'select', opciones: () => estados },
      { campo: 'estadoNuevo', label: 'Estado nuevo', tipo: 'select', requerido: true, opciones: () => estados },
      { campo: 'idUsuario', label: 'Quién lo hizo', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(usuarias), porDefecto: () => yoDe(usuarias)?.id ?? null },
      { campo: 'observacion', label: 'Observación', tipo: 'area', max: 300, completo: true },
    ],
    filtros: [{ texto: 'Por estado nuevo', opciones: () => estados, cumple: (h, v) => h.estadoNuevo === v }],
    buscarEn: (h) => `#${h.idEntrega} ${h.estadoAnterior ?? ''} ${h.estadoNuevo} ${h.apodoUsuario ?? ''} ${h.observacion ?? ''}`,
    listar: () => forkJoin({ l: hS.list(), e: eS.list(), u: uS.list() }).pipe(map((r) => {
      entregas = r.e; usuarias = r.u;
      return r.l.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
    })),
    guardar: (h, esNuevo) => (esNuevo ? hS.insert({ ...h, idHistorial: null, fecha: ahoraLocal() }) : hS.update(h)),
    eliminar: (h) => hS.delete(h.idHistorial),
    validar: (h) => (h.estadoAnterior && h.estadoAnterior === h.estadoNuevo ? 'El estado nuevo tiene que ser distinto del anterior.' : null),
    nota: 'El sistema y las pantallas de entrega y revisión llenan este historial solos. Aquí solo se corrige si hace falta.',
    mensajeGuardado: (n) => (n ? 'Registro guardado.' : 'Registro actualizado.'),
  };
}

// Quién tenía el turno antes de pasarlo (se guarda en observaciones: "Titular: Ana.")
export function titularDe(t: TurnoDTO | undefined): string | null {
  return t?.observaciones?.match(/Titular: ([^.]+)\./)?.[1] ?? null;
}
