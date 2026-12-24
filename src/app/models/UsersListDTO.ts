export class UsersListDTO {
  id: number = 0;
  username: string = '';
  enabled: boolean = true;
  apodo: string = '';
  email: string = '';
  fechaIngreso: string = ''; // "AAAA-MM-DD"
  fechaEgreso: string | null = null;
  aceptaNotificaciones: boolean = true;
  aceptaCorreo: boolean = false;
  induccionCompleta: boolean = false;
  fechaInduccion: string | null = null; // "AAAA-MM-DD"
  cumpleanos?: string | null = null; // "MM-DD", sin año
  roles: string[] = [];
}
