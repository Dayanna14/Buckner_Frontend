export class TurnoListDTO {
  idTurno: number = 0;
  usuarioId: number = 0;
  usuarioApodo: string = '';
  tipo: string = '';
  zonaIdZona: number = 0;
  zonaNombre: string = '';
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string = ''; // "AAAA-MM-DD"
  cumplido: boolean = false;
}
