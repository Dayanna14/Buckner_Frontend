import { inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ConfigCrud, Opcion } from '../crudcomponent/crudcomponent';
import { Productosservice } from '../../services/productosservice';
import { Productosrestriccionservice } from '../../services/productosrestriccionservice';
import { Inventariosservice } from '../../services/inventariosservice';
import { Inventariodetalleservice } from '../../services/inventariodetalleservice';
import { Movimientosservice } from '../../services/movimientosservice';
import { Reportesdespensaservice } from '../../services/reportesdespensaservice';
import { Restriccionservice } from '../../services/restriccionservice';
import { Usersservice } from '../../services/usersservice';
import { LUGARES_COMPRA, ProductoDTO } from '../../models/ProductoDTO';
import { InventarioMensualDTO } from '../../models/InventarioMensualDTO';
import { RestriccionAlimentariaDTO } from '../../models/RestriccionAlimentariaDTO';
import { UsersListDTO } from '../../models/UsersListDTO';
import { apodoDe, hoyISO, opcionesUsuarias, yoDe } from '../usuarioscomponent/usuarias-util';
import { mesISO, nombreMes, fechaHora } from '../limpieza/limpieza-util';
import { CATEGORIAS_PRODUCTO, TIPOS_MOVIMIENTO, TIPOS_REPORTE, UNIDADES, cant, num, porAgotarse, tipoMov, tipoRep } from '../cocina/cocina-util';

export const opcionesProductos = (ps: ProductoDTO[], soloActivos = false): Opcion[] =>
  ps.filter((p) => !soloActivos || p.activo).sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map((p) => ({ valor: p.idProducto, texto: `${p.nombre} (${p.unidad})${p.activo ? '' : ' · inactivo'}` }));
const nombreProd = (ps: ProductoDTO[], id: number | null) => ps.find((p) => p.idProducto === id)?.nombre ?? '—';
const unidadDe = (ps: ProductoDTO[], id: number | null) => ps.find((p) => p.idProducto === id)?.unidad ?? '';
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const OPC = (l: { valor: string; texto: string }[]): Opcion[] => l.map((t) => ({ valor: t.valor, texto: t.texto }));

// Mockup 05_modulo_24: Productos · /api/productos
const lugarCorto = (v: string | null) => (v === 'MERCADO' ? 'Mercado' : v === 'OCASION' ? 'Celebraciones' : 'Makro');

