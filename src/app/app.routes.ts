import { Micontrasenacomponent } from './components/micontrasenacomponent/micontrasenacomponent';
import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { Loginservice } from './services/loginservice';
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
import { Zonacomponent } from './components/zonacomponent/zonacomponent';
import { Zonalistcomponent } from './components/zonacomponent/zonalistcomponent/zonalistcomponent';
import { Zonainsertcomponent } from './components/zonacomponent/zonainsertcomponent/zonainsertcomponent';
import { Zonaupdatecomponent } from './components/zonacomponent/zonaupdatecomponent/zonaupdatecomponent';
import { Zonachecklistcomponent } from './components/zonacomponent/zonachecklistcomponent/zonachecklistcomponent';
import { Zonapanelcomponent } from './components/zonacomponent/zonapanelcomponent/zonapanelcomponent';
import { Turnocomponent } from './components/turnocomponent/turnocomponent';
import { Turnolistcomponent } from './components/turnocomponent/turnolistcomponent/turnolistcomponent';
import { Turnoinsertcomponent } from './components/turnocomponent/turnoinsertcomponent/turnoinsertcomponent';
import { Turnoupdatecomponent } from './components/turnocomponent/turnoupdatecomponent/turnoupdatecomponent';
import { Turnotablerocomponent } from './components/turnocomponent/turnotablerocomponent/turnotablerocomponent';
import { Turnoentregascomponent } from './components/turnocomponent/turnoentregascomponent/turnoentregascomponent';
import { Turnomizonacomponent } from './components/turnocomponent/turnomizonacomponent/turnomizonacomponent';
import { Turnoporrecibircomponent } from './components/turnocomponent/turnoporrecibircomponent/turnoporrecibircomponent';
import { Turnorolescomponent } from './components/turnocomponent/turnorolescomponent/turnorolescomponent';
import { Platocomponent } from './components/platocomponent/platocomponent';
import { Platolistcomponent } from './components/platocomponent/platolistcomponent/platolistcomponent';
import { Platoinsertcomponent } from './components/platocomponent/platoinsertcomponent/platoinsertcomponent';
import { Platoupdatecomponent } from './components/platocomponent/platoupdatecomponent/platoupdatecomponent';
import { Platorecetacomponent } from './components/platocomponent/platorecetacomponent/platorecetacomponent';
import { Menumensualcomponent } from './components/menumensualcomponent/menumensualcomponent';
import { Menumensuallistcomponent } from './components/menumensualcomponent/menumensuallistcomponent/menumensuallistcomponent';
import { Menumensualinsertcomponent } from './components/menumensualcomponent/menumensualinsertcomponent/menumensualinsertcomponent';
import { Menumensualupdatecomponent } from './components/menumensualcomponent/menumensualupdatecomponent/menumensualupdatecomponent';
import { Menumensualdiascomponent } from './components/menumensualcomponent/menumensualdiascomponent/menumensualdiascomponent';
import { Menumensualpanelcomponent } from './components/menumensualcomponent/menumensualpanelcomponent/menumensualpanelcomponent';
import { Menumensualmescomponent } from './components/menumensualcomponent/menumensualmescomponent/menumensualmescomponent';
import { Productocomponent } from './components/productocomponent/productocomponent';
import { Productolistcomponent } from './components/productocomponent/productolistcomponent/productolistcomponent';
import { Productoinsertcomponent } from './components/productocomponent/productoinsertcomponent/productoinsertcomponent';
import { Productoupdatecomponent } from './components/productocomponent/productoupdatecomponent/productoupdatecomponent';
import { Productobuscarcomponent } from './components/productocomponent/productobuscarcomponent/productobuscarcomponent';
import { Productoporacabarsecomponent } from './components/productocomponent/productoporacabarsecomponent/productoporacabarsecomponent';
import { Productopanelcomponent } from './components/productocomponent/productopanelcomponent/productopanelcomponent';
import { Productoestadocomponent } from './components/productocomponent/productoestadocomponent/productoestadocomponent';
import { Listacompracomponent } from './components/listacompracomponent/listacompracomponent';
import { Listacompralistcomponent } from './components/listacompracomponent/listacompralistcomponent/listacompralistcomponent';
import { Listacomprainsertcomponent } from './components/listacompracomponent/listacomprainsertcomponent/listacomprainsertcomponent';
import { Listacompraupdatecomponent } from './components/listacompracomponent/listacompraupdatecomponent/listacompraupdatecomponent';
import { Listacompraproductoscomponent } from './components/listacompracomponent/listacompraproductoscomponent/listacompraproductoscomponent';
import { Listacomprapanelcomponent } from './components/listacompracomponent/listacomprapanelcomponent/listacomprapanelcomponent';
import { Listacomprasemanacomponent } from './components/listacompracomponent/listacomprasemanacomponent/listacomprasemanacomponent';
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

