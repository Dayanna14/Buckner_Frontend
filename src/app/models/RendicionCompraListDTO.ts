export class RendicionCompraListDTO {
  idRendicion: number = 0;
  idLista: number = 0;
  totalRecibido: number = 0;
  totalGastado: number = 0;
  saldoCalculado: number = 0;
  estado: string = 'PENDIENTE';
  idRevisadoPor: number | null = null;
  apodoRevisadoPor: string | null = null;
  fechaRevision: string | null = null;
  montoDevuelto: number | null = null;
  idDevolucionConfirmadaPor: number | null = null;
  apodoDevolucionConfirmadaPor: string | null = null;
}
