export class ItemListaCompraInsertDTO {
  idItem: number | null = null;
  cantidad: number = 0;
  precioUnitario: number | null = null;
  estado: string = 'PENDIENTE';
  idLista: number = 0;
  idProducto: number = 0;
  nota?: string | null = null;
}
