export class NotificacionListDTO {
  idNotificacion: number = 0;
  idUsuario: number = 0;
  apodoUsuario: string = '';
  tipo: string = '';
  mensaje: string = '';
  fecha: string = '';
  leida: boolean = false;
  idEvento: number | null = null;
}
