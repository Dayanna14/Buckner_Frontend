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
import { PlatoInsertDTO } from '../../../models/PlatoInsertDTO';
import { PlatoListDTO } from '../../../models/PlatoListDTO';
import { Platoservice } from '../../../services/platoservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-platoupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './platoupdatecomponent.html',
  styleUrl: './platoupdatecomponent.css',
})
export class Platoupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  noEncontrado: boolean = false;
  opcionesTipoProteina: string[] = ['POLLO', 'CARNE', 'PESCADO', 'CERDO', 'HUEVO', 'MENESTRA', 'VEGETARIANO'];
  original: PlatoListDTO | null = null; // se conserva lo que no se edita aquí

  constructor(
    private fb: FormBuilder,
    private xS: Platoservice,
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
      nombre: ['', [Validators.required, Validators.maxLength(80)]],
      tipoProteina: ['', [Validators.required]],
      activo: [true],
      sugeridoPorIa: [false],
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
      next: (data: PlatoListDTO) => {
        this.original = data;
        this.form.patchValue({
          nombre: data.nombre,
          tipoProteina: data.tipoProteina,
          activo: data.activo,
          sugeridoPorIa: data.sugeridoPorIa,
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
    const dto: PlatoInsertDTO = {
      idPlato: this.id,
      nombre: v.nombre ?? '',
      tipoProteina: v.tipoProteina ?? '',
      activo: !!v.activo,
      sugeridoPorIa: !!v.sugeridoPorIa,
    };
    this.guardando = true;
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Plato actualizado correctamente', 'exito');
        this.router.navigate(['/platos/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
