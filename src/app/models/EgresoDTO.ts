export class EgresoDTO {
  idEgreso: number | null = null;
  idUsuario: number | null = null;
  apodoUsuario: string = '';
  fechaProgramada: string = ''; // "AAAA-MM-DD"
  fechaEfectiva: string | null = null;
  estado: string = 'PROGRAMADO'; // PROGRAMADO, CONFIRMADO, EJECUTADO
  observacion: string | null = null;
  idRegistradoPor: number | null = null;
  apodoRegistradoPor: string = '';
}
