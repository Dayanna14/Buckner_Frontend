export class ReporteMensualInsertDTO {
  idReporte: number | null = null;
  mes: string = '';
  version: number = 1;
  totalGastos: number = 0;
  estado: string = 'EN_PREPARACION';
  idGeneradoPor: number = 0;
  fechaGeneracion: string | null = null;
}
