export class ListaCompraInsertDTO {
  idLista: number = 0;
  tipo: string = '';
  fecha: string = ''; // "AAAA-MM-DD"
  usuarioId: number = 0;
  cerrada: boolean = false;
}
