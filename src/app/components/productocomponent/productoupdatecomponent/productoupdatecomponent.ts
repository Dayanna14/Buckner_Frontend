import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { ProductoInsertDTO } from '../../../models/ProductoInsertDTO';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { Productoservice } from '../../../services/productoservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-productoupdatecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatSnackBarModule, MatSelectModule],
  templateUrl: './productoupdatecomponent.html',
  styleUrl: './productoupdatecomponent.css',
})
export class Productoupdatecomponent implements OnInit {
  form!: FormGroup;
  guardando: boolean = false;
  id: number = 0;
  noEncontrado: boolean = false;
  opcionesCategoria: string[] = ['Carnes', 'Abarrotes', 'Verduras', 'Limpieza', 'Otros'];
  opcionesUnidad: string[] = ['kg', 'unidad', 'litro', 'paquete', 'bolsa'];
  original: ProductoListDTO | null = null; // se conserva lo que no se edita aquí

  constructor(
    private fb: FormBuilder,
    private xS: Productoservice,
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
      nombre: ['', [Validators.required, Validators.maxLength(60)]],
      categoria: ['', [Validators.required]],
      unidad: ['', [Validators.required]],
      codigoBarras: ['', [Validators.maxLength(20)]],
      stockEstimado: [null, [Validators.min(0)]],
      consumoDiario: [null, [Validators.min(0)]],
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
      next: (data: ProductoListDTO) => {
        this.original = data;
        this.form.patchValue({
          nombre: data.nombre,
          categoria: data.categoria,
          unidad: data.unidad,
          codigoBarras: data.codigoBarras,
          stockEstimado: data.stockEstimado,
          consumoDiario: data.consumoDiario,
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
    const dto: ProductoInsertDTO = {
      idProducto: this.id,
      nombre: v.nombre ?? '',
      categoria: v.categoria ?? '',
      unidad: v.unidad ?? '',
      codigoBarras: v.codigoBarras || null,
      stockEstimado: Number(v.stockEstimado ?? 0),
      consumoDiario: Number(v.consumoDiario ?? 0),
    };
    this.guardando = true;
    this.xS.update(dto).subscribe({
      next: () => {
        this.notificar('Producto actualizado correctamente', 'exito');
        this.router.navigate(['/despensa/listar']);
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo guardar los cambios', 'error');
      },
    });
  }
}
