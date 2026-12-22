import { inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ConfigCrud, Opcion } from '../crudcomponent/crudcomponent';
import { Platosservice } from '../../services/platosservice';
import { Versionesservice } from '../../services/versionesservice';
import { Ingredientesservice } from '../../services/ingredientesservice';
import { Menussemanalesservice } from '../../services/menussemanalesservice';
import { Platosdelmenuservice } from '../../services/platosdelmenuservice';
import { Aprobacionesmenuservice } from '../../services/aprobacionesmenuservice';
import { Atencionesservice } from '../../services/atencionesservice';
import { Productosservice } from '../../services/productosservice';
import { Restriccionservice } from '../../services/restriccionservice';
import { Usersservice } from '../../services/usersservice';
import { PlatoDTO } from '../../models/PlatoDTO';
import { VersionRecetaDTO } from '../../models/VersionRecetaDTO';
import { MenuSemanalDTO } from '../../models/MenuSemanalDTO';
import { PlatoDelMenuDTO } from '../../models/PlatoDelMenuDTO';
import { ProductoDTO } from '../../models/ProductoDTO';
import { RestriccionAlimentariaDTO } from '../../models/RestriccionAlimentariaDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { apodoDe, hoyISO, opcionesUsuarias, yoDe } from '../usuarioscomponent/usuarias-util';
import { fechaHora, deISO } from '../limpieza/limpieza-util';
import { ESTADOS_MENU, PROTEINAS, cant, chipMenu, diaCorto, lunesDe, semanaTexto, sumarDias, textoMenu } from './cocina-util';
import { opcionesProductos } from '../despensa/despensa.config';

const opcionesPlatos = (ps: PlatoDTO[], soloActivos = false): Opcion[] =>
  ps.filter((p) => !soloActivos || p.activo).sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map((p) => ({ valor: p.idPlato, texto: p.nombre + (p.activo ? '' : ' (inactivo)') }));
const nombrePlato = (ps: PlatoDTO[], id: number | null) => ps.find((p) => p.idPlato === id)?.nombre ?? '—';
const textoSemana = (m: MenuSemanalDTO | undefined) => (m ? `Semana ${semanaTexto(m.fechaInicio, m.fechaFin)}` : '—');
const opcionesMenus = (ms: MenuSemanalDTO[]): Opcion[] =>
  [...ms].sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio)).map((m) => ({ valor: m.idMenuSemanal, texto: `${textoSemana(m)} (${textoMenu(m.estado)})` }));
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Mockup 05_modulo_21: Platos · /api/platos
export function configPlatos(): ConfigCrud {
  const pS = inject(Platosservice);
  let todos: PlatoDTO[] = [];
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'restaurant_menu',
    titulo: 'Platos',
    subtitulo: 'El recetario de la casa.',
    nuevoTexto: 'Nuevo plato',
    nombre: 'plato',
    idCampo: 'idPlato',
    columnas: [
      { campo: 'nombre', titulo: 'Plato' },
      { campo: 'tipoProteina', titulo: 'Proteína' },
      { campo: 'sugeridoPorIa', titulo: 'Sugerido por Yady', tipo: 'si-no' },
      { campo: 'activo', titulo: 'Activo', tipo: 'si-no' },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 100, completo: true },
      { campo: 'tipoProteina', label: 'Proteína', tipo: 'texto', requerido: true, max: 50, sugerencias: PROTEINAS },
      { campo: 'activo', label: 'Activo', tipo: 'si-no', ayuda: 'Un plato inactivo no se puede poner en el menú.' },
      { campo: 'sugeridoPorIa', label: 'Sugerido por Yady', tipo: 'si-no', porDefecto: () => false },
    ],
    filtros: [
      { texto: 'Por proteína', opciones: () => [...new Set(todos.map((p) => p.tipoProteina))].sort().map((v) => ({ valor: v, texto: v })), cumple: (p, v) => p.tipoProteina === v },
      { texto: 'Estado', opciones: () => [{ valor: 'si', texto: 'Activos' }, { valor: 'no', texto: 'Inactivos' }], cumple: (p, v) => (v === 'si') === !!p.activo },
    ],
    buscarEn: (p) => `${p.nombre} ${p.tipoProteina}`,
    subtituloPanel: (p) => `Proteína: ${p.tipoProteina}`,
    listar: () => pS.list().pipe(map((l) => (todos = l).sort((a, b) => a.nombre.localeCompare(b.nombre)))),
    guardar: (p, esNuevo) => (esNuevo ? pS.insert({ ...p, idPlato: null }) : pS.update(p)),
    eliminar: (p) => pS.delete(p.idPlato),
    textoEliminar: { titulo: '¿Eliminar este plato?', detalle: 'Si ya estuvo en algún menú, mejor desactívalo para no perder el historial.', boton: 'Eliminar' },
    validar: (p) => (todos.some((x) => x.idPlato !== p.idPlato && igual(x.nombre, p.nombre)) ? 'Ya existe un plato con ese nombre.' : null),
    mensajeGuardado: (n) => (n ? 'Plato registrado.' : 'Plato actualizado.'),
  };
}

