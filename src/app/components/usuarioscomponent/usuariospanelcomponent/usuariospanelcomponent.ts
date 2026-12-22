import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { UsersInsertDTO } from '../../../models/UsersInsertDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { conRoles } from '../usuarias-util';
import { Turnoservice } from '../../../services/turnoservice';

interface Chica {
  u: UsersListDTO;
  zona: string | null; // su zona esta semana
  alDia: number; // % de turnos cumplidos
}

// Chicas de la asistenta (igual al Figma). La tabla del CRUD sigue en /chicas/listar.
@Component({
  selector: 'app-usuariospanelcomponent',
  imports: [DatePipe, RouterLink, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './usuariospanelcomponent.html',
  styleUrl: './usuariospanelcomponent.css',
})
export class Usuariospanelcomponent implements OnInit {
  cargando: boolean = true;
  chicas: Chica[] = [];
  abierta: number | null = null; // la tarjeta que muestra más datos
  guardando: boolean = false;
  form: FormGroup;

  constructor(
    private uS: Usersservice,
    private roS: Roleservice,
    private tS: Turnoservice,
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {
    this.form = this.fb.group({
      apodo: ['', [Validators.required, Validators.maxLength(30)]],
      username: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]],
      rol: ['USUARIA', [Validators.required]],
      fechaIngreso: [this.iso(new Date()), [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const hoy = this.iso(new Date());
    forkJoin({ us: this.uS.list(), roles: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))), turnos: this.tS.list() }).subscribe({
      next: ({ us, roles, turnos }) => {
        const usuarios = conRoles(us, roles);
        this.chicas = usuarios
          .filter((u) => u.roles.includes('USUARIA') || u.roles.includes('DELEGADA'))
          .map((u) => {
            const suyos = turnos.filter((t: TurnoListDTO) => t.usuarioId === u.id && t.fechaInicio <= hoy);
            const zona = suyos.find((t) => t.tipo === 'ZONA' && t.fechaFin >= hoy)?.zonaNombre ?? null;
            const alDia = suyos.length ? Math.round((suyos.filter((t) => t.cumplido).length * 100) / suyos.length) : 100;
            return { u, zona, alDia };
          });
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar a las chicas', 'error');
      },
    });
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
      apodo: v.apodo,
      username: v.username,
      password: v.password,
      email: v.email,
      fechaIngreso: v.fechaIngreso,
      roles: v.rol === 'DELEGADA' ? ['USUARIA', 'DELEGADA'] : ['USUARIA'],
      induccionCompleta: false,
      fechaInduccion: null,
      aceptaNotificaciones: true,
      aceptaCorreo: false,
      enabled: true,
    };
    this.guardando = true;
    this.uS.insert(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.notificar(`${dto.apodo} ya está registrada ✦`, 'exito');
        this.form.reset({ rol: 'USUARIA', fechaIngreso: this.iso(new Date()) });
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }

  rol(u: UsersListDTO): string {
    return u.roles.includes('DELEGADA') ? 'Delegada 👑' : 'Usuaria';
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
