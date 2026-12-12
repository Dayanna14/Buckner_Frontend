export class MenuMensualListDTO {
  idMenu: number = 0;
  mes: string = ''; // "AAAA-MM-DD"
  delegadaId: number = 0;
  delegadaApodo: string = '';
  fechaPublicacion: string | null = null; // "AAAA-MM-DD"
  publicadoAutomatico: boolean = false;
}
