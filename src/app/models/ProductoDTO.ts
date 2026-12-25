// Makro: una vez al mes · Mercado: cada semana · Ocasión: solo para celebraciones
export type LugarCompra = 'MAKRO' | 'MERCADO' | 'OCASION';
export const LUGARES_COMPRA: { valor: LugarCompra; texto: string }[] = [
  { valor: 'MERCADO', texto: 'Mercado (cada semana)' }, { valor: 'MAKRO', texto: 'Makro (una vez al mes)' }, { valor: 'OCASION', texto: 'Solo en celebraciones' },
];

// Producto de la despensa (/api/productos)
export class ProductoDTO {
  idProducto: number | null = null;
  nombre: string = '';
  categoria: string = '';
  unidad: string = '';
  stockEstimado: number = 0;
  consumoDiario: number | null = null;
  codigoBarras: string | null = null;
  activo: boolean = true;
  stockMinimo: number | null = null;
  compra: LugarCompra | null = null;
}
