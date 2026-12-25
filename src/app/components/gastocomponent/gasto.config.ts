import { inject } from '@angular/core';
import { map } from 'rxjs';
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
    subtitulo: 'Los grupos del informe y el código que se escribe en la hoja.',
    nuevoTexto: 'Agregar',
    nombre: 'categoría',
    idCampo: 'idCategoria',
    columnas: [
      { campo: 'nombre', titulo: 'Nombre' },
      { campo: 'codigo', titulo: 'Código', valor: (f) => (f.codigo ? 'HTL ' + f.codigo : 'Sin código') },
      { campo: 'activa', titulo: 'Activa', tipo: 'chip', valor: (f) => (f.activa ? 'Activa' : 'Inactiva'), chip: (f) => (f.activa ? 't-ok' : 't-mal') },
    ],
    campos: [
      { campo: 'nombre', label: 'Nombre', tipo: 'texto', requerido: true, max: 60 },
      { campo: 'codigo', label: 'Código', tipo: 'texto', max: 4, patron: /^[0-9]{4}$/, mensajePatron: 'Son 4 números, por ejemplo 0302', ayuda: 'El que se escribe en la hoja junto a HTL.' },
      { campo: 'orden', label: 'Lugar en el informe', tipo: 'numero' },
      { campo: 'activa', label: '¿Se puede elegir?', tipo: 'si-no', porDefecto: () => true },
    ],
    buscarEn: (f) => `${f.nombre} ${f.codigo ?? ''}`,
    listar: () => s.list().pipe(map((l) => [...l].sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99) || a.nombre.localeCompare(b.nombre, 'es')))),
    guardar: (obj, esNuevo) => {
      const dto: CategoriaGastoInsertDTO = { idCategoria: esNuevo ? null : obj.idCategoria, nombre: obj.nombre, codigo: obj.codigo || null, orden: obj.orden ? Number(obj.orden) : null, activa: obj.activa !== false };
      return esNuevo ? s.insert(dto) : s.update(dto);
    },
    eliminar: (f) => s.delete(f.idCategoria),
    textoEliminar: { titulo: '¿Quitar esta categoría?', detalle: 'Si ya tiene gastos, el sistema no dejará quitarla: mejor márcala como inactiva.', boton: 'Quitar' },
  };
}
