export class ReporteMensualListDTO {
  idReporte: number = 0;
  mes: string = '';
  version: number = 1;
  totalGastos: number = 0;
  estado: string = 'EN_PREPARACION';
  idGeneradoPor: number = 0;
  apodoGeneradoPor: string = '';
  fechaGeneracion: string | null = null;
}
