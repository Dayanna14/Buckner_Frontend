import { LugarCompra } from './ProductoDTO';

// Cálculo de la lista desde el menú (GET /api/listas-compra/calculo)
export class CalculoCompraDTO {
  idProducto: number = 0;
  producto: string = '';
  unidad: string = '';
  cantidadNecesaria: number = 0;
  existenciaConfirmada: number = 0;
  cantidadPorComprar: number = 0;
  verificado: boolean = false;
  compra: LugarCompra = 'MERCADO';
}
