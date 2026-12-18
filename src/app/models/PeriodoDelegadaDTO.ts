export class PeriodoDelegadaDTO {
  idPeriodo: number | null = null;
  fechaInicio: string = ''; // "AAAA-MM-DD"
  fechaFin: string = '';
  estado: string = 'PROGRAMADA'; // PROPUESTA, PROGRAMADA, ACTIVA, FINALIZADA, ANTICIPADA
  motivoCambio: string | null = null;
  idUsuario: number | null = null;
  fechaFinEfectiva: string | null = null;
  idRegistradoPor: number | null = null;
  fechaRegistro: string | null = null;
}
