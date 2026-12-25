import { ItemListaCompraListDTO } from '../../models/ItemListaCompraListDTO';
import { ProductoDTO } from '../../models/ProductoDTO';
import { cambios, costoLista, tiendasDe } from './precios-util';

const h = (idProducto: number, precio: number, fecha: string, tienda: string | null) => ({ idProducto, precio, fecha, tienda });
const p = (idProducto: number, nombre: string) => ({ ...new ProductoDTO(), idProducto, nombre, unidad: 'kg' });
const HIST = [h(1, 2.5, '2026-12-01', 'Mercado'), h(2, 5, '2026-12-01', 'Makro'), h(1, 3.1, '2026-12-08', 'Bodega'), h(1, 3, '2026-12-15', 'Mercado'), h(2, 4.5, '2026-12-15', 'Makro'), h(3, 8, '2026-12-15', null)];

describe('precios', () => {
  it('compara con la compra anterior, primero lo que subió', () => {
    expect(cambios(HIST, [p(1, 'Papa'), p(2, 'Manzana'), p(3, 'Avena'), p(4, 'Sin compras')]).map((c) => [c.p.nombre, c.antes, c.ahora, c.pct]))
      .toEqual([['Avena', null, 8, 0], ['Papa', 3.1, 3, -3], ['Manzana', 5, 4.5, -10]]);
  });

  it('ordena las tiendas por su último precio', () => {
    expect(tiendasDe(HIST, 1).map((t) => [t.tienda, t.precio])).toEqual([['Mercado', 3], ['Bodega', 3.1]]);
  });

  it('calcula la próxima lista y dice cuántos precios faltan', () => {
    const i = (idProducto: number, cantidad: number, estado = 'PENDIENTE') => ({ ...new ItemListaCompraListDTO(), idProducto, cantidad, estado });
    expect(costoLista([i(1, 2), i(2, 1), i(9, 1), i(3, 1, 'COMPRADO')], HIST)).toEqual({ total: 10.5, faltan: 1, productos: 3 });
  });
});
