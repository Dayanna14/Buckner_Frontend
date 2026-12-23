import { ItemListaCompraListDTO } from '../../models/ItemListaCompraListDTO';
import { ListaCompraListDTO } from '../../models/ListaCompraListDTO';
import { ProductoListDTO } from '../../models/ProductoListDTO';

// «Mi lista de aseo»: cada chica pide sus cosas de aseo personal y solo las ven ella y la administración.
// Se guarda como una lista de compra de tipo PERSONAL (el backend la esconde a las demás).
export const TIPO_PERSONAL = 'PERSONAL';
export const CATEGORIA_ASEO = 'Aseo personal';
// Las cosas de la casa que están en «Aseo personal» pero no son de cada chica
const DE_LA_CASA = ['papel higiénico'];

export function esListaPersonal(l: { tipo?: string | null }): boolean {
  return (l.tipo ?? '').toUpperCase() === TIPO_PERSONAL;
}

export function productosDeAseo(productos: ProductoListDTO[]): ProductoListDTO[] {
  return productos
    .filter((p) => p.categoria === CATEGORIA_ASEO && (p as { activo?: boolean }).activo !== false)
    .filter((p) => !DE_LA_CASA.includes(p.nombre.toLowerCase()))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// La lista que la chica está armando (la abierta más reciente) y sus listas anteriores
export function separarListas(listas: ListaCompraListDTO[], idUsuaria: number): { abierta: ListaCompraListDTO | null; anteriores: ListaCompraListDTO[] } {
  const mias = listas.filter((l) => l.idUsuario === idUsuaria).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.idLista - a.idLista);
  return { abierta: mias.find((l) => !l.cerrada) ?? null, anteriores: mias.filter((l) => l.cerrada).slice(0, 3) };
}

export interface LineaMakro { producto: string; unidad: string; cantidad: number; detalles: string[]; }

// Lo que hay que comprar sumando las listas abiertas (para llevar a Makro)
export function resumenParaMakro(items: ItemListaCompraListDTO[]): LineaMakro[] {
  const porProducto = new Map<number, LineaMakro>();
  for (const i of items.filter((x) => x.estado === 'PENDIENTE')) {
    const l = porProducto.get(i.idProducto) ?? { producto: i.nombreProducto, unidad: i.unidadProducto, cantidad: 0, detalles: [] };
    l.cantidad += Number(i.cantidad) || 0;
    if (i.nota?.trim()) l.detalles.push(i.nota.trim());
    porProducto.set(i.idProducto, l);
  }
  return [...porProducto.values()].sort((a, b) => a.producto.localeCompare(b.producto, 'es'));
}

export function textoEstado(estado: string): { texto: string; clase: string } {
  if (estado === 'COMPRADO') return { texto: 'Comprado', clase: 'c-ver' };
  if (estado === 'NO_ENCONTRADO') return { texto: 'No había', clase: 'c-mal' };
  return { texto: 'Pendiente', clase: 'c-gris' };
}

// Cantidad sin decimales de más: 2 → "2", 1.5 → "1.5"
export function cantidadTexto(n: number): string {
  return String(Math.round((Number(n) || 0) * 100) / 100);
}
