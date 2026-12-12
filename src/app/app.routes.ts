import { Routes } from '@angular/router';
import { Bienvenidacomponent } from './components/bienvenidacomponent/bienvenidacomponent';
import { Logincomponent } from './components/logincomponent/logincomponent';
import { Iniciocomponent } from './components/iniciocomponent/iniciocomponent';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';
import { Usuarioscomponent } from './components/usuarioscomponent/usuarioscomponent';
import { Usuarioslistcomponent } from './components/usuarioscomponent/usuarioslistcomponent/usuarioslistcomponent';
import { Usuariosinsertcomponent } from './components/usuarioscomponent/usuariosinsertcomponent/usuariosinsertcomponent';
import { Usuariosupdatecomponent } from './components/usuarioscomponent/usuariosupdatecomponent/usuariosupdatecomponent';
import { Usuariosbuscarcomponent } from './components/usuarioscomponent/usuariosbuscarcomponent/usuariosbuscarcomponent';
import { Zonacomponent } from './components/zonacomponent/zonacomponent';
import { Zonalistcomponent } from './components/zonacomponent/zonalistcomponent/zonalistcomponent';
import { Zonainsertcomponent } from './components/zonacomponent/zonainsertcomponent/zonainsertcomponent';
import { Zonaupdatecomponent } from './components/zonacomponent/zonaupdatecomponent/zonaupdatecomponent';
import { Zonachecklistcomponent } from './components/zonacomponent/zonachecklistcomponent/zonachecklistcomponent';
import { Turnocomponent } from './components/turnocomponent/turnocomponent';
import { Turnolistcomponent } from './components/turnocomponent/turnolistcomponent/turnolistcomponent';
import { Turnoinsertcomponent } from './components/turnocomponent/turnoinsertcomponent/turnoinsertcomponent';
import { Turnoupdatecomponent } from './components/turnocomponent/turnoupdatecomponent/turnoupdatecomponent';
import { Turnoentregascomponent } from './components/turnocomponent/turnoentregascomponent/turnoentregascomponent';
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
import { Productocomponent } from './components/productocomponent/productocomponent';
import { Productolistcomponent } from './components/productocomponent/productolistcomponent/productolistcomponent';
import { Productoinsertcomponent } from './components/productocomponent/productoinsertcomponent/productoinsertcomponent';
import { Productoupdatecomponent } from './components/productocomponent/productoupdatecomponent/productoupdatecomponent';
import { Productobuscarcomponent } from './components/productocomponent/productobuscarcomponent/productobuscarcomponent';
import { Productoporacabarsecomponent } from './components/productocomponent/productoporacabarsecomponent/productoporacabarsecomponent';
import { Listacompracomponent } from './components/listacompracomponent/listacompracomponent';
import { Listacompralistcomponent } from './components/listacompracomponent/listacompralistcomponent/listacompralistcomponent';
import { Listacomprainsertcomponent } from './components/listacompracomponent/listacomprainsertcomponent/listacomprainsertcomponent';
import { Listacompraupdatecomponent } from './components/listacompracomponent/listacompraupdatecomponent/listacompraupdatecomponent';
import { Listacompraproductoscomponent } from './components/listacompracomponent/listacompraproductoscomponent/listacompraproductoscomponent';
import { Comprobantecomponent } from './components/comprobantecomponent/comprobantecomponent';
import { Comprobantelistcomponent } from './components/comprobantecomponent/comprobantelistcomponent/comprobantelistcomponent';
import { Comprobanteinsertcomponent } from './components/comprobantecomponent/comprobanteinsertcomponent/comprobanteinsertcomponent';
import { Comprobanteupdatecomponent } from './components/comprobantecomponent/comprobanteupdatecomponent/comprobanteupdatecomponent';
import { Comprobantevueltoscomponent } from './components/comprobantecomponent/comprobantevueltoscomponent/comprobantevueltoscomponent';
import { Avisocomponent } from './components/avisocomponent/avisocomponent';
import { Avisolistcomponent } from './components/avisocomponent/avisolistcomponent/avisolistcomponent';
import { Avisoinsertcomponent } from './components/avisocomponent/avisoinsertcomponent/avisoinsertcomponent';
import { Avisoupdatecomponent } from './components/avisocomponent/avisoupdatecomponent/avisoupdatecomponent';

