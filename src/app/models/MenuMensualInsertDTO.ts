export class MenuMensualInsertDTO {
  idMenu: number = 0;
  mes: string = ''; // "AAAA-MM-DD"
  delegadaId: number = 0;
  fechaPublicacion: string | null = null; // "AAAA-MM-DD"
  publicadoAutomatico: boolean = false;
}
