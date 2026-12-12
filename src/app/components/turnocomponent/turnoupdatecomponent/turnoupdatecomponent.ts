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
import { TurnoInsertDTO } from '../../../models/TurnoInsertDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { Turnoservice } from '../../../services/turnoservice';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { ZonaListDTO } from '../../../models/ZonaListDTO';
import { Zonaservice } from '../../../services/zonaservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-turnoupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './turnoupdatecomponent.html',
  styleUrl: './turnoupdatecomponent.css',
})
export class Turnoupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  noEncontrado: boolean = false;
  opcionesTipo: string[] = ['ZONA', 'COCINA', 'BASURA', 'COMPRAS', 'DELEGADA'];
  listaUsuarias: UsersListDTO[] = [];
  listaZona: ZonaListDTO[] = [];
  original: TurnoListDTO | null = null; // se conserva lo que no se edita aquí

  constructor(
    private fb: FormBuilder,
    private xS: Turnoservice,
    private uS: Usersservice,
    private zonaS: Zonaservice,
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
      usuarioId: ['', [Validators.required]],
      tipo: ['ZONA', [Validators.required]],
      zonaIdZona: [''],
      fechaInicio: [this.hoy(), [Validators.required]],
      fechaFin: [this.hoy(), [Validators.required]],
      cumplido: [false],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.id) {
      this.noEncontrado = true;
      return;
    }
    this.buscarPorId();
    this.uS.listarActivas().subscribe({
      next: data => { this.listaUsuarias = data; this.cdr.detectChanges(); },
    });
    this.zonaS.listarActivas().subscribe({
      next: data => { this.listaZona = data; this.cdr.detectChanges(); },
    });
  }

  buscarPorId(): void {
    this.xS.listId(this.id).subscribe({
      next: (data: TurnoListDTO) => {
        this.original = data;
        this.form.patchValue({
          usuarioId: data.usuarioId,
          tipo: data.tipo,
          zonaIdZona: data.zonaIdZona,
          fechaInicio: data.fechaInicio,
          fechaFin: data.fechaFin,
          cumplido: data.cumplido,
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
    const dto: TurnoInsertDTO = {
      idTurno: this.id,
      usuarioId: Number(v.usuarioId),
      tipo: v.tipo ?? '',
      zonaIdZona: v.zonaIdZona ? Number(v.zonaIdZona) : null,
      fechaInicio: v.fechaInicio ?? '',
      fechaFin: v.fechaFin ?? '',
      cumplido: !!v.cumplido,
    };
    this.guardando = true;
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Turno actualizado correctamente', 'exito');
        this.router.navigate(['/limpieza/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