// Mockup 05_modulo_22: Versiones de receta · /api/versiones-receta
export function configVersiones(): ConfigCrud {
  const vS = inject(Versionesservice);
  const pS = inject(Platosservice);
  let ps: PlatoDTO[] = [], filas: VersionRecetaDTO[] = [];
  return {
    titulo: 'Versiones de receta',
    subtitulo: 'Cada cambio de receta es una versión nueva; la anterior queda como historial.',
    nuevoTexto: 'Nueva versión',
    nombre: 'versión',
    idCampo: 'idVersion',
    columnas: [
      { campo: 'p', titulo: 'Plato', valor: (v) => nombrePlato(ps, v.idPlato) },
      { campo: 'version', titulo: 'Versión' },
      { campo: 'fechaInicio', titulo: 'Desde', tipo: 'fecha' },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (v) => (v.estado === 'VIGENTE' ? 't-ok' : 't-rev') },
    ],
    campos: [
      { campo: 'idPlato', label: 'Plato', tipo: 'select', requerido: true, opciones: () => opcionesPlatos(ps), completo: true, bloqueadoAlEditar: true },
      { campo: 'version', label: 'Número de versión', tipo: 'numero', requerido: true, min: 1 },
      { campo: 'fechaInicio', label: 'Desde', tipo: 'fecha', requerido: true, porDefecto: () => hoyISO() },
      { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => [{ valor: 'VIGENTE', texto: 'VIGENTE' }, { valor: 'REEMPLAZADA', texto: 'REEMPLAZADA' }], porDefecto: () => 'VIGENTE',
        ayuda: 'Al guardar una VIGENTE, la anterior pasa a REEMPLAZADA sola.' },
    ],
    filtros: [{ texto: 'Por plato', opciones: () => opcionesPlatos(ps), cumple: (v, x) => v.idPlato === x }],
    buscarEn: (v) => `${nombrePlato(ps, v.idPlato)} v${v.version} ${v.estado}`,
    subtituloPanel: (v) => `${nombrePlato(ps, v.idPlato)} · versión ${v.version}`,
    listar: () => forkJoin({ l: vS.list(), p: pS.list() }).pipe(map(({ l, p }) => { ps = p; return (filas = l).sort((a, b) => nombrePlato(ps, a.idPlato).localeCompare(nombrePlato(ps, b.idPlato)) || b.version - a.version); })),
    guardar: (v, esNuevo) => (esNuevo ? vS.insert({ ...v, idVersion: null }) : vS.update(v)),
    eliminar: (v) => vS.delete(v.idVersion),
    nota: 'Una versión que ya se usó en un menú, o que está REEMPLAZADA, ya no se cambia: crea una nueva.',
    validar: (v) => {
      if (!(v.version >= 1) || !Number.isInteger(Number(v.version))) return 'La versión debe ser un número entero desde 1.';
      return filas.some((f) => f.idVersion !== v.idVersion && f.idPlato === v.idPlato && f.version === Number(v.version)) ? `Ese plato ya tiene una versión ${v.version}.` : null;
    },
    mensajeGuardado: (n) => (n ? 'Versión registrada.' : 'Versión actualizada.'),
  };
}

