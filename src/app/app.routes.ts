import { Routes } from '@angular/router';
import { Bienvenidacomponent } from './components/bienvenidacomponent/bienvenidacomponent';
import { Logincomponent } from './components/logincomponent/logincomponent';
import { Iniciocomponent } from './components/iniciocomponent/iniciocomponent';
import { authGuard } from './core/guards/auth-guard';

// Una sola app para todas. Cada módulo es compartido y cada vista dice qué roles la pueden ver:
//   data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] }  → todas
//   data: { roles: ['ADMIN'] }                          → solo la asistenta
export const routes: Routes = [
  // ---------- General ----------
  { path: '', component: Bienvenidacomponent, title: 'RedBeca' },
  { path: 'login', component: Logincomponent, title: 'RedBeca | Iniciar sesión' },
  // Inicio según el rol: "Hoy" para las chicas y "Resumen" para la asistenta
  { path: 'inicio', component: Iniciocomponent, canActivate: [authGuard], title: 'RedBeca | Inicio' },

  // ---------- Módulos (se agregan en las siguientes fases) ----------
  // /chicas    → solo ADMIN (registrar, editar, buscar, activar/desactivar)
  // /zonas     → ADMIN (CRUD) · todas pueden ver la lista
  // /limpieza  → todas: mi-zona, por-recibir · ADMIN: turnos y entregas por resolver
  // /menus     → todas: menú del mes · DELEGADA y ADMIN: armar y cambiar platos
  // /despensa  → todas: reportar "se acabó" · ADMIN: productos
  // /compras   → todas: lista de la semana · DELEGADA y ADMIN: armar la lista
  // /facturas  → todas: subir factura · ADMIN: revisar
  // /avisos    → todas: leer · ADMIN y DELEGADA: publicar

  { path: '**', redirectTo: 'inicio' },
];
