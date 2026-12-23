import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Loginservice } from '../../services/loginservice';
import { Mascotacomponent } from '../mascotacomponent/mascotacomponent';

// Las dos contraseñas deben coincidir
function coinciden(grupo: AbstractControl): ValidationErrors | null {
  const a = grupo.get('password')?.value;
  const b = grupo.get('confirmar')?.value;
  return a && b && a !== b ? { noCoinciden: true } : null;
}

// Crear cuenta (como en Eco): la chica nueva se registra sola.
// Su cuenta queda inactiva hasta que el administrativo la active en "Chicas".
@Component({
  selector: 'app-registrocomponent',
  imports: [Mascotacomponent, ReactiveFormsModule, RouterLink, MatIconModule],
  templateUrl: './registrocomponent.html',
  // Mismo diseño que el login (mockup de acceso)
  styleUrl: './registrocomponent.css',
})
export class Registrocomponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Loginservice);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly form = this.fb.nonNullable.group({
    apodo: ['', [Validators.required, Validators.maxLength(30)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50), Validators.pattern(/^[A-Za-z0-9._-]+$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmar: ['', Validators.required],
  }, { validators: coinciden });

  constructor() {
    // Si viene de "Solicitar cuenta" en la landing, ya trae su nombre y correo
    // (por el estado de la navegación, no en la dirección)
    const st = (typeof history !== 'undefined' ? history.state : null) as { nombre?: string; correo?: string } | null;
    if (st?.nombre || st?.correo) {
      const primer = (st.nombre ?? '').trim().split(/\s+/)[0] ?? '';
      this.form.patchValue({ apodo: primer.slice(0, 30), email: (st.correo ?? '').slice(0, 120) });
    }
  }

  readonly ocultarClave = signal(true);
  errorMessage = '';
  submitting = false;
  creada = false; // ya se creó: se muestra el mensaje de espera
  despertando = false;
  private aviso: ReturnType<typeof setTimeout> | null = null;

  mal(campo: 'apodo' | 'username' | 'email' | 'password'): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }

  alternarClave(): void {
    this.ocultarClave.update((valor) => !valor);
  }

  registrar(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage = '';
    this.submitting = true;
    this.aviso = setTimeout(() => { this.despertando = true; this.cdr.detectChanges(); }, 5000);
    const v = this.form.getRawValue();

    this.auth.registrar({ apodo: v.apodo.trim(), username: v.username.trim(), email: v.email.trim(), password: v.password }).subscribe({
      next: () => {
        this.terminarEspera();
        this.creada = true;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.terminarEspera();
        const msg: string = err.error?.message ?? '';
        // El backend avisa si el usuario o el email ya existen: se muestra en su campo
        if (msg.toLowerCase().includes('username')) {
          this.form.controls.username.setErrors({ yaExiste: true });
        } else if (msg.toLowerCase().includes('email')) {
          this.form.controls.email.setErrors({ yaExiste: true });
        } else {
          this.errorMessage = err.status === 0
            ? 'No hay conexión con el servidor. Inténtalo de nuevo en unos segundos.'
            : (msg || 'No se pudo crear tu cuenta. Inténtalo nuevamente.');
        }
        this.cdr.detectChanges();
      },
    });
  }

  private terminarEspera(): void {
    this.submitting = false;
    this.despertando = false;
    if (this.aviso) clearTimeout(this.aviso);
  }
}
