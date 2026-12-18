// Revisión de un punto del checklist en una entrega (RevisionItemDTO)
export class RevisionItemDTO {
  idRevisionItem: number | null = null;
  cumplido: boolean = true;
  observacion: string | null = null;
  idEntrega: number | null = null;
  idItem: number | null = null;
}
