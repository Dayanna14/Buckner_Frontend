export class ListaCompraInsertDTO {
  idLista: number | null = null;
  fecha: string = '';
  tipo: string = 'SEMANAL';
  cerrada: boolean = false;
  idUsuario: number = 0;
}
