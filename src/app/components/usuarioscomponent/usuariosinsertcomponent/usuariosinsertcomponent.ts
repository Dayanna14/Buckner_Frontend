import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { UsersInsertDTO } from '../../../models/UsersInsertDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-usuariosinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './usuariosinsertcomponent.html',
  styleUrl: './usuariosinsertcomponent.css',
})
export class Usuariosinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  opcionesRoles: string[] = ['USUARIA', 'DELEGADA', 'ADMIN'];
  verClave = false;

  constructor(
    private fb: FormBuilder,
    private xS: Usersservice,
    private loginService: Loginservice,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      apodo: ['', [Validators.required, Validators.maxLength(30)]],
      username: ['', [Validators.required, Validators.maxLength(50)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      fechaIngreso: [this.hoy(), [Validators.required]],
      roles: [['USUARIA'], [Validators.required]],
      induccionCompleta: [false],
      fechaInduccion: [''],
      aceptaNotificaciones: [true],
      aceptaCorreo: [false],
      enabled: [true],
    });

  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  // Fecha de hoy en Lima, como "AAAA-MM-DD" (toISOString usa la hora de Londres)
  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  registrar(): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      this.notificar('Completa los campos obligatorios', 'advertencia');
      return;
    }
    const v = this.form.value;
    const dto: UsersInsertDTO = {
      id: null,
      apodo: v.apodo ?? '',
      username: v.username ?? '',
      password: v.password ?? '',
      email: v.email ?? '',
      fechaIngreso: v.fechaIngreso ?? '',
      roles: v.roles,
      induccionCompleta: !!v.induccionCompleta,
      fechaInduccion: v.fechaInduccion || null,
      aceptaNotificaciones: !!v.aceptaNotificaciones,
      aceptaCorreo: !!v.aceptaCorreo,
      enabled: !!v.enabled,
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Chica registrada correctamente', 'exito');
        this.router.navigate(['/chicas/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