// Mockup 05_modulo_23: Ingredientes · /api/ingredientes-plato
export function configIngredientes(): ConfigCrud {
  const iS = inject(Ingredientesservice);
  const pS = inject(Platosservice);
  const vS = inject(Versionesservice);
  const prS = inject(Productosservice);
  let ps: PlatoDTO[] = [], vs: VersionRecetaDTO[] = [], prods: ProductoDTO[] = [], filas: any[] = [];
  return {
    titulo: 'Ingredientes',
    subtitulo: 'Qué lleva cada versión de receta, por persona.',
    nuevoTexto: 'Nuevo ingrediente',
    nombre: 'ingrediente',
    idCampo: 'idIngrediente',
    columnas: [
      { campo: 'p', titulo: 'Plato', valor: (i) => nombrePlato(ps, i.idPlato) },
      { campo: 'numeroVersion', titulo: 'Versión', valor: (i) => (i.numeroVersion ? `v${i.numeroVersion}` : '—') },
      { campo: 'nombreProducto', titulo: 'Producto' },
      { campo: 'cantidadPorPersona', titulo: 'Por persona', valor: (i) => cant(i.cantidadPorPersona, i.unidadProducto) },
    ],
    campos: [
      { campo: 'idPlato', label: 'Plato', tipo: 'select', requerido: true, opciones: () => opcionesPlatos(ps), completo: true },
      { campo: 'idVersion', label: 'Versión de receta', tipo: 'select', completo: true,
        opciones: () => vs.map((v) => ({ valor: v.idVersion, texto: `${nombrePlato(ps, v.idPlato)} · v${v.version} (${v.estado})` })),
        ayuda: 'Si la dejas vacía, se usa la versión VIGENTE del plato.' },
      { campo: 'idProducto', label: 'Producto', tipo: 'select', requerido: true, opciones: () => opcionesProductos(prods, true) },
      { campo: 'cantidadPorPersona', label: 'Cantidad por persona', tipo: 'numero', requerido: true },
    ],
    filtros: [{ texto: 'Por plato', opciones: () => opcionesPlatos(ps), cumple: (i, v) => i.idPlato === v }],
    buscarEn: (i) => `${nombrePlato(ps, i.idPlato)} ${i.nombreProducto ?? ''}`,
    listar: () => forkJoin({ l: iS.list(), p: pS.list(), v: vS.list(), pr: prS.list() }).pipe(map(({ l, p, v, pr }) => { ps = p; vs = v; prods = pr; return (filas = l); })),
    guardar: (i, esNuevo) => (esNuevo ? iS.insert({ ...i, idIngrediente: null }) : iS.update(i)),
    eliminar: (i) => iS.delete(i.idIngrediente),
    validar: (i) => {
      if (!(i.cantidadPorPersona > 0)) return 'La cantidad debe ser mayor que 0.';
      const v = vs.find((x) => x.idVersion === i.idVersion);
      if (v && v.idPlato !== i.idPlato) return 'Esa versión no es de ese plato.';
      if (v?.estado === 'REEMPLAZADA') return 'Esa versión es historial: crea una nueva versión para cambiar la receta.';
      if (i.idVersion && filas.some((f) => f.idIngrediente !== i.idIngrediente && f.idVersion === i.idVersion && f.idProducto === i.idProducto)) return 'Ese producto ya está en esa versión.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Ingrediente agregado.' : 'Ingrediente actualizado.'),
  };
}

