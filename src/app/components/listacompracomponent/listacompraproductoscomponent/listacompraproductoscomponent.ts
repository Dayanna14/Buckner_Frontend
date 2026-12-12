import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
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
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { Productoservice } from '../../../services/productoservice';
import { Loginservice } from '../../../services/loginservice';

// Productos de la lista de lista de compras: se ve la lista y se agrega abajo
@Component({
  selector: 'app-listacompraproductoscomponent',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule, MatSelectModule],
  templateUrl: './listacompraproductoscomponent.html',
  styleUrl: './listacompraproductoscomponent.css',
})
export class Listacompraproductoscomponent implements OnInit {
  id: number = 0;
  padre: ListaCompraListDTO | null = null;
  dataSource: ItemListaCompraListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  form!: FormGroup;
  guardando: boolean = false;
  opcionesEstado: string[] = ['PENDIENTE', 'COMPRADO', 'NO_HABIA'];
  listaProducto: ProductoListDTO[] = [];

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;

  constructor(
    private fb: FormBuilder,
    private xS: Itemlistacompraservice,
    private pS: Listacompraservice,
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
      cantidad: [null, [Validators.required, Validators.min(0)]],
      precioUnitario: [null, [Validators.min(0)]],
      estado: ['PENDIENTE', [Validators.required]],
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
    this.xS.listarPorLista(this.id).subscribe({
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
    const dto: ItemListaCompraInsertDTO = {
      idItem: 0,
      listaIdLista: this.id,
      productoIdProducto: Number(v.productoIdProducto),
      cantidad: Number(v.cantidad ?? 0),
      precioUnitario: v.precioUnitario === null || v.precioUnitario === '' ? null : Number(v.precioUnitario),
      estado: v.estado ?? '',
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.notificar('Agregado correctamente', 'exito');
        formDir.resetForm({ productoIdProducto: '', cantidad: null, precioUnitario: null, estado: 'PENDIENTE' });
        this.listar();
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo agregar', 'error');
      },
    });
  }

  eliminar(obj: ItemListaCompraListDTO): void {
    this.dialog.open(this.dialogEliminar, { data: obj, width: '440px' })
      .afterClosed()
      .subscribe(confirmado => {
        if (confirmado) {
          this.xS.delete(obj.idItem).subscribe({
            next: () => { this.notificar('Se eliminó correctamente', 'exito'); this.listar(); },
            error: err => this.notificar(err?.error?.message ?? 'No se pudo eliminar', 'error'),
          });
        }
      });
  }
}
