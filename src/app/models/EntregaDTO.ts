// Entrega de limpieza con sus fotos (EntregaLimpiezaDTO)
export class EntregaDTO {
  idEntrega: number | null = null;
  urlEvidencia: string = '';
  comentarioUsuaria: string | null = null;
  fechaEntrega: string | null = null;
  estadoRevision: string = 'PENDIENTE';
  observacionRevision: string | null = null;
  fechaRevision: string | null = null;
  idTurno: number | null = null;
  idRevisora: number | null = null;
  fechaLimiteRevision: string | null = null;
  fechaLimiteCorreccion: string | null = null;
  tipoAceptacion: string | null = null;
  motivoExcepcion: string | null = null;
  decisionAdmin?: string | null = null; // ACEPTAR, NUEVA_CORRECCION o MANTENER_RECHAZO (la pone el servidor)
}
