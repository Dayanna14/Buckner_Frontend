import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { ProductoInsertDTO } from '../../../models/ProductoInsertDTO';
import { Productoservice } from '../../../services/productoservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-productoinsertcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule],
  templateUrl: './productoinsertcomponent.html',
  styleUrl: './productoinsertcomponent.css',
})
export class Productoinsertcomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  opcionesCategoria: string[] = ['Carnes', 'Abarrotes', 'Verduras', 'Limpieza', 'Otros'];
  opcionesUnidad: string[] = ['kg', 'unidad', 'litro', 'paquete', 'bolsa'];

  constructor(
    private fb: FormBuilder,
    private xS: Productoservice,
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
      nombre: ['', [Validators.required, Validators.maxLength(60)]],
      categoria: ['', [Validators.required]],
      unidad: ['', [Validators.required]],
      codigoBarras: ['', [Validators.maxLength(20)]],
      stockEstimado: [null, [Validators.min(0)]],
      consumoDiario: [null, [Validators.min(0)]],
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
    const dto: ProductoInsertDTO = {
      idProducto: 0,
      nombre: v.nombre ?? '',
      categoria: v.categoria ?? '',
      unidad: v.unidad ?? '',
      codigoBarras: v.codigoBarras || null,
      stockEstimado: Number(v.stockEstimado ?? 0),
      consumoDiario: Number(v.consumoDiario ?? 0),
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.notificar('Producto registrado correctamente', 'exito');
        this.router.navigate(['/despensa/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo registrar', 'error');
      },
    });
  }
}
