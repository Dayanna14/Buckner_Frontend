import { FRECUENCIA_ACTIVIDAD } from '../usuarioscomponent/usuarias-util';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of, switchMap, catchError } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { Avisoscelularcomponent } from '../avisoscelularcomponent/avisoscelularcomponent';
import { Cumpleanoseditorcomponent } from '../cumpleanoscomponent/cumpleanoseditorcomponent/cumpleanoseditorcomponent';
import { Menucomponent } from '../menucomponent/menucomponent';
import { Usersservice } from '../../services/usersservice';
import { Roleservice } from '../../services/roleservice';
import { Perfilservice } from '../../services/perfilservice';
import { Ui } from '../../services/uiservice';
import { Loginservice } from '../../services/loginservice';
import { UsersListDTO } from '../../models/UsersListDTO';
import { RestriccionAlimentariaDTO } from '../../models/RestriccionAlimentariaDTO';
import { ParticipacionActividadDTO } from '../../models/ParticipacionActividadDTO';

// Mi perfil (mockup 02_usuaria_12_perfil): datos, restricciones, actividades y preferencias.
// Las preferencias se guardan con PUT /api/users/mis-preferencias; lo demás lo registra el administrativo.
@Component({
  selector: 'app-miperfilcomponent',
  imports: [Avisoscelularcomponent, Cumpleanoseditorcomponent, DatePipe, RouterLink, MatIconModule, MatSnackBarModule, Menucomponent],
  templateUrl: './miperfilcomponent.html',
  styleUrl: './miperfilcomponent.css',
})
export class Miperfilcomponent implements OnInit {
  yo: UsersListDTO | null = null;
  roles: string[] = [];
  restricciones: RestriccionAlimentariaDTO[] = [];
  actividades: ParticipacionActividadDTO[] = [];
  cargando = true;
  error = '';
  guardando: 'aceptaNotificaciones' | 'aceptaCorreo' | null = null;
  readonly esAdmin: boolean;

  constructor(
    private uS: Usersservice,
    private rS: Roleservice,
    private pS: Perfilservice,
    auth: Loginservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
    public ui: Ui,
  ) {
    this.esAdmin = auth.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.uS.yo().pipe(
      switchMap(u => forkJoin({
        u: of(u),
        roles: this.rS.listarPorUsuario(u.id).pipe(catchError(() => of([]))),
        restricciones: this.pS.restricciones(u.id).pipe(catchError(() => of([]))),
        actividades: this.pS.actividades(u.id).pipe(catchError(() => of([]))),
      })),
    ).subscribe({
      next: ({ u, roles, restricciones, actividades }) => {
        this.yo = u;
        this.roles = roles.map(r => r.rol);
        this.restricciones = restricciones;
        this.actividades = actividades;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudo cargar tu perfil. Revisa tu conexión e inténtalo otra vez.';
        this.cdr.detectChanges();
      },
    });
  }

  iniciales(nombre: string | undefined): string {
    return (nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
  }

  // Oculta parte del correo, como en el mockup: d•••@gmail.com
  correo(email: string | undefined): string {
    if (!email || !email.includes('@')) return email || '—';
    const [nombre, dominio] = email.split('@');
    return `${nombre[0]}•••@${dominio}`;
  }

  rolTexto(rol: string): string {
    return rol === 'ADMIN' ? 'ADMINISTRATIVO' : rol;
  }

  frecuencia(tipo: string) {
    return FRECUENCIA_ACTIVIDAD[(tipo ?? '').toUpperCase()] ?? null;
  }

  actividadTexto(tipo: string): string {
    const t = (tipo ?? '').toLowerCase().replace(/_/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // Cambia una preferencia y la guarda en el backend. Si falla, el interruptor vuelve a como estaba.
  cambiar(campo: 'aceptaNotificaciones' | 'aceptaCorreo'): void {
    if (!this.yo || this.guardando) return;
    const antes = this.yo[campo];
    this.yo[campo] = !antes;
    this.guardando = campo;
    this.uS.cambiarMisPreferencias({ aceptaNotificaciones: this.yo.aceptaNotificaciones, aceptaCorreo: this.yo.aceptaCorreo }).subscribe({
      next: u => {
        if (this.yo) { this.yo.aceptaNotificaciones = u.aceptaNotificaciones; this.yo.aceptaCorreo = u.aceptaCorreo; }
        this.guardando = null;
        this.notificar(campo === 'aceptaCorreo'
          ? (u.aceptaCorreo ? 'Recibirás correos importantes' : 'Ya no recibirás correos')
          : (u.aceptaNotificaciones ? 'Notificaciones activadas' : 'Notificaciones desactivadas'), 'exito');
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        if (this.yo) this.yo[campo] = antes;
        this.guardando = null;
        this.notificar(err.status === 0 ? 'No hay conexión con el servidor.' : (err.error?.message ?? 'No se pudo guardar tu preferencia.'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  private notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 3500, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
