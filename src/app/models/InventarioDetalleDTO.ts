// Lo contado de un producto en el conteo mensual (/api/inventarios-detalle)
export class InventarioDetalleDTO {
  idDetalle: number | null = null;
  idInventario: number | null = null;
  idProducto: number | null = null;
  cantidadEstimada: number | null = null;
  cantidadContada: number = 0;
  diferencia: number | null = null;
}
