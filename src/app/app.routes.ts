import { Micontrasenacomponent } from './components/micontrasenacomponent/micontrasenacomponent';
import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { Loginservice } from './services/loginservice';
import { Landingcomponent } from './components/landingcomponent/landingcomponent';
import { Bienvenidacomponent } from './components/bienvenidacomponent/bienvenidacomponent';
import { Logincomponent } from './components/logincomponent/logincomponent';
import { Iniciocomponent } from './components/iniciocomponent/iniciocomponent';
import { Miperfilcomponent } from './components/miperfilcomponent/miperfilcomponent';
import { Registrocomponent } from './components/registrocomponent/registrocomponent';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';
import { Usuarioscomponent } from './components/usuarioscomponent/usuarioscomponent';
import { Usuarioslistcomponent } from './components/usuarioscomponent/usuarioslistcomponent/usuarioslistcomponent';
import { Usuariosbuscarcomponent } from './components/usuarioscomponent/usuariosbuscarcomponent/usuariosbuscarcomponent';
import { Usuariospanelcomponent } from './components/usuarioscomponent/usuariospanelcomponent/usuariospanelcomponent';
import { Usuarioscrudcomponent } from './components/usuarioscomponent/usuarioscrudcomponent/usuarioscrudcomponent';
import { Rolescomponent } from './components/usuarioscomponent/rolescomponent/rolescomponent';
import { Cargoscomponent } from './components/usuarioscomponent/cargoscomponent/cargoscomponent';
import { Restriccionescomponent } from './components/usuarioscomponent/restriccionescomponent/restriccionescomponent';
import { Fichacomponent } from './components/usuarioscomponent/fichacomponent/fichacomponent';
import { Delegadascomponent } from './components/delegadascomponent/delegadascomponent';
import { Periodosresumencomponent } from './components/delegadascomponent/periodosresumencomponent/periodosresumencomponent';
import { Periodoscrudcomponent } from './components/delegadascomponent/periodoscrudcomponent/periodoscrudcomponent';
import { Induccioncomponent } from './components/induccioncomponent/induccioncomponent';
import { Induccionresumencomponent } from './components/induccioncomponent/induccionresumencomponent/induccionresumencomponent';
import { Seguimientoscrudcomponent } from './components/induccioncomponent/seguimientoscrudcomponent/seguimientoscrudcomponent';
import { Egresoscrudcomponent } from './components/induccioncomponent/egresoscrudcomponent/egresoscrudcomponent';
import { Crudpaginacomponent } from './components/crudcomponent/crudpaginacomponent/crudpaginacomponent';
import { PESTANAS_ZONAS, PESTANAS_GRUPOS, PESTANAS_TURNOS } from './components/pestanascomponent/pestanascomponent';
import { configZonas, configItems, configCompatibilidad } from './components/limpieza/zonas.config';
import { configGrupos, configGruposZonas, configParticipacion } from './components/limpieza/grupos.config';
import { configTurnos, configExcepciones, configEntregas, configRevisiones, configHistorial } from './components/limpieza/turnos.config';
import { Zonasresumencomponent } from './components/limpieza/zonasresumen/zonasresumen';
import { Gruposresumencomponent } from './components/limpieza/gruposresumen/gruposresumen';
import { Turnosresumencomponent } from './components/limpieza/turnosresumen/turnosresumen';
import { Cambiosturnocomponent } from './components/limpieza/cambiosturno/cambiosturno';
import { Misturnoscomponent } from './components/limpieza/misturnos/misturnos';
import { Milimpiezacomponent } from './components/limpieza/milimpieza/milimpieza';
import { Revisarentregacomponent } from './components/limpieza/revisarentrega/revisarentrega';
import { Mihistorialcomponent } from './components/limpieza/mihistorial/mihistorial';
import { PESTANAS_DESPENSA, PESTANAS_COCINA } from './components/pestanascomponent/pestanascomponent';
import { configProductos, configProductosRestriccion, configInventarios, configDetalles, configMovimientos, configReportes } from './components/despensa/despensa.config';
import { configPlatos, configVersiones, configIngredientes, configMenus, configPlatosMenu, configAprobaciones, configAtenciones } from './components/cocina/cocina.config';
import { Productoscomponent } from './components/despensa/productos/productos';
import { Inventariocomponent } from './components/despensa/inventario/inventario';
import { Movimientoscomponent } from './components/despensa/movimientos/movimientos';
import { Reportarcomponent } from './components/despensa/reportar/reportar';
import { Platosrecetascomponent } from './components/cocina/platosrecetas/platosrecetas';
import { Armarmenucomponent } from './components/cocina/armarmenu/armarmenu';
import { Aprobarmenucomponent } from './components/cocina/aprobarmenu/aprobarmenu';
import { Menusemanacomponent } from './components/cocina/menusemana/menusemana';
import { Listacompracomponent } from './components/listacompracomponent/listacompracomponent';
import { Listacompralistcomponent } from './components/listacompracomponent/listacompralistcomponent/listacompralistcomponent';
import { Listacomprainsertcomponent } from './components/listacompracomponent/listacomprainsertcomponent/listacomprainsertcomponent';
import { Listacompraupdatecomponent } from './components/listacompracomponent/listacompraupdatecomponent/listacompraupdatecomponent';
import { Listacompraproductoscomponent } from './components/listacompracomponent/listacompraproductoscomponent/listacompraproductoscomponent';
import { Listacomprapanelcomponent } from './components/listacompracomponent/listacomprapanelcomponent/listacomprapanelcomponent';
import { Listacomprasemanacomponent } from './components/listacompracomponent/listacomprasemanacomponent/listacomprasemanacomponent';
import { Privacidadcomponent } from './components/privacidadcomponent/privacidadcomponent';
import { Listacompraaseocomponent } from './components/listacompracomponent/listacompraaseocomponent/listacompraaseocomponent';
import { Listacompraaseopanelcomponent } from './components/listacompracomponent/listacompraaseopanelcomponent/listacompraaseopanelcomponent';
import { Comprobantecomponent } from './components/comprobantecomponent/comprobantecomponent';
import { Comprobantelistcomponent } from './components/comprobantecomponent/comprobantelistcomponent/comprobantelistcomponent';
import { Comprobanteinsertcomponent } from './components/comprobantecomponent/comprobanteinsertcomponent/comprobanteinsertcomponent';
import { Comprobanteupdatecomponent } from './components/comprobantecomponent/comprobanteupdatecomponent/comprobanteupdatecomponent';
import { Comprobantevueltoscomponent } from './components/comprobantecomponent/comprobantevueltoscomponent/comprobantevueltoscomponent';
import { Comprobantepanelcomponent } from './components/comprobantecomponent/comprobantepanelcomponent/comprobantepanelcomponent';
import { Comprobantesubircomponent } from './components/comprobantecomponent/comprobantesubircomponent/comprobantesubircomponent';
import { Avisocomponent } from './components/avisocomponent/avisocomponent';
import { Avisolistcomponent } from './components/avisocomponent/avisolistcomponent/avisolistcomponent';
import { Avisoinsertcomponent } from './components/avisocomponent/avisoinsertcomponent/avisoinsertcomponent';
import { Avisoupdatecomponent } from './components/avisocomponent/avisoupdatecomponent/avisoupdatecomponent';
import { Avisopanelcomponent } from './components/avisocomponent/avisopanelcomponent/avisopanelcomponent';
import { Avisovercomponent } from './components/avisocomponent/avisovercomponent/avisovercomponent';

