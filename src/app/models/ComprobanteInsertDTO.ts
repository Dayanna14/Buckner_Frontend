export class ComprobanteInsertDTO {
  idComprobante: number = 0;
  listaIdLista: number = 0;
  usuarioId: number = 0;
  serie: string = '';
  numero: string = '';
  fecha: string = ''; // "AAAA-MM-DD"
  montoRecibido: number | null = null;
  total: number = 0;
  fotoUrl: string | null = null;
  leidoPorIa: boolean = false;
  confirmadoPorId: number | null = null;
  vueltoRecibido: boolean = false;
}