export function configProductos(): ConfigCrud {
  const pS = inject(Productosservice);
  let todos: ProductoDTO[] = [];
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'inventory_2',
    titulo: 'Productos',
    subtitulo: 'El catálogo de la despensa.',
    nuevoTexto: 'Nuevo producto',
    nombre: 'producto',
    idCampo: 'idProducto',
    columnas: [
      { campo: 'nombre', titulo: 'Producto' },
      { campo: 'categoria', titulo: 'Categoría' },
      { campo: 'compra', titulo: 'Se compra en', valor: (p) => lugarCorto(p.compra) },
      { campo: 'stockEstimado', titulo: 'Stock', valor: (p) => cant(p.stockEstimado, p.unidad) },
      { campo: 'stockMinimo', titulo: 'Mínimo', valor: (p) => cant(p.stockMinimo, p.unidad) },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', valor: (p) => (porAgotarse(p) ? 'BAJO' : 'BIEN'), chip: (p) => (porAgotarse(p) ? 't-mal' : 't-ok') },
      { campo: 'activo', titulo: 'Activo', tipo: 'si-no' },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 100, completo: true },
      { campo: 'categoria', label: 'Categoría', tipo: 'texto', requerido: true, max: 50, sugerencias: CATEGORIAS_PRODUCTO, porDefecto: () => 'Abarrotes' },
      { campo: 'compra', label: '¿Dónde se compra?', tipo: 'select', requerido: true, opciones: () => LUGARES_COMPRA, porDefecto: () => 'MAKRO', ayuda: 'Así entra sola a la lista que le toca.' },
      { campo: 'unidad', label: 'Unidad', tipo: 'texto', requerido: true, max: 20, sugerencias: UNIDADES, porDefecto: () => 'kg' },
      { campo: 'stockEstimado', label: 'Stock inicial', tipo: 'numero', requerido: true, porDefecto: () => 0, bloqueadoAlEditar: true,
        ayuda: 'Después solo cambia con movimientos (ingreso, salida o ajuste).' },
      { campo: 'stockMinimo', label: 'Stock mínimo', tipo: 'numero', ayuda: 'Si baja de aquí, sale como BAJO.' },
      { campo: 'consumoDiario', label: 'Consumo por día', tipo: 'numero' },
      { campo: 'codigoBarras', label: 'Código de barras', tipo: 'texto', max: 50, patron: /^[0-9]{6,14}$/, mensajePatron: 'Solo números (de 6 a 14 dígitos).' },
      { campo: 'activo', label: 'Activo', tipo: 'si-no', ayuda: 'Si se desactiva, no aparece en las listas.' },
    ],
    filtros: [
      { texto: 'Por categoría', opciones: () => [...new Set(todos.map((p) => p.categoria))].sort().map((c) => ({ valor: c, texto: c })), cumple: (p, v) => p.categoria === v },
      { texto: 'Se compra en', opciones: () => LUGARES_COMPRA, cumple: (p, v) => p.compra === v },
      { texto: 'Estado', opciones: () => [{ valor: 'bajo', texto: 'Por agotarse' }, { valor: 'bien', texto: 'Con stock' }, { valor: 'off', texto: 'Inactivos' }],
        cumple: (p, v) => (v === 'off' ? !p.activo : v === 'bajo' ? porAgotarse(p) : !porAgotarse(p)) },
    ],
    buscarEn: (p) => `${p.nombre} ${p.categoria} ${p.codigoBarras ?? ''}`,
    subtituloPanel: (p) => `${p.categoria} · ${cant(p.stockEstimado, p.unidad)}`,
    listar: () => pS.list().pipe(map((l) => (todos = l).sort((a, b) => a.nombre.localeCompare(b.nombre)))),
    guardar: (p, esNuevo) => (esNuevo ? pS.insert({ ...p, idProducto: null }) : pS.update(p)),
    eliminar: (p) => pS.delete(p.idProducto),
    textoEliminar: { titulo: '¿Eliminar este producto?', detalle: 'Si ya tiene movimientos o está en recetas, mejor desactívalo para no perder el historial.', boton: 'Eliminar' },
    validar: (p) => {
      for (const c of ['stockEstimado', 'stockMinimo', 'consumoDiario']) if (p[c] != null && p[c] < 0) return 'Las cantidades no pueden ser negativas.';
      if (todos.some((x) => x.idProducto !== p.idProducto && igual(x.nombre, p.nombre))) return 'Ya existe un producto con ese nombre.';
      if (p.codigoBarras && todos.some((x) => x.idProducto !== p.idProducto && x.codigoBarras === p.codigoBarras)) return 'Otro producto ya tiene ese código de barras.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Producto registrado.' : 'Producto actualizado.'),
  };
}

