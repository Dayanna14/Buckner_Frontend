import { PrecioProductoDTO } from '../../models/CompraProductoDTO';
import { ItemListaCompraListDTO } from '../../models/ItemListaCompraListDTO';
import { ProductoDTO } from '../../models/ProductoDTO';

// Lo que cuesta cada producto según las boletas
export interface Cambio { p: ProductoDTO; antes: number | null; ahora: number; pct: number; fecha: string }

// Lo que se guarda por gramo o mililitro se muestra por kilo o litro
export function medida(unidad: string): { por: string; k: number } {
  return unidad === 'g' ? { por: 'el kilo', k: 1000 } : unidad === 'ml' ? { por: 'el litro', k: 1000 } : unidad === 'kg' ? { por: 'el kilo', k: 1 } : unidad === 'L' ? { por: 'el litro', k: 1 } : { por: 'cada ' + unidad, k: 1 };
}

// Última compra frente a la anterior; primero lo que más subió. El historial viene del más antiguo al más nuevo
export function cambios(historial: PrecioProductoDTO[], productos: ProductoDTO[]): Cambio[] {
  const por = new Map<number, PrecioProductoDTO[]>();
  historial.forEach((h) => por.set(h.idProducto, [...(por.get(h.idProducto) ?? []), h]));
  const r: Cambio[] = [];
  for (const p of productos) {
    const l = por.get(p.idProducto!);
    if (!l) continue;
    const ahora = Number(l[l.length - 1].precio), antes = l.length > 1 ? Number(l[l.length - 2].precio) : null;
    r.push({ p, antes, ahora, pct: antes ? Math.round(((ahora - antes) / antes) * 100) : 0, fecha: l[l.length - 1].fecha });
  }
  return r.sort((a, b) => b.pct - a.pct || a.p.nombre.localeCompare(b.p.nombre, 'es'));
}

// El último precio de un producto en cada tienda, de menor a mayor
export function tiendasDe(historial: PrecioProductoDTO[], idProducto: number): PrecioProductoDTO[] {
  const m = new Map<string, PrecioProductoDTO>();
  historial.filter((h) => h.idProducto === idProducto).forEach((h) => m.set(h.tienda ?? 'Otra tienda', { ...h, tienda: h.tienda ?? 'Otra tienda' }));
  return [...m.values()].sort((a, b) => Number(a.precio) - Number(b.precio));
}

// Cuánto costaría lo que falta comprar, con los últimos precios
export function costoLista(items: ItemListaCompraListDTO[], historial: PrecioProductoDTO[]): { total: number; faltan: number; productos: number } {
  const ultimo = new Map(historial.map((h) => [h.idProducto, Number(h.precio)]));
  const l = items.filter((i) => i.estado === 'PENDIENTE');
  return { total: l.reduce((s, i) => s + (ultimo.get(i.idProducto) ?? 0) * Number(i.cantidad), 0), faltan: l.filter((i) => !ultimo.has(i.idProducto)).length, productos: l.length };
}