// Mockup 05_modulo_17: Menús semanales · /api/menus-semanales
export function configMenus(): ConfigCrud {
  const mS = inject(Menussemanalesservice);
  const uS = inject(Usersservice);
  let us: UsersListDTO[] = [], filas: MenuSemanalDTO[] = [];
  return {
    titulo: 'Menús semanales',
    subtitulo: 'Un menú por semana, de lunes a domingo.',
    nuevoTexto: 'Nuevo menú',
    nombre: 'menú',
    idCampo: 'idMenuSemanal',
    columnas: [
      { campo: 's', titulo: 'Semana', valor: (m) => semanaTexto(m.fechaInicio, m.fechaFin) },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', valor: (m) => textoMenu(m.estado).toUpperCase(), chip: (m) => chipMenu(m.estado) },
      { campo: 'version', titulo: 'Versión' },
      { campo: 'apodoGeneradoPor', titulo: 'Armado por' },
      { campo: 'fechaPublicacion', titulo: 'Publicado', valor: (m) => (m.fechaPublicacion ? fechaHora(m.fechaPublicacion) + (m.publicadoAutomatico ? ' (auto)' : '') : '—') },
    ],
    campos: [
      { campo: 'fechaInicio', label: 'Lunes', tipo: 'fecha', requerido: true, porDefecto: () => sumarDias(lunesDe(), 7) },
      { campo: 'fechaFin', label: 'Domingo', tipo: 'fecha', requerido: true, porDefecto: () => sumarDias(lunesDe(), 13) },
      { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => ESTADOS_MENU, porDefecto: () => 'BORRADOR',
        ayuda: 'Para aprobar o devolver usa Aprobaciones; un menú APROBADO solo puede pasar a PUBLICADO.' },
      { campo: 'version', label: 'Versión', tipo: 'numero', min: 1, porDefecto: () => 1 },
      { campo: 'idGeneradoPor', label: 'Armado por', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null },
    ],
    filtros: [{ texto: 'Estado', opciones: () => ESTADOS_MENU, cumple: (m, v) => m.estado === v }],
    buscarEn: (m) => `${m.fechaInicio} ${semanaTexto(m.fechaInicio, m.fechaFin)} ${textoMenu(m.estado)} ${m.apodoGeneradoPor ?? ''}`,
    subtituloPanel: (m) => `${textoSemana(m)} · ${textoMenu(m.estado)}`,
    listar: () => forkJoin({ l: mS.list(), u: uS.list() }).pipe(map(({ l, u }) => { us = u; return (filas = l).sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio)); })),
    guardar: (m, esNuevo) => (esNuevo ? mS.insert({ ...m, idMenuSemanal: null }) : mS.update(m)),
    eliminar: (m) => mS.delete(m.idMenuSemanal),
    textoEliminar: { titulo: '¿Eliminar este menú?', detalle: 'Se borran también los platos de esa semana. Un menú aprobado o publicado no se puede eliminar.', boton: 'Eliminar' },
    validar: (m, esNuevo) => {
      if (deISO(m.fechaInicio).getDay() !== 1) return 'El menú empieza un lunes.';
      if (m.fechaFin !== sumarDias(m.fechaInicio, 6)) return 'El menú termina el domingo de esa misma semana.';
      if (esNuevo && ['APROBADO', 'PUBLICADO'].includes(m.estado)) return 'Un menú nuevo empieza como borrador o enviado.';
      if (filas.some((f) => f.idMenuSemanal !== m.idMenuSemanal && f.fechaInicio <= m.fechaFin && f.fechaFin >= m.fechaInicio)) return 'Ya hay un menú para esa semana.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Menú registrado.' : 'Menú actualizado.'),
  };
}

