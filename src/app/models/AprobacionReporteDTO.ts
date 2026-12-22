// Aprobación u observación de un reporte mensual (/api/aprobaciones-reporte)
export class AprobacionReporteDTO {
  idAprobacionReporte: number = 0;
  idReporte: number = 0;
  idAprobadoPor: number = 0;
  apodoAprobadoPor: string = '';
  fecha: string | null = null;
  estado: string = 'APROBADO';
  observacion: string | null = null;
}
