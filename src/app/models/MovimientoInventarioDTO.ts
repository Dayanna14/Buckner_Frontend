// Entrada, salida o ajuste de la despensa (/api/movimientos-inventario)
export class MovimientoInventarioDTO {
  idMovimiento: number | null = null;
  idProducto: number | null = null;
  tipo: string = 'INGRESO';
  cantidad: number = 0;
  fecha: string | null = null;
  idUsuario: number | null = null;
  apodoUsuario: string | null = null;
  observacion: string | null = null;
}
