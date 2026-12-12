import { Routes } from '@angular/router';
import { Logincomponent } from './components/logincomponent/logincomponent';
import { Iniciocomponent } from './components/iniciocomponent/iniciocomponent';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  // ---------- General ----------
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Logincomponent, title: 'RedBeca | Iniciar sesión' },
  { path: 'inicio', component: Iniciocomponent, canActivate: [authGuard], title: 'RedBeca | Inicio' },

  // Aquí irán los módulos de la casa (zonas, limpieza, menú, despensa, compras, avisos...)
  // cada uno con canActivate: [authGuard, roleGuard] y data: { roles: ['ADMIN', 'DELEGADA', 'USUARIA'] }

  { path: '**', redirectTo: 'login' },
];
