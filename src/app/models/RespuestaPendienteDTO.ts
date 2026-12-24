// Lo que hizo cada chica con un pendiente: si lo vio, a qué hora y qué respondió
export class RespuestaPendienteDTO {
  idRespuesta: number = 0;
  idPendiente: number = 0;
  idUsuario: number = 0;
  apodoUsuario: string = '';
  respuesta: string | null = null; // ES_MIO, NO_ES_MIO, ENTERADA
  fechaVisto: string | null = null;
  fechaRespuesta: string | null = null;
  vecesAvisada: number = 0;
}
