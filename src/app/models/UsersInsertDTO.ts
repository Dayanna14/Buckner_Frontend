export class UsersInsertDTO {
  id: number | null = null;
  username: string = '';
  password: string = ''; // al modificar, vacía = se mantiene la actual
  enabled: boolean = true;
  apodo: string = '';
  email: string = '';
  fechaIngreso: string = ''; // "AAAA-MM-DD"
  fechaEgreso?: string | null = null;
  aceptaNotificaciones: boolean = true;
  aceptaCorreo: boolean = false;
  induccionCompleta: boolean = false;
  fechaInduccion: string | null = null; // "AAAA-MM-DD"
  roles: string[] = []; // ADMIN, DELEGADA, USUARIA
}
