// Punto del checklist de una zona (ItemRevisionZonaDTO)
export class ItemRevisionDTO {
  idItem: number | null = null;
  descripcion: string = '';
  obligatorio: boolean = true;
  activo: boolean = true;
  idZona: number | null = null;
}