// Una sola app para todas. Cada módulo dice qué roles lo pueden ver:
//   data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] }  → todas
//   data: { roles: ['ADMIN'] }                          → solo la asistenta
import { Yadycomponent } from './components/yadycomponent/yadycomponent';
import { Mascomponent } from './components/mascomponent/mascomponent';
import { Configuracioncomponent } from './components/configuracioncomponent/configuracioncomponent';

import { Gastocomponent } from './components/gastocomponent/gastocomponent';
import { Gastoresumencomponent } from './components/gastocomponent/gastoresumencomponent/gastoresumencomponent';
import { Gastoinsertcomponent } from './components/gastocomponent/gastoinsertcomponent/gastoinsertcomponent';
import { Gastodinerocomponent } from './components/gastocomponent/gastodinerocomponent/gastodinerocomponent';
import { Gastoprecioscomponent } from './components/gastocomponent/gastoprecioscomponent/gastoprecioscomponent';
import { Gastocerrarcomponent } from './components/gastocomponent/gastocerrarcomponent/gastocerrarcomponent';
import { Gastolistcomponent } from './components/gastocomponent/gastolistcomponent/gastolistcomponent';
import { configCategorias } from './components/gastocomponent/gasto.config';

import { Casoentregacomponent } from './components/limpieza/casoentrega/casoentrega';

