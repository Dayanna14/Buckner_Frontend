import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Loginservice } from '../../services/loginservice';
import { Bienvenidacomponent } from '../bienvenidacomponent/bienvenidacomponent';

@Component({
  selector: 'app-logincomponent',
  imports: [ReactiveFormsModule, RouterLink, Bienvenidacomponent, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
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
  // En computadora, a la izquierda va la bienvenida animada
  readonly esCompu = window.matchMedia('(min-width: 900px)').matches;
  // Llegó aquí porque su sesión venció (lo manda el interceptor)
  readonly sesionExpirada = this.route.snapshot.queryParamMap.has('expirada');
  errorMessage = '';
  submitting = false;
  // Render duerme el backend gratis: si tarda, avisamos que está despertando
  despertando = false;
  verOlvide = false;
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
    this.submitting = true;
    this.despertando = false;
    this.aviso = setTimeout(() => { this.despertando = true; this.cdr.detectChanges(); }, 5000);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.terminarEspera();
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination =
          returnUrl?.startsWith('/') && !returnUrl.startsWith('//') && returnUrl !== '/'
            ? returnUrl
            : '/inicio';
        void this.router.navigateByUrl(destination);
      },
      error: (err: HttpErrorResponse) => {
        this.terminarEspera();
        this.errorMessage =
          err.status === 0
            ? 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'
            : (err.error?.message?.includes('activa') ? err.error.message : 'Usuario o contraseña incorrectos.');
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
