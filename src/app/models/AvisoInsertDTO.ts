export class AvisoInsertDTO {
  idAviso: number | null = null;
  titulo: string = '';
  mensaje: string = '';
  tipo: string = 'INFORMATIVO';
  fechaPublicacion: string | null = null;
  activo: boolean = true;
  idUsuario: number = 0;
}
