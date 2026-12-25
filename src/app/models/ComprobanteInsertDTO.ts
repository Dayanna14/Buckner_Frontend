export class ComprobanteInsertDTO {
  idComprobante: number | null = null;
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
  tipo?: string | null;         // F, B, R (recibo de Buckner), O (banco), RHE
  rucEmisor?: string | null;    // con el RUC, el backend reconoce o crea la tienda
  razonSocial?: string | null;
  rucCliente?: string | null;
}
