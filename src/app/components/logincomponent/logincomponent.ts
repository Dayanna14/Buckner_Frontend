import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Loginservice } from '../../services/loginservice';
import { Mascotacomponent } from '../mascotacomponent/mascotacomponent';

@Component({
  selector: 'app-logincomponent',
  imports: [Mascotacomponent, ReactiveFormsModule, MatIconModule, RouterLink],
  templateUrl: './logincomponent.html',
  styleUrl: './logincomponent.css',
})
export class Logincomponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Loginservice);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly ocultarClave = signal(true);
  // Llegó aquí porque su sesión venció (lo manda el interceptor)
  readonly sesionExpirada = this.route.snapshot.queryParamMap.has('expirada');
  errorMessage = '';
  credencialesMal = false;
  submitting = false;
  // Render duerme el backend gratis: si tarda, avisamos que está despertando
  despertando = false;
  private aviso: ReturnType<typeof setTimeout> | null = null;

  alternarClave(): void {
    this.ocultarClave.update((valor) => !valor);
  }

  submit(): void {
    if (this.form.invalid || this.submitting) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.credencialesMal = false;
    this.submitting = true;
    this.despertando = false;
    this.aviso = setTimeout(() => { this.despertando = true; this.cdr.detectChanges(); }, 5000);

    // Al copiar y pegar suelen colarse espacios al inicio o al final: el usuario nunca los lleva
    const datos = this.form.getRawValue();
    this.auth.login({ ...datos, username: datos.username.trim() }).subscribe({
      next: () => {
        this.terminarEspera();
        if (this.auth.debeCambiarPassword()) {
          void this.router.navigate(['/mi-contrasena']);
          return;
        }
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination =
          returnUrl?.startsWith('/') && !returnUrl.startsWith('//') && returnUrl !== '/'
            ? returnUrl
            : '/inicio';
        void this.router.navigateByUrl(destination);
      },
      error: (err: HttpErrorResponse) => {
        this.terminarEspera();
        const msg: string = err.error?.message ?? '';
        if (err.status === 0) {
          this.errorMessage = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
        } else if (msg.includes('activa')) {
          this.errorMessage = msg;
        } else {
          this.errorMessage = 'Usuario o contraseña incorrectos.';
          this.credencialesMal = true;
        }
        this.cdr.detectChanges();
      },
    });
  }

  private terminarEspera(): void {
    this.submitting = false;
    this.despertando = false;
    if (this.aviso) clearTimeout(this.aviso);
    this.cdr.detectChanges();
  }
}
