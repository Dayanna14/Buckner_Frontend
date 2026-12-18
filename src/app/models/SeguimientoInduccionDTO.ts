export class SeguimientoInduccionDTO {
  idSeguimiento: number | null = null;
  idUsuario: number | null = null;
  apodoUsuario: string = '';
  fecha: string = ''; // "AAAA-MM-DD"
  actividad: string = '';
  observacion: string | null = null;
  idRegistradoPor: number | null = null;
  apodoRegistradoPor: string = '';
}
