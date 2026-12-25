export class ComprobanteListDTO {
  idComprobante: number = 0;
  fecha: string = '';
  serie: string = '';
  numero: string = '';
  total: number = 0;
  montoRecibido: number | null = null;
  vueltoRecibido: number | null = null;
  fotoUrl: string | null = null;
  leidoPorIa: boolean = false;
  idLista: number | null = null;
  idUsuario: number = 0;
  idConfirmadoPor: number | null = null;
  apodoUsuario: string = '';
  apodoConfirmadoPor: string | null = null;
  tipo: string | null = null;
  idProveedor: number | null = null;
  rucEmisor: string | null = null;
  razonSocial: string | null = null;
  emisorNombre: string | null = null; // quien vendió, si no hay RUC
  rucCliente: string | null = null;
}
