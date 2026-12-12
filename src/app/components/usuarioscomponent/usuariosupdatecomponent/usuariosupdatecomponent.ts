import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { UsersInsertDTO } from '../../../models/UsersInsertDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-usuariosupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './usuariosupdatecomponent.html',
  styleUrl: './usuariosupdatecomponent.css',
})
export class Usuariosupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  noEncontrado: boolean = false;
  opcionesRoles: string[] = ['USUARIA', 'DELEGADA', 'ADMIN'];
  verClave = false;
  original: UsersListDTO | null = null; // se conserva lo que no se edita aquí

  constructor(
    private fb: FormBuilder,
    private xS: Usersservice,
    private loginService: Loginservice,
    private router: Router,
    private route: ActivatedRoute,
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
      password: ['', [Validators.minLength(6), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      fechaIngreso: [this.hoy(), [Validators.required]],
      roles: [['USUARIA'], [Validators.required]],
      induccionCompleta: [false],
      fechaInduccion: [''],
      aceptaNotificaciones: [true],
      aceptaCorreo: [false],
      enabled: [true],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.id) {
      this.noEncontrado = true;
      return;
    }
    this.buscarPorId();

  }

  buscarPorId(): void {
    this.xS.listId(this.id).subscribe({
      next: (data: UsersListDTO) => {
        this.original = data;
        this.form.patchValue({
          apodo: data.apodo,
          username: data.username,
          password: '',
          email: data.email,
          fechaIngreso: data.fechaIngreso,
          roles: data.roles,
          induccionCompleta: data.induccionCompleta,
          fechaInduccion: data.fechaInduccion,
          aceptaNotificaciones: data.aceptaNotificaciones,
          aceptaCorreo: data.aceptaCorreo,
          enabled: data.enabled,
        });
        this.cdr.detectChanges();
      },
      error: () => {
        this.noEncontrado = true;
        this.cdr.detectChanges();
      },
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

  actualizar(): void {
    if (this.form.invalid || this.guardando || !this.original) {
      this.form.markAllAsTouched();
      this.notificar('Completa los campos obligatorios', 'advertencia');
      return;
    }
    const v = this.form.value;
    const dto: UsersInsertDTO = {
      id: this.id,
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
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Chica actualizada correctamente', 'exito');
        this.router.navigate(['/chicas/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
