export class ComprobanteListDTO {
  idComprobante: number = 0;
  listaIdLista: number = 0;
  listaTipo: string = '';
  usuarioId: number = 0;
  usuarioApodo: string = '';
  serie: string = '';
  numero: string = '';
  fecha: string = ''; // "AAAA-MM-DD"
  montoRecibido: number | null = null;
  total: number = 0;
  fotoUrl: string | null = null;
  leidoPorIa: boolean = false;
  confirmadoPorId: number | null = null;
  confirmadoPorApodo: string | null = null;
  vueltoRecibido: boolean = false;
}
