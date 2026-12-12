export class TurnoInsertDTO {
  idTurno: number = 0;
  usuarioId: number = 0;
  tipo: string = '';
  zonaIdZona: number = 0;
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string = ''; // "AAAA-MM-DD"
  cumplido: boolean = false;
}
