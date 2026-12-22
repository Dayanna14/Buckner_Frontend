export class NotificacionInsertDTO {
  idNotificacion: number | null = null;
  idUsuario: number = 0;
  tipo: string = '';
  mensaje: string = '';
  fecha: string | null = null;
  leida: boolean = false;
  idEvento: number | null = null;
}