// Mockup 05_modulo_18: Platos del menú · /api/platos-menu (solo almuerzo: un plato por día)
export function configPlatosMenu(): ConfigCrud {
  const pmS = inject(Platosdelmenuservice);
  const mS = inject(Menussemanalesservice);
  const pS = inject(Platosservice);
  let ms: MenuSemanalDTO[] = [], ps: PlatoDTO[] = [], filas: PlatoDelMenuDTO[] = [];
  return {
    titulo: 'Platos del menú',
    subtitulo: 'El almuerzo de cada día de la semana.',
    nuevoTexto: 'Asignar plato',
    nombre: 'plato del menú',
    idCampo: 'idPlatoMenu',
    columnas: [
      { campo: 'fecha', titulo: 'Día', valor: (x) => diaCorto(x.fecha) },
      { campo: 'nombrePlato', titulo: 'Plato' },
      { campo: 'numeroVersion', titulo: 'Receta', valor: (x) => (x.numeroVersion ? `v${x.numeroVersion}` : '—') },
      { campo: 'av', titulo: 'Restricciones', tipo: 'chip', valor: (x) => (x.advertencias?.length ? `${x.advertencias.length} POR ATENDER` : 'OK'), chip: (x) => (x.advertencias?.length ? 't-pen' : 't-ok') },
    ],
    campos: [
      { campo: 'idMenu', label: 'Menú', tipo: 'select', requerido: true, opciones: () => opcionesMenus(ms), completo: true },
      { campo: 'fecha', label: 'Día', tipo: 'fecha', requerido: true },
      { campo: 'idPlato', label: 'Plato', tipo: 'select', requerido: true, opciones: () => opcionesPlatos(ps, true) },
      { campo: 'cambiadoPorDelegada', label: 'Cambiado por la delegada', tipo: 'si-no', porDefecto: () => false },
    ],
    filtros: [{ texto: 'Por menú', opciones: () => opcionesMenus(ms), cumple: (x, v) => x.idMenu === v }],
    buscarEn: (x) => `${x.fecha} ${x.nombrePlato ?? ''} ${x.tipoProteina ?? ''}`,
    subtituloPanel: (x) => `${diaCorto(x.fecha)} · ${x.nombrePlato ?? ''}`,
    listar: () => forkJoin({ l: pmS.list(), m: mS.list(), p: pS.list() }).pipe(map(({ l, m, p }) => { ms = m; ps = p; return (filas = l).sort((a, b) => b.fecha.localeCompare(a.fecha)); })),
    guardar: (x, esNuevo) => (esNuevo ? pmS.insert({ ...x, idPlatoMenu: null, idVersion: null }) : pmS.update({ ...x, idVersion: null })),
    eliminar: (x) => pmS.delete(x.idPlatoMenu),
    nota: 'La casa solo cocina el almuerzo en el menú: un plato por día. Se usa la receta VIGENTE del plato.',
    validar: (x) => {
      const m = ms.find((y) => y.idMenuSemanal === x.idMenu);
      if (m && (x.fecha < m.fechaInicio || x.fecha > m.fechaFin)) return `El día debe estar dentro de la semana (${diaCorto(m.fechaInicio)} a ${diaCorto(m.fechaFin)}).`;
      if (m && ['APROBADO', 'PUBLICADO'].includes(m.estado)) return `El menú está ${m.estado}: primero tienen que devolverlo.`;
      if (filas.some((f) => f.idPlatoMenu !== x.idPlatoMenu && f.idMenu === x.idMenu && f.fecha === x.fecha)) return 'Ese día ya tiene almuerzo. Edítalo en vez de agregar otro.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Plato asignado.' : 'Plato del menú actualizado.'),
  };
}

