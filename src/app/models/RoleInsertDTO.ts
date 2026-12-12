export class RoleInsertDTO {
  id: number | null = null;
  rol: string = ''; // ADMIN, DELEGADA o USUARIA
  userId: number = 0;
}
