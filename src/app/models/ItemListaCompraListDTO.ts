export class ItemListaCompraListDTO {
  idItem: number = 0;
  cantidad: number = 0;
  precioUnitario: number | null = null;
  estado: string = 'PENDIENTE';
  idLista: number = 0;
  idProducto: number = 0;
  nota: string | null = null;
  nombreProducto: string = '';
  unidadProducto: string = '';
}
