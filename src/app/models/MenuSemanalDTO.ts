// Menú de una semana (/api/menus-semanales)
export class MenuSemanalDTO {
  idMenuSemanal: number | null = null;
  fechaInicio: string = '';
  fechaFin: string = '';
  estado: string = 'BORRADOR';
  version: number = 1;
  idGeneradoPor: number | null = null;
  apodoGeneradoPor: string | null = null;
  fechaPublicacion: string | null = null;
  publicadoAutomatico: boolean = false;
}
