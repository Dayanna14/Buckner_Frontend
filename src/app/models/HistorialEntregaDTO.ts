// Cambio de estado de una entrega (HistorialEntregaDTO)
export class HistorialEntregaDTO {
  idHistorial: number | null = null;
  idEntrega: number | null = null;
  estadoAnterior: string | null = null;
  estadoNuevo: string = '';
  observacion: string | null = null;
  idUsuario: number | null = null;
  apodoUsuario: string | null = null;
  fecha: string | null = null;
}
