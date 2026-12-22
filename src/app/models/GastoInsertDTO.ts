export class GastoInsertDTO {
  idGasto: number | null = null;
  fecha: string = '';
  concepto: string = '';
  monto: number = 0;
  idCategoria: number = 0;
  idRegistradoPor: number = 0;
  estado: string = 'REGISTRADO';
  idComprobante: number | null = null;
  justificacion: string | null = null;
  idJustificacionAutorizadaPor: number | null = null;
}
