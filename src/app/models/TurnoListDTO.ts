export class TurnoListDTO {
  idTurno: number = 0;
  usuarioId: number = 0;
  usuarioApodo: string = '';
  tipo: string = '';
  zonaIdZona: number | null = null; // solo si el turno es de ZONA
  zonaNombre: string | null = null;
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string = ''; // "AAAA-MM-DD"
  cumplido: boolean = false;
}
