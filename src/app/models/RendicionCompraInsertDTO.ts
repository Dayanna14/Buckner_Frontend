export class RendicionCompraInsertDTO {
  idRendicion: number = 0;
  idLista: number = 0;
  totalRecibido: number = 0;
  totalGastado: number = 0;
  estado: string = 'PENDIENTE';
  idRevisadoPor: number | null = null;
  fechaRevision: string | null = null;
  montoDevuelto: number | null = null;
  idDevolucionConfirmadaPor: number | null = null;
}
