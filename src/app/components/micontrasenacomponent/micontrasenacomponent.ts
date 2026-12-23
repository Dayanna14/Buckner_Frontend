import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Loginservice } from '../../services/loginservice';
import { Mascotacomponent } from '../mascotacomponent/mascotacomponent';

// Mismas reglas que el backend (CambioPasswordDTO y UsersController.cambiarMiPassword)
function reglas(grupo: AbstractControl): ValidationErrors | null {
  const actual = grupo.get('passwordActual')?.value ?? '';
  const nueva = grupo.get('passwordNueva')?.value ?? '';
  const confirmar = grupo.get('confirmar')?.value ?? '';
  const usuario = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('username') : '') ?? '';
  const errores: ValidationErrors = {};
  if (nueva && confirmar && nueva !== confirmar) errores['noCoinciden'] = true;
  if (nueva && actual && nueva === actual) errores['igualActual'] = true;
  if (nueva && usuario && nueva.toLowerCase() === usuario.toLowerCase()) errores['igualUsuario'] = true;
  return Object.keys(errores).length ? errores : null;
}

// Cambiar mi contraseña. También aparece sola cuando la asistenta puso una contraseña temporal.
@Component({
  selector: 'app-micontrasenacomponent',
  imports: [Mascotacomponent, ReactiveFormsModule, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './micontrasenacomponent.html',
  styleUrl: './micontrasenacomponent.css',
})
export class Micontrasenacomponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Loginservice);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);

  // Entró con una contraseña temporal: no puede ir a otra pantalla hasta cambiarla
  readonly temporal = this.auth.debeCambiarPassword();
  readonly ocultarClave = signal(true);

  readonly form = this.fb.nonNullable.group({
    passwordActual: ['', Validators.required],
    passwordNueva: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmar: ['', Validators.required],
  }, { validators: reglas });

  errorMessage = '';
  submitting = false;
  listo = false;
  private readonly usuario = (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('username') : '') ?? '';

  mal(campo: 'passwordActual' | 'passwordNueva'): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  // Reglas que se van marcando mientras escribe (las mismas del backend)
  reglaLargo(): boolean { const n = this.form.controls.passwordNueva.value.length; return n >= 8 && n <= 72; }
  reglaDistinta(): boolean { const v = this.form.getRawValue(); return !!v.passwordNueva && v.passwordNueva !== v.passwordActual; }
  reglaUsuario(): boolean { const n = this.form.controls.passwordNueva.value; return !!n && n.toLowerCase() !== this.usuario.toLowerCase(); }
  reglaCoinciden(): boolean { const v = this.form.getRawValue(); return !!v.confirmar && v.confirmar === v.passwordNueva; }

  // Fuerza: largo, mayúsculas y minúsculas, números, símbolos
  fuerza(): number {
    const n = this.form.controls.passwordNueva.value;
    let f = 0;
    if (n.length >= 8) f++;
    if (/[a-z]/.test(n) && /[A-Z]/.test(n)) f++;
    if (/\d/.test(n)) f++;
    if (/[^A-Za-z0-9]/.test(n) || n.length >= 14) f++;
    return f;
  }
  textoFuerza(): string {
    return ['Muy débil', 'Débil', 'Regular', 'Buena contraseña', 'Muy segura'][this.fuerza()];
  }

  irInicio(): void {
    void this.router.navigate(['/inicio']);
  }

  alternarClave(): void {
    this.ocultarClave.update((v) => !v);
  }

  guardar(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage = '';
    this.submitting = true;
    const v = this.form.getRawValue();

    this.auth.cambiarMiPassword({ passwordActual: v.passwordActual, passwordNueva: v.passwordNueva }).subscribe({
      next: () => {
        this.submitting = false;
        this.listo = true;
        this.snackBar.open('Tu contraseña se cambió correctamente', 'Cerrar', {
          duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-exito'],
        });
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.submitting = false;
        const msg: string = err.error?.message ?? '';
        if (msg.toLowerCase().includes('actual no es correcta')) {
          this.form.controls.passwordActual.setErrors({ incorrecta: true });
        } else {
          this.errorMessage = err.status === 0
            ? 'No hay conexión con el servidor. Inténtalo de nuevo.'
            : (msg || 'No se pudo cambiar la contraseña.');
        }
        this.cdr.detectChanges();
      },
    });
  }

  salir(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
