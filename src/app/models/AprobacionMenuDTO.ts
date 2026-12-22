// Decisión del administrativo sobre un menú (/api/aprobaciones-menu)
export class AprobacionMenuDTO {
  idAprobacion: number | null = null;
  idMenuSemanal: number | null = null;
  idRegistradoPor: number | null = null;
  apodoRegistradoPor: string | null = null;
  fecha: string | null = null;
  estado: string = 'APROBADO';
  observacion: string | null = null;
}
