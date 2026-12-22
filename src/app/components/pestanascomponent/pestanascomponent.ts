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
  templateUrl: './pestanascomponent.html',
  styleUrl: './pestanascomponent.css',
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

// Bloque 4: despensa (la delegada ve las 3 primeras; la administrativa también las tablas)
export const PESTANAS_DESPENSA: Pestana[] = [
  { texto: 'Inventario', icono: 'inventory_2', ruta: '/despensa/inventario' },
  { texto: 'Productos', icono: 'category', ruta: '/despensa/productos' },
  { texto: 'Movimientos y reportes', icono: 'swap_horiz', ruta: '/despensa/movimientos' },
  { texto: 'Tabla de productos', icono: 'table_rows', ruta: '/despensa/tabla-productos' },
  { texto: 'No apto para', icono: 'no_food', ruta: '/despensa/no-apto' },
  { texto: 'Conteos mensuales', icono: 'fact_check', ruta: '/despensa/conteos' },
  { texto: 'Detalle de conteos', icono: 'format_list_numbered', ruta: '/despensa/detalles' },
  { texto: 'Tabla de movimientos', icono: 'sync_alt', ruta: '/despensa/tabla-movimientos' },
  { texto: 'Reportes de despensa', icono: 'report', ruta: '/despensa/reportes' },
];

// Bloque 5: menú y cocina
export const PESTANAS_COCINA: Pestana[] = [
  { texto: 'Aprobar menú', icono: 'task_alt', ruta: '/cocina/aprobar' },
  { texto: 'Armar menú', icono: 'edit_calendar', ruta: '/cocina/armar' },
  { texto: 'Platos y recetas', icono: 'menu_book', ruta: '/cocina/platos' },
  { texto: 'Menús semanales', icono: 'calendar_view_week', ruta: '/cocina/menus' },
  { texto: 'Platos del menú', icono: 'lunch_dining', ruta: '/cocina/platos-menu' },
  { texto: 'Aprobaciones', icono: 'approval', ruta: '/cocina/aprobaciones' },
  { texto: 'Atenciones', icono: 'no_food', ruta: '/cocina/atenciones' },
  { texto: 'Tabla de platos', icono: 'table_rows', ruta: '/cocina/tabla-platos' },
  { texto: 'Versiones de receta', icono: 'history', ruta: '/cocina/versiones' },
  { texto: 'Ingredientes', icono: 'egg', ruta: '/cocina/ingredientes' },
];
