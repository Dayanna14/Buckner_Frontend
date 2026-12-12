export class ProductoListDTO {
  idProducto: number = 0;
  nombre: string = '';
  categoria: string = '';
  unidad: string = '';
  codigoBarras: string | null = null;
  stockEstimado: number = 0;
  consumoDiario: number = 0;
}