export const routes: Routes = [
  // ---------- General ----------
  { path: '', component: Bienvenidacomponent, title: 'RedBeca' },
  { path: 'login', component: Logincomponent, title: 'RedBeca | Iniciar sesión' },
  // Registro público: la chica nueva crea su cuenta (la asistenta la activa)
  { path: 'registro', component: Registrocomponent, title: 'RedBeca | Crear cuenta' },
  // Inicio según el rol: "Hoy" para las chicas y "Resumen" para la asistenta
  { path: 'mi-contrasena', component: Micontrasenacomponent, canActivate: [authGuard], title: 'RedBeca | Cambiar contraseña' },
  { path: 'mi-perfil', component: Miperfilcomponent, canActivate: [authGuard], title: 'RedBeca | Mi perfil' },
  { path: 'inicio', component: Iniciocomponent, canActivate: [authGuard], title: 'RedBeca | Inicio' },
  // Yady, la asistente con IA (chat de las chicas a pantalla completa)
  { path: 'yady', component: Yadycomponent, canActivate: [authGuard], title: 'RedBeca | Yady' },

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
  // ---------- Zonas ----------
  {
    path: 'zonas',
    title: 'RedBeca | Zonas',
    component: Zonacomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'panel', pathMatch: 'full' },
      { path: 'listar', component: Zonalistcomponent },
      { path: 'insertar', component: Zonainsertcomponent },
      { path: 'editar/:id', component: Zonaupdatecomponent },
      { path: 'checklist/:id', component: Zonachecklistcomponent },
      { path: 'panel', component: Zonapanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Limpieza y turnos ----------
  {
    path: 'limpieza',
    title: 'RedBeca | Limpieza y turnos',
    component: Turnocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'tablero' : 'mi-zona', pathMatch: 'full' },
      { path: 'mi-zona', component: Turnomizonacomponent },
      { path: 'por-recibir', component: Turnoporrecibircomponent },
      { path: 'roles', component: Turnorolescomponent },
      { path: 'listar', component: Turnolistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'insertar', component: Turnoinsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'editar/:id', component: Turnoupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'tablero', component: Turnotablerocomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'entregas', component: Turnoentregascomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Platos ----------
  {
    path: 'platos',
    title: 'RedBeca | Platos',
    component: Platocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Platolistcomponent },
      { path: 'insertar', component: Platoinsertcomponent },
      { path: 'editar/:id', component: Platoupdatecomponent },
      { path: 'receta/:id', component: Platorecetacomponent },
    ],
  },
  // ---------- Menús del mes ----------
  {
    path: 'menus',
    title: 'RedBeca | Menús del mes',
    component: Menumensualcomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'panel' : 'mes', pathMatch: 'full' },
      { path: 'mes', component: Menumensualmescomponent },
      { path: 'listar', component: Menumensuallistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'insertar', component: Menumensualinsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'editar/:id', component: Menumensualupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'dias/:id', component: Menumensualdiascomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN', 'DELEGADA'] } },
      { path: 'panel', component: Menumensualpanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
  // ---------- Despensa ----------
  {
    path: 'despensa',
    title: 'RedBeca | Despensa',
    component: Productocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] },
    children: [
      { path: '', redirectTo: () => inject(Loginservice).hasAnyRole(['ADMIN']) ? 'panel' : 'estado', pathMatch: 'full' },
      { path: 'estado', component: Productoestadocomponent },
      { path: 'listar', component: Productolistcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'insertar', component: Productoinsertcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'editar/:id', component: Productoupdatecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'buscar', component: Productobuscarcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'por-acabarse', component: Productoporacabarsecomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
      { path: 'panel', component: Productopanelcomponent,
        canActivate: [roleGuard], data: { roles: ['ADMIN'] } },
    ],
  },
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
      { path: 'listar', component: Listacompralistcomponent,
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
    ],
  },

  // ---------- Ruta que no existe: al inicio ----------
  { path: '**', redirectTo: 'inicio' },
];
