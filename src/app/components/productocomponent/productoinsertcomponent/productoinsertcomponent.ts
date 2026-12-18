import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Escanercomponent } from '../../escanercomponent/escanercomponent';
import { Openfoodfactsservice, ProductoOFF } from '../../../services/openfoodfactsservice';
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
  buscandoOFF: boolean = false;
  encontrado: ProductoOFF | null = null;
  sinResultado: boolean = false;
  opcionesCategoria: string[] = ['Carnes', 'Abarrotes', 'Verduras', 'Limpieza', 'Otros'];
  opcionesUnidad: string[] = ['kg', 'unidad', 'litro', 'paquete', 'bolsa'];

  constructor(
    private fb: FormBuilder,
    private xS: Productoservice,
    private loginService: Loginservice,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private offS: Openfoodfactsservice,
    private dialog: MatDialog,
    private route: ActivatedRoute,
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

    // Si llega desde «📷 Escanear» con un código, se busca solo
    const codigo = this.route.snapshot.queryParamMap.get('codigo');
    if (codigo) {
      this.form.patchValue({ codigoBarras: codigo });
      this.buscarOFF();
    }
  }

  // Abre la cámara y, al leer el código, lo busca en Open Food Facts
  escanear(): void {
    this.dialog.open(Escanercomponent, { panelClass: 'rb-dialogo' }).afterClosed().subscribe((codigo?: string) => {
      if (!codigo) return;
      this.form.patchValue({ codigoBarras: codigo });
      this.buscarOFF();
    });
  }

  // Open Food Facts: con el código trae el nombre, la marca y la foto
  buscarOFF(): void {
    const codigo = (this.form.value.codigoBarras ?? '').trim();
    if (!codigo || this.buscandoOFF) return;
    this.buscandoOFF = true;
    this.sinResultado = false;
    this.offS.buscar(codigo).subscribe((p) => {
      this.buscandoOFF = false;
      this.encontrado = p;
      this.sinResultado = !p;
      if (p) {
        const nombre = p.marca && !p.nombre.toLowerCase().includes(p.marca.toLowerCase()) ? `${p.nombre} ${p.marca}` : p.nombre;
        this.form.patchValue({ nombre: nombre.slice(0, 60), categoria: this.form.value.categoria || p.categoria });
        this.notificar('Encontramos el producto en Open Food Facts ✦', 'exito');
      }
      this.cdr.detectChanges();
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
