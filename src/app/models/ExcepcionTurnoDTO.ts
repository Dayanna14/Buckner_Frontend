// Cambio de turno cuando una usuaria no puede cumplir (ExcepcionTurnoDTO)
export class ExcepcionTurnoDTO {
  idExcepcion: number | null = null;
  idTurno: number | null = null;
  idSustituta: number | null = null;
  apodoSustituta: string | null = null;
  motivo: string = '';
  estado: string = 'PENDIENTE';
  idAutorizadoPor: number | null = null;
  apodoAutorizadoPor: string | null = null;
  fechaRegistro: string | null = null;
}
