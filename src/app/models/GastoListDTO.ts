export class GastoListDTO {
  idGasto: number = 0;
  fecha: string = '';
  concepto: string = '';
  monto: number = 0;
  idCategoria: number = 0;
  idRegistradoPor: number = 0;
  apodoRegistradoPor: string = '';
  estado: string = 'REGISTRADO';
  idComprobante: number | null = null;
  justificacion: string | null = null;
  idJustificacionAutorizadaPor: number | null = null;
}