// Mockup 05_modulo_20: Aprobaciones de menú · /api/aprobaciones-menu (solo administrativo)
export function configAprobaciones(): ConfigCrud {
  const aS = inject(Aprobacionesmenuservice);
  const mS = inject(Menussemanalesservice);
  const uS = inject(Usersservice);
  let ms: MenuSemanalDTO[] = [], us: UsersListDTO[] = [];
  return {
    titulo: 'Aprobaciones',
    subtitulo: 'Cada vez que el administrativo aprueba o devuelve un menú.',
    nuevoTexto: 'Nueva decisión',
    nombre: 'aprobación',
    idCampo: 'idAprobacion',
    columnas: [
      { campo: 'fecha', titulo: 'Fecha', valor: (a) => fechaHora(a.fecha) },
      { campo: 'm', titulo: 'Menú', valor: (a) => textoSemana(ms.find((m) => m.idMenuSemanal === a.idMenuSemanal)) },
      { campo: 'estado', titulo: 'Decisión', tipo: 'chip', chip: (a) => (a.estado === 'APROBADO' ? 't-ok' : 't-mal') },
      { campo: 'apodoRegistradoPor', titulo: 'Por' },
      { campo: 'observacion', titulo: 'Observación', valor: (a) => a.observacion ?? '—' },
    ],
    campos: [
      { campo: 'idMenuSemanal', label: 'Menú', tipo: 'select', requerido: true, opciones: () => opcionesMenus(ms), completo: true },
      { campo: 'estado', label: 'Decisión', tipo: 'select', requerido: true, opciones: () => [{ valor: 'APROBADO', texto: 'APROBADO' }, { valor: 'DEVUELTO', texto: 'DEVUELTO' }], porDefecto: () => 'APROBADO',
        ayuda: 'APROBADO deja el menú aprobado; DEVUELTO lo regresa a borrador.' },
      { campo: 'idRegistradoPor', label: 'Por', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null },
      { campo: 'observacion', label: 'Observación', tipo: 'area', max: 300, completo: true },
    ],
    filtros: [{ texto: 'Decisión', opciones: () => [{ valor: 'APROBADO', texto: 'Aprobados' }, { valor: 'DEVUELTO', texto: 'Devueltos' }], cumple: (a, v) => a.estado === v }],
    buscarEn: (a) => `${a.estado} ${a.observacion ?? ''} ${a.apodoRegistradoPor ?? ''}`,
    listar: () => forkJoin({ l: aS.list(), m: mS.list(), u: uS.list() }).pipe(map(({ l, m, u }) => { ms = m; us = u; return l.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')); })),
    guardar: (a, esNuevo) => (esNuevo ? aS.insert({ ...a, idAprobacion: null, fecha: null }) : aS.update(a)),
    eliminar: (a) => aS.delete(a.idAprobacion),
    validar: (a) => (a.estado === 'DEVUELTO' && !a.observacion ? 'Para devolver un menú escribe qué hay que cambiar.' : null),
    mensajeGuardado: (n) => (n ? 'Decisión registrada.' : 'Decisión actualizada.'),
  };
}

// Mockup 05_modulo_19: Atención de restricciones · /api/atenciones-restriccion
export function configAtenciones(): ConfigCrud {
  const aS = inject(Atencionesservice);
  const pmS = inject(Platosdelmenuservice);
  const rS = inject(Restriccionservice);
  const uS = inject(Usersservice);
  let pms: PlatoDelMenuDTO[] = [], rs: RestriccionAlimentariaDTO[] = [], us: UsersListDTO[] = [];
  const textoPm = (id: number) => { const p = pms.find((x) => x.idPlatoMenu === id); return p ? `${diaCorto(p.fecha)} · ${p.nombrePlato}` : '—'; };
  const textoR = (id: number) => { const r = rs.find((x) => x.idRestriccion === id); return r ? `${r.descripcion} · ${apodoDe(us, r.idUsuario)}` : '—'; };
  return {
    titulo: 'Atención de restricciones',
    subtitulo: 'Cómo se cocina para quien no puede comer el plato del día.',
    nuevoTexto: 'Nueva atención',
    nombre: 'atención',
    idCampo: 'idAtencion',
    columnas: [
      { campo: 'pm', titulo: 'Plato del día', valor: (a) => textoPm(a.idPlatoMenu) },
      { campo: 'r', titulo: 'Restricción', valor: (a) => textoR(a.idRestriccion) },
      { campo: 'alternativa', titulo: 'Cómo se atiende' },
      { campo: 'apodoRegistradoPor', titulo: 'Por' },
    ],
    campos: [
      { campo: 'idPlatoMenu', label: 'Plato del día', tipo: 'select', requerido: true, completo: true,
        opciones: () => [...pms].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((p) => ({ valor: p.idPlatoMenu, texto: textoPm(p.idPlatoMenu!) })) },
      { campo: 'idRestriccion', label: 'Restricción', tipo: 'select', requerido: true, completo: true,
        opciones: () => rs.filter((r) => r.activa).map((r) => ({ valor: r.idRestriccion, texto: textoR(r.idRestriccion) })) },
      { campo: 'alternativa', label: '¿Cómo se atiende?', tipo: 'area', requerido: true, max: 300, completo: true },
      { campo: 'idRegistradoPor', label: 'Registrado por', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null },
    ],
    buscarEn: (a) => `${textoPm(a.idPlatoMenu)} ${textoR(a.idRestriccion)} ${a.alternativa}`,
    listar: () => forkJoin({ l: aS.list(), p: pmS.list(), r: rS.list(), u: uS.list() }).pipe(map(({ l, p, r, u }) => { pms = p; rs = r; us = u; return l; })),
    guardar: (a, esNuevo) => (esNuevo ? aS.insert({ ...a, idAtencion: null, fechaRegistro: null }) : aS.update(a)),
    eliminar: (a) => aS.delete(a.idAtencion),
    nota: 'Solo se puede registrar para una restricción que de verdad choca con algún ingrediente del plato.',
    mensajeGuardado: (n) => (n ? 'Atención registrada.' : 'Atención actualizada.'),
  };
}
