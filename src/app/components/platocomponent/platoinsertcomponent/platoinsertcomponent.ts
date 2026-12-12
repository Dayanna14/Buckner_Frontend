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
import { PlatoInsertDTO } from '../../../models/PlatoInsertDTO';
import { Platoservice } from '../../../services/platoservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-platoinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './platoinsertcomponent.html',
  styleUrl: './platoinsertcomponent.css',
})
export class Platoinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  opcionesTipoProteina: string[] = ['POLLO', 'CARNE', 'PESCADO', 'CERDO', 'HUEVO', 'MENESTRA', 'VEGETARIANO'];

  constructor(
    private fb: FormBuilder,
    private xS: Platoservice,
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
      nombre: ['', [Validators.required, Validators.maxLength(80)]],
      tipoProteina: ['', [Validators.required]],
      activo: [true],
      sugeridoPorIa: [false],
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
    const dto: PlatoInsertDTO = {
      idPlato: 0,
      nombre: v.nombre ?? '',
      tipoProteina: v.tipoProteina ?? '',
      activo: !!v.activo,
      sugeridoPorIa: !!v.sugeridoPorIa,
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Plato registrado correctamente', 'exito');
        this.router.navigate(['/platos/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
