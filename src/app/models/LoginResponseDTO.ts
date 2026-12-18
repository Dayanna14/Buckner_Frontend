export class LoginResponseDTO {
    token: string = ''
    username: string = ''
    roles: string[] = []
    // true cuando la asistenta le puso una contraseña temporal: debe cambiarla al entrar
    debeCambiarPassword: boolean = false
}
