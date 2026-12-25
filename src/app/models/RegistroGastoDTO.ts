import { CompraProductoDTO } from './CompraProductoDTO';

// Lo que envía quien compró: con esto el backend crea juntos el comprobante y el gasto
export class RegistroGastoDTO {
  tipo: string = 'F'; // F factura, B boleta, R recibo de Buckner, O banco, RHE honorarios
  serie: string | null = null;
  numero: string = '';
  fecha: string = '';
  total: number = 0;
  rucEmisor: string | null = null;
  razonSocial: string | null = null;
  rucCliente: string | null = null;
  idCategoria: number = 0;
  detalle: string = '';
  fotoUrl: string = '';
  leidoPorIa: boolean = false;
  productos: CompraProductoDTO[] = []; // vacío: solo se guarda el gasto
  idLista: number | null = null;
  vuelto: number | null = null;
}

export class GastoRegistradoDTO {
  idComprobante: number = 0;
  idGasto: number = 0;
  grupo: string = '';
  codigo: string | null = null;
  facturaCorrecta: boolean = true; // false: la factura no está a nombre de Buckner
  turnoCerrado: boolean = false;
  productosEnDespensa: number = 0;
}

export class ComprobanteRepetidoDTO {
  apodo: string = '';
  fecha: string = '';
  tienda: string | null = null;
  total: number = 0;
}

export class ProveedorDTO {
  idProveedor: number = 0;
  ruc: string = '';
  razonSocial: string | null = null;
}
