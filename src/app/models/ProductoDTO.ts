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
}
