export class TurnoInsertDTO {
  idTurno: number = 0;
  usuarioId: number = 0;
  tipo: string = '';
  zonaIdZona: number | null = null; // solo si el turno es de ZONA
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string = ''; // "AAAA-MM-DD"
  cumplido: boolean = false;
}