// Mockup 05_modulo_25: Producto–restricción · /api/productos-restriccion
export function configProductosRestriccion(): ConfigCrud {
  const prS = inject(Productosrestriccionservice);
  const pS = inject(Productosservice);
  const rS = inject(Restriccionservice);
  const uS = inject(Usersservice);
  let ps: ProductoDTO[] = [], rs: RestriccionAlimentariaDTO[] = [], us: UsersListDTO[] = [], filas: any[] = [];
  const textoR = (id: number) => { const r = rs.find((x) => x.idRestriccion === id); return r ? `${r.descripcion} · ${apodoDe(us, r.idUsuario)}` : '—'; };
  return {
    titulo: 'No apto para',
    subtitulo: 'Qué productos no puede comer cada restricción alimentaria.',
    nuevoTexto: 'Vincular',
    nombre: 'vínculo',
    idCampo: 'idProductoRestriccion',
    columnas: [
      { campo: 'p', titulo: 'Producto', valor: (x) => nombreProd(ps, x.idProducto) },
      { campo: 'r', titulo: 'Restricción', valor: (x) => rs.find((r) => r.idRestriccion === x.idRestriccion)?.descripcion ?? '—' },
      { campo: 'u', titulo: 'Usuaria', valor: (x) => apodoDe(us, rs.find((r) => r.idRestriccion === x.idRestriccion)?.idUsuario) },
    ],
    campos: [
      { campo: 'idProducto', label: 'Producto', tipo: 'select', requerido: true, opciones: () => opcionesProductos(ps), completo: true },
      { campo: 'idRestriccion', label: 'Restricción', tipo: 'select', requerido: true, completo: true,
        opciones: () => [...rs].sort((a, b) => a.descripcion.localeCompare(b.descripcion)).map((r) => ({ valor: r.idRestriccion, texto: textoR(r.idRestriccion) + (r.activa ? '' : ' (inactiva)') })) },
    ],
    filtros: [{ texto: 'Por producto', opciones: () => opcionesProductos(ps), cumple: (x, v) => x.idProducto === v }],
    buscarEn: (x) => `${nombreProd(ps, x.idProducto)} ${textoR(x.idRestriccion)}`,
    listar: () => forkJoin({ l: prS.list(), p: pS.list(), r: rS.list(), u: uS.list() }).pipe(map(({ l, p, r, u }) => { ps = p; rs = r; us = u; return (filas = l); })),
    guardar: (x, esNuevo) => (esNuevo ? prS.insert({ ...x, idProductoRestriccion: null }) : prS.update(x)),
    eliminar: (x) => prS.delete(x.idProductoRestriccion),
    validar: (x) => (filas.some((f) => f.idProductoRestriccion !== x.idProductoRestriccion && f.idProducto === x.idProducto && f.idRestriccion === x.idRestriccion)
      ? 'Ese producto ya está vinculado a esa restricción.' : null),
    mensajeGuardado: (n) => (n ? 'Producto vinculado a la restricción.' : 'Vínculo actualizado.'),
  };
}

// Mockup 05_modulo_26: Inventario mensual · /api/inventarios-mensuales
export function configInventarios(): ConfigCrud {
  const iS = inject(Inventariosservice);
  const uS = inject(Usersservice);
  let us: UsersListDTO[] = [], filas: InventarioMensualDTO[] = [];
  return {
    titulo: 'Conteos mensuales',
    subtitulo: 'Un conteo de la despensa por mes.',
    nuevoTexto: 'Nuevo conteo',
    nombre: 'conteo',
    idCampo: 'idInventario',
    columnas: [
      { campo: 'mes', titulo: 'Mes', valor: (i) => nombreMes(i.mes) },
      { campo: 'fechaConteo', titulo: 'Fecha del conteo', tipo: 'fecha' },
      { campo: 'estado', titulo: 'Estado', tipo: 'chip', chip: (i) => (i.estado === 'CERRADO' ? 't-ok' : 't-pen') },
      { campo: 'apodoRegistradoPor', titulo: 'Registrado por' },
    ],
    campos: [
      { campo: 'mes', label: 'Mes (AAAA-MM)', tipo: 'texto', requerido: true, max: 7, patron: /^\d{4}-(0[1-9]|1[0-2])$/, mensajePatron: 'Escribe el mes como 2026-12.', porDefecto: () => mesISO() },
      { campo: 'fechaConteo', label: 'Fecha del conteo', tipo: 'fecha', requerido: true, porDefecto: () => hoyISO() },
      { campo: 'estado', label: 'Estado', tipo: 'select', requerido: true, opciones: () => [{ valor: 'ABIERTO', texto: 'ABIERTO' }, { valor: 'CERRADO', texto: 'CERRADO' }], porDefecto: () => 'ABIERTO',
        ayuda: 'Un conteo CERRADO ya no se modifica ni se elimina.' },
      { campo: 'idRegistradoPor', label: 'Registrado por', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null },
    ],
    filtros: [{ texto: 'Estado', opciones: () => [{ valor: 'ABIERTO', texto: 'Abiertos' }, { valor: 'CERRADO', texto: 'Cerrados' }], cumple: (i, v) => i.estado === v }],
    buscarEn: (i) => `${i.mes} ${nombreMes(i.mes)} ${i.estado}`,
    subtituloPanel: (i) => `${nombreMes(i.mes)} · ${i.estado}`,
    listar: () => forkJoin({ l: iS.list(), u: uS.list() }).pipe(map(({ l, u }) => { us = u; return (filas = l).sort((a, b) => b.mes.localeCompare(a.mes)); })),
    guardar: (i, esNuevo) => (esNuevo ? iS.insert({ ...i, idInventario: null }) : iS.update(i)),
    eliminar: (i) => iS.delete(i.idInventario),
    textoEliminar: { titulo: '¿Eliminar este conteo?', detalle: 'Se borra el conteo y lo contado de cada producto. El stock no cambia.', boton: 'Eliminar' },
    validar: (i) => {
      if (filas.some((f) => f.idInventario !== i.idInventario && f.mes === i.mes)) return `Ya hay un conteo de ${nombreMes(i.mes)}.`;
      if (i.fechaConteo > hoyISO()) return 'La fecha del conteo no puede ser futura.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Conteo registrado.' : 'Conteo actualizado.'),
  };
}