import { Turnoscasacomponent } from './components/limpieza/turnoscasa/turnoscasa';
import { Cocinaresumencomponent } from './components/cocina/cocinaresumen/cocinaresumen';
import { Quecocinocomponent } from './components/cocina/quecocino/quecocino';

import { Sorteocomponent } from './components/delegadascomponent/sorteocomponent/sorteocomponent';
import { Listacompragenerarcomponent } from './components/listacompracomponent/listacompragenerarcomponent/listacompragenerarcomponent';
import { Listacomprarendicioncomponent } from './components/listacompracomponent/listacomprarendicioncomponent/listacomprarendicioncomponent';
import { Listacomprarendicioneslistcomponent } from './components/listacompracomponent/listacomprarendicioneslistcomponent/listacomprarendicioneslistcomponent';
import { Gastodetallecomponent } from './components/gastocomponent/gastodetallecomponent/gastodetallecomponent';
import { Gastoreportecomponent } from './components/gastocomponent/gastoreportecomponent/gastoreportecomponent';
import { Consultascomponent } from './components/consultascomponent/consultascomponent';
import { Avisohistorialcomponent } from './components/avisocomponent/avisohistorialcomponent/avisohistorialcomponent';
import { Pendientescomponent } from './components/pendientescomponent/pendientescomponent';
import { Pendientelistcomponent } from './components/pendientescomponent/pendientelistcomponent/pendientelistcomponent';
import { Pendienteinsertcomponent } from './components/pendientescomponent/pendienteinsertcomponent/pendienteinsertcomponent';
export const routes: Routes = [
  // ---------- General ----------
  // Landing aprobada; la bienvenida en escenas queda en /bienvenida
  { path: '', component: Landingcomponent, title: 'RedBeca | Gestión de la residencia' },
  { path: 'bienvenida', component: Bienvenidacomponent, title: 'RedBeca | Bienvenida' },
  { path: 'login', component: Logincomponent, title: 'RedBeca | Iniciar sesión' },
  // Registro público: la chica nueva crea su cuenta (la asistenta la activa)
  { path: 'registro', component: Registrocomponent, title: 'RedBeca | Crear cuenta' },
  { path: 'privacidad', component: Privacidadcomponent, title: 'RedBeca | Privacidad' },
  // Inicio según el rol: "Hoy" para las chicas y "Resumen" para la asistenta
  { path: 'mi-contrasena', component: Micontrasenacomponent, canActivate: [authGuard], title: 'RedBeca | Cambiar contraseña' },
  { path: 'mi-perfil', component: Miperfilcomponent, canActivate: [authGuard], title: 'RedBeca | Mi perfil' },
  { path: 'inicio', component: Iniciocomponent, canActivate: [authGuard], title: 'RedBeca | Inicio' },
  // Yady, la asistente de la casa (chat de las chicas a pantalla completa)
  { path: 'yady', component: Yadycomponent, canActivate: [authGuard], title: 'RedBeca | Yady' },
  // Administración: "Más" (tablet y celular) y Configuración (las listas de la app)
  { path: 'mas', component: Mascomponent, canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, title: 'RedBeca | Más' },
  { path: 'consultas', component: Consultascomponent, canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, title: 'RedBeca | Consultas' },
  { path: 'configuracion', component: Configuracioncomponent, canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] }, title: 'RedBeca | Configuración' },
  // «¿Algo no está bien?» es un diálogo del menú; los pedidos los atiende la delegada en «Avisos y turnos»
  { path: 'ayuda', redirectTo: () => inject(Loginservice).hasAnyRole(['DELEGADA']) ? '/avisos/listar' : '/inicio' },

  // ---------- Chicas ----------
  {
    path: 'chicas',
    title: 'RedBeca | Chicas',
    component: Usuarioscomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      // Pestañas (mockups 04_admin_02, 04_admin_08 y 05_modulo_01 a 04)
      { path: 'listar', component: Usuarioslistcomponent, title: 'RedBeca | Usuarias' },
      { path: 'usuarias', component: Usuarioscrudcomponent, title: 'RedBeca | Usuarias' },
      { path: 'roles', component: Rolescomponent, title: 'RedBeca | Roles' },
      { path: 'cargos', component: Cargoscomponent, title: 'RedBeca | Cargos institucionales' },
      { path: 'restricciones', component: Restriccionescomponent, title: 'RedBeca | Restricciones alimentarias' },
      { path: 'ficha/:id', component: Fichacomponent, title: 'RedBeca | Ficha de usuaria' },
      // Direcciones anteriores: ahora Nueva y Editar se abren en el panel de la pestaña Usuarias
      { path: 'insertar', redirectTo: '/chicas/usuarias?nuevo=1' },
      { path: 'editar/:id', redirectTo: ({ params }) => `/chicas/usuarias?editar=${params['id']}` },
      { path: 'buscar', component: Usuariosbuscarcomponent },
      { path: 'panel', component: Usuariospanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Periodos de delegada (mockups 04_admin_11 y 05_modulo_08) ----------
  {
    path: 'delegadas',
    title: 'RedBeca | Periodos de delegada',
    component: Delegadascomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: 'sorteo', component: Sorteocomponent, title: 'RedBeca | Sorteo de delegada' },
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Periodosresumencomponent },
      { path: 'periodos', component: Periodoscrudcomponent },
    ],
  },
  // ---------- Inducción y egresos (mockups 04_admin_12, 05_modulo_05 y 06) ----------
  {
    path: 'induccion',
    title: 'RedBeca | Inducción y egresos',
    component: Induccioncomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Induccionresumencomponent },
      { path: 'seguimientos', component: Seguimientoscrudcomponent, title: 'RedBeca | Seguimiento de inducción' },
      { path: 'egresos', component: Egresoscrudcomponent, title: 'RedBeca | Egresos' },
    ],
  },
  // ---------- Bloque 3 · Zonas y revisión (mockups 04_admin_09, 05_modulo_09 a 11) ----------
  {
    path: 'zonas',
    title: 'RedBeca | Zonas y revisión',
    component: Delegadascomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Zonasresumencomponent },
      { path: 'zonas', component: Crudpaginacomponent, data: { pestanas: PESTANAS_ZONAS, config: configZonas } },
      { path: 'items', component: Crudpaginacomponent, data: { pestanas: PESTANAS_ZONAS, config: configItems } },
      { path: 'compatibilidad', component: Crudpaginacomponent, data: { pestanas: PESTANAS_ZONAS, config: configCompatibilidad } },
      // rutas antiguas
      { path: 'panel', redirectTo: 'resumen' },
      { path: 'listar', redirectTo: 'zonas' },
      { path: 'insertar', redirectTo: () => '/zonas/zonas?nuevo=1' },
      { path: 'editar/:id', redirectTo: ({ params }) => `/zonas/zonas?editar=${params['id']}` },
      { path: 'checklist/:id', redirectTo: 'resumen' },
    ],
  },
  // ---------- Bloque 3 · Grupos y actividades (mockups 04_admin_10, 05_modulo_07, 12, 13) ----------
  {
    path: 'grupos',
    title: 'RedBeca | Grupos y actividades',
    component: Delegadascomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Gruposresumencomponent },
      { path: 'grupos', component: Crudpaginacomponent, data: { pestanas: PESTANAS_GRUPOS, config: configGrupos } },
      { path: 'zonas', component: Crudpaginacomponent, data: { pestanas: PESTANAS_GRUPOS, config: configGruposZonas } },
      { path: 'participacion', component: Crudpaginacomponent, data: { pestanas: PESTANAS_GRUPOS, config: configParticipacion } },
    ],
  },
  // ---------- Bloque 3 · Turnos (mockups 04_admin_03, 05_modulo_14, 16, 33 a 35) ----------
  {
    path: 'turnos',
    title: 'RedBeca | Turnos y zonas',
    component: Delegadascomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Turnosresumencomponent, title: 'RedBeca | Limpieza' },
      { path: 'caso/:id', component: Casoentregacomponent, title: 'RedBeca | Revisar el caso' },
      { path: 'casa', component: Turnoscasacomponent, title: 'RedBeca | Turnos de la casa' },
      { path: 'turnos', component: Crudpaginacomponent, data: { pestanas: PESTANAS_TURNOS, config: configTurnos } },
      { path: 'cambios', component: Crudpaginacomponent, data: { pestanas: PESTANAS_TURNOS, config: configExcepciones } },
      { path: 'entregas', component: Crudpaginacomponent, data: { pestanas: PESTANAS_TURNOS, config: configEntregas } },
      { path: 'revisiones', component: Crudpaginacomponent, data: { pestanas: PESTANAS_TURNOS, config: configRevisiones } },
      { path: 'historial', component: Crudpaginacomponent, data: { pestanas: PESTANAS_TURNOS, config: configHistorial } },
    ],
  },
  // ---------- Bloque 3 · Mi limpieza (mockups 02_usuaria_02, 03, 04, 11 y 03_delegada_09) ----------
  {
    path: 'limpieza',
    title: 'RedBeca | Limpieza',
    component: Delegadascomponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'mis-turnos', pathMatch: 'full' },
      { path: 'mis-turnos', component: Misturnoscomponent, title: 'RedBeca | Mis turnos' },
      { path: 'mi-limpieza', component: Milimpiezacomponent, title: 'RedBeca | Entregar limpieza' },
      { path: 'revisar', component: Revisarentregacomponent, title: 'RedBeca | Revisar entrega' },
      { path: 'historial', component: Mihistorialcomponent, title: 'RedBeca | Mi historial' },
      { path: 'cambios', component: Cambiosturnocomponent, title: 'RedBeca | Cambios de turno',
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      // rutas antiguas
      { path: 'mi-zona', redirectTo: 'mi-limpieza' },
      { path: 'por-recibir', redirectTo: 'revisar' },
      { path: 'roles', redirectTo: 'mis-turnos' },
      { path: 'tablero', redirectTo: () => '/turnos/resumen' },
      { path: 'entregas', redirectTo: () => '/turnos/entregas' },
      { path: 'listar', redirectTo: () => '/turnos/turnos' },
      { path: 'insertar', redirectTo: () => '/turnos/turnos?nuevo=1' },
      { path: 'editar/:id', redirectTo: ({ params }) => `/turnos/turnos?editar=${params['id']}` },
    ],
  },
  // ---------- Bloque 4 · Despensa (mockups 02_usuaria_10, 03_delegada_05 a 07 y módulos 05) ----------
  {
    path: 'despensa',
    title: 'RedBeca | Despensa',
    component: Delegadascomponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN', 'DELEGADA']) ? 'inventario' : 'reportar', pathMatch: 'full' },
      { path: 'reportar', component: Reportarcomponent, title: 'RedBeca | Reportar despensa' },
      { path: 'inventario', component: Inventariocomponent, title: 'RedBeca | Inventario', canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'productos', component: Productoscomponent, title: 'RedBeca | Productos', canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'movimientos', component: Movimientoscomponent, title: 'RedBeca | Movimientos y reportes', canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'tabla-productos', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configProductos } },
      { path: 'no-apto', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configProductosRestriccion } },
      { path: 'conteos', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configInventarios } },
      { path: 'detalles', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configDetalles } },
      { path: 'tabla-movimientos', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configMovimientos } },
      { path: 'reportes', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_DESPENSA, config: configReportes } },
      // rutas antiguas
      { path: 'estado', redirectTo: 'reportar' },
      { path: 'listar', redirectTo: 'productos' },
      { path: 'buscar', redirectTo: 'productos' },
      { path: 'insertar', redirectTo: () => '/despensa/productos?nuevo=1' },
      { path: 'editar/:id', redirectTo: () => '/despensa/productos' },
      { path: 'por-acabarse', redirectTo: 'inventario' },
      { path: 'panel', redirectTo: 'inventario' },
    ],
  },
  // ---------- Bloque 5 · Menú y cocina (mockups 02_usuaria_07, 03_delegada_02 a 04, 04_admin_04 y módulos 05) ----------
  {
    path: 'cocina',
    title: 'RedBeca | Cocina',
    component: Delegadascomponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'resumen' : 'menu', pathMatch: 'full' },
      { path: 'resumen', component: Cocinaresumencomponent, title: 'RedBeca | Cocina y compras', canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'menu', component: Menusemanacomponent, title: 'RedBeca | Menú de la semana' },
      { path: 'que-cocino', component: Quecocinocomponent, title: 'RedBeca | ¿Qué cocino?' },
      { path: 'armar', component: Armarmenucomponent, title: 'RedBeca | Armar menú', canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'platos', component: Platosrecetascomponent, title: 'RedBeca | Platos y recetas', canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'aprobar', component: Aprobarmenucomponent, title: 'RedBeca | Aprobar menú', canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'menus', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configMenus } },
      { path: 'platos-menu', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configPlatosMenu } },
      { path: 'aprobaciones', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configAprobaciones } },
      { path: 'atenciones', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configAtenciones } },
      { path: 'tabla-platos', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configPlatos } },
      { path: 'versiones', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configVersiones } },
      { path: 'ingredientes', component: Crudpaginacomponent, canActivate: [roleGuard], data: { roles: ['ADMIN'], pestanas: PESTANAS_COCINA, config: configIngredientes } },
    ],
  },
  // rutas antiguas de platos y menús
  { path: 'platos', pathMatch: 'prefix', redirectTo: '/cocina/platos' },
  { path: 'menus/listar', redirectTo: '/cocina/armar' },
  { path: 'menus/panel', redirectTo: '/cocina/aprobar' },
  { path: 'menus', pathMatch: 'prefix', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? '/cocina/aprobar' : '/cocina/menu' },
  // ---------- Compras ----------
  {
    path: 'compras',
    title: 'RedBeca | Compras',
    component: Listacompracomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'panel' : 'semana', pathMatch: 'full' },
      { path: 'semana', component: Listacomprasemanacomponent },
      { path: 'mi-aseo', component: Listacompraaseocomponent, title: 'RedBeca | Mi lista de aseo',
        canActivate: [roleGuard], data: { roles: ['DELEGADA', 'USUARIA'] } },
      { path: 'aseo', component: Listacompraaseopanelcomponent, title: 'RedBeca | Listas de aseo',
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'listar', component: Listacompralistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'rendiciones', component: Listacomprarendicioneslistcomponent, title: 'RedBeca | Rendiciones',
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'rendicion/:id', component: Listacomprarendicioncomponent, title: 'RedBeca | Rendición',
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'generar', component: Listacompragenerarcomponent, title: 'RedBeca | Lista desde el menú',
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'insertar', component: Listacomprainsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'editar/:id', component: Listacompraupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'productos/:id', component: Listacompraproductoscomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'panel', component: Listacomprapanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Facturas ----------
  {
    path: 'facturas',
    title: 'RedBeca | Facturas',
    component: Comprobantecomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'panel' : 'subir', pathMatch: 'full' },
      { path: 'subir', component: Comprobantesubircomponent },
      { path: 'listar', component: Comprobantelistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'insertar', component: Comprobanteinsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'editar/:id', component: Comprobanteupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'vueltos', component: Comprobantevueltoscomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'panel', component: Comprobantepanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Gastos y reportes (administración) ----------
  {
    path: 'gastos',
    title: 'RedBeca | Gastos y reportes',
    component: Gastocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', component: Gastoresumencomponent },
      { path: 'registrar', component: Gastoinsertcomponent, title: 'RedBeca | Registrar gasto' },
      { path: 'dinero', component: Gastodinerocomponent, title: 'RedBeca | Dinero y saldo' },
      { path: 'precios', component: Gastoprecioscomponent, title: 'RedBeca | Precios' },
      { path: 'cerrar', component: Gastocerrarcomponent, title: 'RedBeca | Cerrar el mes' },
      { path: 'todos', component: Gastolistcomponent, title: 'RedBeca | Todos los gastos' },
      { path: 'detalle/:id', component: Gastodetallecomponent, title: 'RedBeca | Gasto' },
      { path: 'reporte/:id', component: Gastoreportecomponent, title: 'RedBeca | Reporte del mes' },
      { path: 'categorias', component: Crudpaginacomponent, title: 'RedBeca | Categorías de gasto', data: { config: configCategorias } },
    ],
  },
  // ---------- Pendientes de la casa (platos sucios, cosas sin guardar, «no tocar») ----------
  {
    path: 'pendientes',
    title: 'RedBeca | Pendientes de la casa',
    component: Pendientescomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', component: Pendientelistcomponent },
      { path: 'reportar', component: Pendienteinsertcomponent, title: 'RedBeca | Reportar' },
    ],
  },
  // ---------- Avisos ----------
  {
    path: 'avisos',
    title: 'RedBeca | Avisos',
    component: Avisocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'panel' : 'ver', pathMatch: 'full' },
      { path: 'ver', component: Avisovercomponent },
      { path: 'listar', component: Avisolistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'insertar', component: Avisoinsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'editar/:id', component: Avisoupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'panel', component: Avisopanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'buscar', component: Avisohistorialcomponent, title: 'RedBeca | Buscar avisos',
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
    ],
  },

  // ---------- Ruta que no existe: al inicio ----------
  { path: '**', redirectTo: 'inicio' },
];
