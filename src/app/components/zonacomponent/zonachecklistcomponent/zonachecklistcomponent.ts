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
import { ItemRevisionZonaInsertDTO } from '../../../models/ItemRevisionZonaInsertDTO';
import { ItemRevisionZonaListDTO } from '../../../models/ItemRevisionZonaListDTO';
import { ZonaListDTO } from '../../../models/ZonaListDTO';
import { Itemrevisionzonaservice } from '../../../services/itemrevisionzonaservice';
import { Zonaservice } from '../../../services/zonaservice';

import { Loginservice } from '../../../services/loginservice';

// Checklist de revisión de zona: se ve la lista y se agrega abajo
@Component({
  selector: 'app-zonachecklistcomponent',
  imports: [ReactiveFormsModule, RouterLink, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './zonachecklistcomponent.html',
  styleUrl: './zonachecklistcomponent.css',
})
export class Zonachecklistcomponent implements OnInit {
  id: number = 0;
  padre: ZonaListDTO | null = null;
  dataSource: ItemRevisionZonaListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3'];
  form!: FormGroup;
  guardando: boolean = false;

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;

  constructor(
    private fb: FormBuilder,
    private xS: Itemrevisionzonaservice,
    private pS: Zonaservice,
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
      descripcion: ['', [Validators.required, Validators.maxLength(80)]],
      orden: [null, [Validators.min(0)]],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.pS.listId(this.id).subscribe({
      next: data => { this.padre = data; this.cdr.detectChanges(); },
    });
    this.listar();

  }

  listar(): void {
    this.xS.listarPorZona(this.id).subscribe({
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
    const dto: ItemRevisionZonaInsertDTO = {
      idItem: 0,
      zonaIdZona: this.id,
      descripcion: v.descripcion ?? '',
      orden: Number(v.orden ?? 0),
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.notificar('Agregado correctamente', 'exito');
        formDir.resetForm({ descripcion: '', orden: null });
        this.listar();
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo agregar', 'error');
      },
    });
  }

  eliminar(obj: ItemRevisionZonaListDTO): void {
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