// Mockup 05_modulo_27: Detalle del conteo · /api/inventarios-detalle
export function configDetalles(): ConfigCrud {
  const dS = inject(Inventariodetalleservice);
  const iS = inject(Inventariosservice);
  const pS = inject(Productosservice);
  let ps: ProductoDTO[] = [], invs: InventarioMensualDTO[] = [], filas: any[] = [];
  const mesDe = (id: number) => invs.find((i) => i.idInventario === id);
  return {
    titulo: 'Detalle de conteos',
    subtitulo: 'Lo que se contó de cada producto.',
    nuevoTexto: 'Nuevo detalle',
    nombre: 'detalle',
    idCampo: 'idDetalle',
    columnas: [
      { campo: 'mes', titulo: 'Conteo', valor: (d) => (mesDe(d.idInventario) ? nombreMes(mesDe(d.idInventario)!.mes) : '—') },
      { campo: 'p', titulo: 'Producto', valor: (d) => nombreProd(ps, d.idProducto) },
      { campo: 'cantidadEstimada', titulo: 'Estimado', valor: (d) => cant(d.cantidadEstimada, unidadDe(ps, d.idProducto)) },
      { campo: 'cantidadContada', titulo: 'Contado', valor: (d) => cant(d.cantidadContada, unidadDe(ps, d.idProducto)) },
      { campo: 'diferencia', titulo: 'Diferencia', tipo: 'chip', valor: (d) => (d.diferencia == null ? '—' : (d.diferencia > 0 ? '+' : '') + num(d.diferencia)),
        chip: (d) => (!d.diferencia ? 't-ok' : d.diferencia < 0 ? 't-mal' : 't-pro') },
    ],
    campos: [
      { campo: 'idInventario', label: 'Conteo', tipo: 'select', requerido: true, completo: true,
        opciones: () => invs.map((i) => ({ valor: i.idInventario, texto: `${nombreMes(i.mes)} (${i.estado})` })) },
      { campo: 'idProducto', label: 'Producto', tipo: 'select', requerido: true, opciones: () => opcionesProductos(ps), completo: true },
      { campo: 'cantidadEstimada', label: 'Estimado (lo que decía el sistema)', tipo: 'numero' },
      { campo: 'cantidadContada', label: 'Contado', tipo: 'numero', requerido: true },
    ],
    filtros: [{ texto: 'Por conteo', opciones: () => invs.map((i) => ({ valor: i.idInventario, texto: nombreMes(i.mes) })), cumple: (d, v) => d.idInventario === v }],
    buscarEn: (d) => `${nombreProd(ps, d.idProducto)} ${mesDe(d.idInventario)?.mes ?? ''}`,
    listar: () => forkJoin({ l: dS.list(), i: iS.list(), p: pS.list() }).pipe(map(({ l, i, p }) => { invs = i.sort((a, b) => b.mes.localeCompare(a.mes)); ps = p; return (filas = l); })),
    guardar: (d, esNuevo) => (esNuevo ? dS.insert({ ...d, idDetalle: null }) : dS.update(d)),
    eliminar: (d) => dS.delete(d.idDetalle),
    nota: 'Este registro no cambia el stock. Para corregir el stock usa un movimiento de AJUSTE (o el conteo del mes en Inventario).',
    validar: (d) => {
      if (d.cantidadContada < 0 || (d.cantidadEstimada ?? 0) < 0) return 'Las cantidades no pueden ser negativas.';
      if (mesDe(d.idInventario)?.estado === 'CERRADO') return 'Ese conteo está CERRADO y no se puede modificar.';
      if (filas.some((f) => f.idDetalle !== d.idDetalle && f.idInventario === d.idInventario && f.idProducto === d.idProducto)) return 'Ese producto ya está en este conteo.';
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Detalle registrado.' : 'Detalle actualizado.'),
  };
}

// Mockup 05_modulo_28: Movimientos de inventario · /api/movimientos-inventario
export function configMovimientos(): ConfigCrud {
  const mS = inject(Movimientosservice);
  const pS = inject(Productosservice);
  const uS = inject(Usersservice);
  let ps: ProductoDTO[] = [], us: UsersListDTO[] = [];
  return {
    titulo: 'Movimientos',
    subtitulo: 'Todo lo que entra y sale de la despensa.',
    nuevoTexto: 'Nuevo movimiento',
    nombre: 'movimiento',
    idCampo: 'idMovimiento',
    columnas: [
      { campo: 'fecha', titulo: 'Fecha', valor: (m) => fechaHora(m.fecha) },
      { campo: 'p', titulo: 'Producto', valor: (m) => nombreProd(ps, m.idProducto) },
      { campo: 'tipo', titulo: 'Tipo', tipo: 'chip', chip: (m) => tipoMov(m.tipo).clase },
      { campo: 'cantidad', titulo: 'Cantidad', valor: (m) => cant(m.cantidad, unidadDe(ps, m.idProducto)) },
      { campo: 'apodoUsuario', titulo: 'Quién' },
    ],
    campos: [
      { campo: 'tipo', label: 'Tipo', tipo: 'select', requerido: true, opciones: () => OPC(TIPOS_MOVIMIENTO), porDefecto: () => 'INGRESO',
        ayuda: 'AJUSTE: la cantidad es lo que hay ahora (reemplaza el stock).' },
      { campo: 'idProducto', label: 'Producto', tipo: 'select', requerido: true, opciones: () => opcionesProductos(ps, true) },
      { campo: 'cantidad', label: 'Cantidad', tipo: 'numero', requerido: true },
      { campo: 'idUsuario', label: 'Registrado por', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null },
      { campo: 'observacion', label: 'Observación', tipo: 'area', max: 300, completo: true },
    ],
    filtros: [
      { texto: 'Por tipo', opciones: () => OPC(TIPOS_MOVIMIENTO), cumple: (m, v) => m.tipo === v },
      { texto: 'Por producto', opciones: () => opcionesProductos(ps), cumple: (m, v) => m.idProducto === v },
    ],
    buscarEn: (m) => `${nombreProd(ps, m.idProducto)} ${m.tipo} ${m.apodoUsuario ?? ''} ${m.observacion ?? ''}`,
    subtituloPanel: (m) => `${m.tipo} · ${fechaHora(m.fecha)}`,
    listar: () => forkJoin({ l: mS.list(), p: pS.list(), u: uS.list() }).pipe(map(({ l, p, u }) => { ps = p; us = u; return l.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')); })),
    guardar: (m, esNuevo) => (esNuevo ? mS.insert({ ...m, idMovimiento: null, fecha: null }) : mS.update(m)),
    eliminar: (m) => mS.delete(m.idMovimiento),
    nota: 'Al registrar un movimiento el stock se actualiza solo. Editar o eliminar uno ya registrado NO cambia el stock: si te equivocaste, registra un AJUSTE.',
    validar: (m, esNuevo) => {
      if (!(m.cantidad > 0)) return 'La cantidad debe ser mayor que 0.';
      const p = ps.find((x) => x.idProducto === m.idProducto);
      if (esNuevo && m.tipo === 'SALIDA' && p && m.cantidad > Number(p.stockEstimado)) return `Solo hay ${cant(p.stockEstimado, p.unidad)} de ${p.nombre}.`;
      return null;
    },
    mensajeGuardado: (n) => (n ? 'Movimiento registrado: el stock se actualizó.' : 'Movimiento actualizado.'),
  };
}

// Mockup 05_modulo_29: Reportes de despensa · /api/reportes-despensa
export function configReportes(): ConfigCrud {
  const rS = inject(Reportesdespensaservice);
  const pS = inject(Productosservice);
  const uS = inject(Usersservice);
  let ps: ProductoDTO[] = [], us: UsersListDTO[] = [];
  return {
    titulo: 'Reportes de despensa',
    subtitulo: 'Lo que avisan las usuarias que se acabó o se malogró.',
    nuevoTexto: 'Nuevo reporte',
    nombre: 'reporte',
    idCampo: 'idReporte',
    columnas: [
      { campo: 'fecha', titulo: 'Fecha', tipo: 'fecha' },
      { campo: 'nombreProducto', titulo: 'Producto' },
      { campo: 'tipo', titulo: 'Tipo', tipo: 'chip', valor: (r) => tipoRep(r.tipo).texto, chip: (r) => tipoRep(r.tipo).clase },
      { campo: 'apodoUsuario', titulo: 'Reportó' },
    ],
    campos: [
      { campo: 'tipo', label: '¿Qué pasa?', tipo: 'select', requerido: true, opciones: () => OPC(TIPOS_REPORTE), porDefecto: () => 'AGOTADO' },
      { campo: 'fecha', label: 'Fecha', tipo: 'fecha', requerido: true, porDefecto: () => hoyISO() },
      { campo: 'idProducto', label: 'Producto', tipo: 'select', requerido: true, opciones: () => opcionesProductos(ps), completo: true },
      { campo: 'idUsuario', label: 'Reportó', tipo: 'select', requerido: true, opciones: () => opcionesUsuarias(us), porDefecto: () => yoDe(us)?.id ?? null, completo: true },
    ],
    filtros: [{ texto: 'Por tipo', opciones: () => OPC(TIPOS_REPORTE), cumple: (r, v) => r.tipo === v }],
    buscarEn: (r) => `${r.nombreProducto ?? ''} ${r.tipo} ${r.apodoUsuario ?? ''}`,
    listar: () => forkJoin({ l: rS.list(), p: pS.list(), u: uS.list() }).pipe(map(({ l, p, u }) => { ps = p; us = u; return l.sort((a, b) => b.fecha.localeCompare(a.fecha)); })),
    guardar: (r, esNuevo) => (esNuevo ? rS.insert({ ...r, idReporte: null }) : rS.update(r)),
    eliminar: (r) => rS.delete(r.idReporte),
    validar: (r) => (r.fecha > hoyISO() ? 'La fecha no puede ser futura.' : null),
    mensajeGuardado: (n) => (n ? 'Reporte registrado.' : 'Reporte actualizado.'),
  };
}
