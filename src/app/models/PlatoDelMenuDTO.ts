// Plato asignado a un día del menú (/api/platos-menu). Solo almuerzo: 1 por día
export class PlatoDelMenuDTO {
  idPlatoMenu: number | null = null;
  fecha: string = '';
  cambiadoPorDelegada: boolean = false;
  idMenu: number | null = null;
  idPlato: number | null = null;
  nombrePlato: string | null = null;
  tipoProteina: string | null = null;
  idVersion: number | null = null;
  numeroVersion: number | null = null;
  advertencias: string[] = [];
}
