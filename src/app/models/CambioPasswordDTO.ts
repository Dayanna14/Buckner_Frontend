// Igual que CambioPasswordDTO del backend (PUT /api/users/mi-contrasena y /{id}/restablecer-contrasena)
export class CambioPasswordDTO {
  passwordActual: string | null = null; // solo cuando la chica cambia la suya
  passwordNueva: string = '';
}
