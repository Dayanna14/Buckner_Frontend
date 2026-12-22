// Trazabilidad de un gasto: correcciones y anulaciones (/api/historial-gastos)
export class HistorialGastoDTO {
  idHistorialGasto: number = 0;
  idGasto: number = 0;
  accion: string = '';
  detalle: string = '';
  idUsuario: number = 0;
  apodoUsuario: string = '';
  fecha: string | null = null;
}
