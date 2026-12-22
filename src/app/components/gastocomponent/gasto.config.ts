import { inject } from '@angular/core';
import { ConfigCrud } from '../crudcomponent/crudcomponent';
import { Categoriagastoservice } from '../../services/categoriagastoservice';
import { CategoriaGastoInsertDTO } from '../../models/CategoriaGastoInsertDTO';

// Categorías de gasto (Configuración)
export function configCategorias(): ConfigCrud {
  const s = inject(Categoriagastoservice);
  return {
    volver: { texto: 'Configuración', ruta: '/configuracion' },
    icono: 'sell',
    titulo: 'Categorías de gasto',
    subtitulo: 'Cómo se agrupan los gastos de la casa.',
    nuevoTexto: 'Agregar',
    nombre: 'categoría',
    idCampo: 'idCategoria',
    columnas: [
      { campo: 'nombre', titulo: 'Nombre' },
      { campo: 'activa', titulo: 'Activa', tipo: 'chip', valor: (f) => (f.activa ? 'Activa' : 'Inactiva'), chip: (f) => (f.activa ? 't-ok' : 't-mal') },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 60 },
      { campo: 'activa', label: '¿Se puede elegir?', tipo: 'si-no', porDefecto: () => true },
    ],
    buscarEn: (f) => f.nombre,
    listar: () => s.list(),
    guardar: (obj, esNuevo) => {
      const dto: CategoriaGastoInsertDTO = { idCategoria: esNuevo ? null : obj.idCategoria, nombre: obj.nombre, activa: obj.activa !== false };
      return esNuevo ? s.insert(dto) : s.update(dto);
    },
    eliminar: (f) => s.delete(f.idCategoria),
    textoEliminar: { titulo: '¿Quitar esta categoría?', detalle: 'Si ya tiene gastos, el sistema no dejará quitarla: mejor márcala como inactiva.', boton: 'Quitar' },
  };
}