// Una sola app para todas. Cada módulo dice qué roles lo pueden ver:
//   data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] }  → todas
//   data: { roles: ['ADMIN'] }                          → solo la asistenta
export const routes: Routes = [
  // ---------- General ----------
  { path: '', component: Bienvenidacomponent, title: 'RedBeca' },
  { path: 'login', component: Logincomponent, title: 'RedBeca | Iniciar sesión' },
  // Inicio según el rol: "Hoy" para las chicas y "Resumen" para la asistenta
  { path: 'inicio', component: Iniciocomponent, canActivate: [authGuard], title: 'RedBeca | Inicio' },

  // ---------- Chicas ----------
  {
    path: 'chicas',
    title: 'RedBeca | Chicas',
    component: Usuarioscomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Usuarioslistcomponent },
      { path: 'insertar', component: Usuariosinsertcomponent },
      { path: 'editar/:id', component: Usuariosupdatecomponent },
      { path: 'buscar', component: Usuariosbuscarcomponent },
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
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Zonalistcomponent },
      { path: 'insertar', component: Zonainsertcomponent },
      { path: 'editar/:id', component: Zonaupdatecomponent },
      { path: 'checklist/:id', component: Zonachecklistcomponent },
    ],
  },
  // ---------- Limpieza y turnos ----------
  {
    path: 'limpieza',
    title: 'RedBeca | Limpieza y turnos',
    component: Turnocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Turnolistcomponent },
      { path: 'insertar', component: Turnoinsertcomponent },
      { path: 'editar/:id', component: Turnoupdatecomponent },
      { path: 'entregas', component: Turnoentregascomponent },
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
    data: { roles: ['ADMIN', 'DELEGADA'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Menumensuallistcomponent },
      { path: 'insertar', component: Menumensualinsertcomponent },
      { path: 'editar/:id', component: Menumensualupdatecomponent },
      { path: 'dias/:id', component: Menumensualdiascomponent },
    ],
  },
  // ---------- Despensa ----------
  {
    path: 'despensa',
    title: 'RedBeca | Despensa',
    component: Productocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Productolistcomponent },
      { path: 'insertar', component: Productoinsertcomponent },
      { path: 'editar/:id', component: Productoupdatecomponent },
      { path: 'buscar', component: Productobuscarcomponent },
      { path: 'por-acabarse', component: Productoporacabarsecomponent },
    ],
  },
  // ---------- Compras ----------
  {
    path: 'compras',
    title: 'RedBeca | Compras',
    component: Listacompracomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Listacompralistcomponent },
      { path: 'insertar', component: Listacomprainsertcomponent },
      { path: 'editar/:id', component: Listacompraupdatecomponent },
      { path: 'productos/:id', component: Listacompraproductoscomponent },
    ],
  },
  // ---------- Facturas ----------
  {
    path: 'facturas',
    title: 'RedBeca | Facturas',
    component: Comprobantecomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Comprobantelistcomponent },
      { path: 'insertar', component: Comprobanteinsertcomponent },
      { path: 'editar/:id', component: Comprobanteupdatecomponent },
      { path: 'vueltos', component: Comprobantevueltoscomponent },
    ],
  },
  // ---------- Avisos ----------
  {
    path: 'avisos',
    title: 'RedBeca | Avisos',
    component: Avisocomponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN', 'DELEGADA'] },
    children: [
      { path: '', redirectTo: 'listar', pathMatch: 'full' },
      { path: 'listar', component: Avisolistcomponent },
      { path: 'insertar', component: Avisoinsertcomponent },
      { path: 'editar/:id', component: Avisoupdatecomponent },
    ],
  },

  // ---------- Ruta que no existe: al inicio ----------
  { path: '**', redirectTo: 'inicio' },
];
