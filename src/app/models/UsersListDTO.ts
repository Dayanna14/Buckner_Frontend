export class UsersListDTO {
  id: number = 0;
  username: string = '';
  enabled: boolean = true;
  apodo: string = '';
  email: string = '';
  fechaIngreso: string = ''; // "AAAA-MM-DD"
  aceptaNotificaciones: boolean = true;
  aceptaCorreo: boolean = false;
  induccionCompleta: boolean = false;
  fechaInduccion: string | null = null; // "AAAA-MM-DD"
  roles: string[] = [];
}
