import { Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

export interface Pestana {
  texto: string;
  icono: string;
  ruta: string;
}

// Pestañas de arriba de cada sección (Resumen · Usuarias · Roles…), como en los mockups de módulos
@Component({
  selector: 'app-pestanas',
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  template: `
    <nav class="pest" aria-label="Pestañas de la sección">
      @for (p of pestanas; track p.ruta) {
        <a [routerLink]="p.ruta" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: false }" #rla="routerLinkActive" [attr.aria-current]="rla.isActive ? 'page' : null">
          <mat-icon>{{ p.icono }}</mat-icon>{{ p.texto }}
        </a>
      }
    </nav>
  `,
  styles: [`
    .pest { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:18px; }
    a { display:inline-flex; align-items:center; gap:7px; padding:9px 14px; border-radius:14px; background:#fff; color:#1d1f5a; font:800 13px Nunito,sans-serif; text-decoration:none; box-shadow:0 4px 12px rgba(63,51,129,.06); }
    a mat-icon { font-size:17px; width:17px; height:17px; }
    a:hover { background:#f5f1fc; }
    a.on { background:#1d1f5a; color:#fff; }
  `],
})
export class Pestanascomponent {
  @Input({ required: true }) pestanas: Pestana[] = [];
}

// Pestañas de cada sección del panel de la asistenta
export const PESTANAS_USUARIAS: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/chicas/listar' },
  { texto: 'Usuarias', icono: 'group', ruta: '/chicas/usuarias' },
  { texto: 'Roles', icono: 'badge', ruta: '/chicas/roles' },
  { texto: 'Cargos institucionales', icono: 'workspace_premium', ruta: '/chicas/cargos' },
  { texto: 'Restricciones alimentarias', icono: 'no_food', ruta: '/chicas/restricciones' },
];
export const PESTANAS_DELEGADAS: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/delegadas/resumen' },
  { texto: 'Periodos de delegada', icono: 'work', ruta: '/delegadas/periodos' },
];
export const PESTANAS_INDUCCION: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/induccion/resumen' },
  { texto: 'Seguimiento de inducción', icono: 'school', ruta: '/induccion/seguimientos' },
  { texto: 'Egresos', icono: 'logout', ruta: '/induccion/egresos' },
];

// Bloque 3: limpieza
export const PESTANAS_ZONAS: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/zonas/resumen' },
  { texto: 'Zonas', icono: 'map', ruta: '/zonas/zonas' },
  { texto: 'Ítems de revisión', icono: 'checklist', ruta: '/zonas/items' },
  { texto: 'Compatibilidad', icono: 'join_inner', ruta: '/zonas/compatibilidad' },
];
export const PESTANAS_GRUPOS: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/grupos/resumen' },
  { texto: 'Grupos de limpieza', icono: 'groups', ruta: '/grupos/grupos' },
  { texto: 'Zonas por grupo', icono: 'account_tree', ruta: '/grupos/zonas' },
  { texto: 'Participación', icono: 'volunteer_activism', ruta: '/grupos/participacion' },
];
export const PESTANAS_TURNOS: Pestana[] = [
  { texto: 'Resumen', icono: 'space_dashboard', ruta: '/turnos/resumen' },
  { texto: 'Turnos', icono: 'event', ruta: '/turnos/turnos' },
  { texto: 'Cambios de turno', icono: 'swap_horiz', ruta: '/turnos/cambios' },
  { texto: 'Entregas', icono: 'inventory', ruta: '/turnos/entregas' },
  { texto: 'Revisión de ítems', icono: 'fact_check', ruta: '/turnos/revisiones' },
  { texto: 'Historial', icono: 'history', ruta: '/turnos/historial' },
];
