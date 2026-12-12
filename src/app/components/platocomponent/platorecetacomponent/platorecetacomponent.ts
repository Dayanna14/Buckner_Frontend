import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { IngredientePlatoInsertDTO } from '../../../models/IngredientePlatoInsertDTO';
import { IngredientePlatoListDTO } from '../../../models/IngredientePlatoListDTO';
import { PlatoListDTO } from '../../../models/PlatoListDTO';
import { Ingredienteplatoservice } from '../../../services/ingredienteplatoservice';
import { Platoservice } from '../../../services/platoservice';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { Productoservice } from '../../../services/productoservice';
import { Loginservice } from '../../../services/loginservice';

// Receta de plato: se ve la lista y se agrega abajo
@Component({
  selector: 'app-platorecetacomponent',
  imports: [ReactiveFormsModule, RouterLink, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule, MatSelectModule],
  templateUrl: './platorecetacomponent.html',
  styleUrl: './platorecetacomponent.css',
})
export class Platorecetacomponent implements OnInit {
  id: number = 0;
  padre: PlatoListDTO | null = null;
  dataSource: IngredientePlatoListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4'];
  form!: FormGroup;
  guardando: boolean = false;

  listaProducto: ProductoListDTO[] = [];

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;

  constructor(
    private fb: FormBuilder,
    private xS: Ingredienteplatoservice,
    private pS: Platoservice,
    private productoS: Productoservice,
    private loginService: Loginservice,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      productoIdProducto: ['', [Validators.required]],
      cantidadPorPersona: [null, [Validators.required, Validators.min(0)]],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.pS.listId(this.id).subscribe({
      next: data => { this.padre = data; this.cdr.detectChanges(); },
    });
    this.listar();
    this.productoS.list().subscribe({
      next: data => { this.listaProducto = data; this.cdr.detectChanges(); },
    });
  }

  listar(): void {
    this.xS.recetaDePlato(this.id).subscribe({
      next: data => { this.dataSource = data; this.cdr.detectChanges(); },
      error: () => this.notificar('No se pudo cargar la lista', 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  agregar(formDir: FormGroupDirective): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const dto: IngredientePlatoInsertDTO = {
      idIngrediente: 0,
      platoIdPlato: this.id,
      productoIdProducto: Number(v.productoIdProducto),
      cantidadPorPersona: Number(v.cantidadPorPersona ?? 0),
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.notificar('Agregado correctamente', 'exito');
        formDir.resetForm({ productoIdProducto: '', cantidadPorPersona: null });
        this.listar();
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo agregar', 'error');
      },
    });
  }

  eliminar(obj: IngredientePlatoListDTO): void {
    this.dialog.open(this.dialogEliminar, { data: obj, width: '440px' })
      .afterClosed()
      .subscribe(confirmado => {
        if (confirmado) {
          this.xS.delete(obj.idIngrediente).subscribe({
            next: () => { this.notificar('Se eliminó correctamente', 'exito'); this.listar(); },
            error: err => this.notificar(err?.error?.message ?? 'No se pudo eliminar', 'error'),
          });
        }
      });
  }
}
