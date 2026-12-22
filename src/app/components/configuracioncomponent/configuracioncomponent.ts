import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Menucomponent } from '../menucomponent/menucomponent';

// Configuración de la administración: lleva a cada lista (zonas, platos, productos...)
// Textos de la pantalla (igual al mockup)
const TEXTOS_CONFIG = {
  titulo: 'Configuración',
  sub: 'Lo que casi nunca cambia. Aquí puedes agregar, editar o quitar cualquier cosa.',
  nota: 'Si algo no está en ninguna pantalla, aquí lo encuentras. Cada cambio queda registrado.',
  grupos: [
    {
      titulo: 'Casa y limpieza', icono: 'cleaning_services', color: '',
      opciones: [
        { texto: 'Zonas de limpieza', detalle: 'Las partes de la casa y cuáles van solas o en grupo', icono: 'cleaning_services', ruta: '/zonas/zonas' },
        { texto: 'Puntos de revisión', detalle: 'Lo que se revisa en cada zona', icono: 'checklist', ruta: '/zonas/items' },
        { texto: 'Compatibilidad de zonas', detalle: 'Qué zonas pueden ir juntas', icono: 'join_inner', ruta: '/zonas/compatibilidad' },
      ],
    },
    {
      titulo: 'Personas', icono: 'group', color: 'verde',
      opciones: [
        { texto: 'Cargos de la institución', detalle: 'Directora, psicóloga, tutora', icono: 'badge', ruta: '/chicas/cargos' },
        { texto: 'Periodos de delegada', detalle: 'Historial y sorteos', icono: 'event', ruta: '/delegadas/periodos' },
      ],
    },
    {
      titulo: 'Cocina y dinero', icono: 'restaurant', color: 'naranja',
      opciones: [
        { texto: 'Productos de la despensa', detalle: 'Lo que se compra y se guarda', icono: 'inventory_2', ruta: '/despensa/tabla-productos' },
        { texto: 'Platos y recetas', detalle: 'Los platos con sus ingredientes', icono: 'restaurant_menu', ruta: '/cocina/tabla-platos' },
        { texto: 'Restricciones de comida', detalle: 'Tipos de alergias y dietas', icono: 'no_food', ruta: '/chicas/restricciones' },
        { texto: 'Categorías de gasto', detalle: 'Comida, limpieza, mantenimiento…', icono: 'sell', ruta: '/gastos/categorias' },
      ],
    },
  ],
};

@Component({
  selector: 'app-configuracioncomponent',
  imports: [NgTemplateOutlet, Menucomponent, RouterLink, MatIconModule],
  templateUrl: './configuracioncomponent.html',
  styleUrl: './configuracioncomponent.css',
})
export class Configuracioncomponent {
  readonly t = TEXTOS_CONFIG;
}
