import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { PlatoMenuInsertDTO } from '../../../models/PlatoMenuInsertDTO';
import { PlatoMenuListDTO } from '../../../models/PlatoMenuListDTO';
import { MenuMensualListDTO } from '../../../models/MenuMensualListDTO';
import { Platomenuservice } from '../../../services/platomenuservice';
import { Menumensualservice } from '../../../services/menumensualservice';
import { PlatoListDTO } from '../../../models/PlatoListDTO';
import { Platoservice } from '../../../services/platoservice';
import { Loginservice } from '../../../services/loginservice';

// Platos del mes de menú: se ve la lista y se agrega abajo
@Component({
  selector: 'app-menumensualdiascomponent',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, MatTableModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDialogModule, MatSnackBarModule, MatSelectModule, MatSlideToggleModule],
  templateUrl: './menumensualdiascomponent.html',
  styleUrl: './menumensualdiascomponent.css',
})
export class Menumensualdiascomponent implements OnInit {
  id: number = 0;
  padre: MenuMensualListDTO | null = null;
  dataSource: PlatoMenuListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4'];
  form!: FormGroup;
  guardando: boolean = false;

  listaPlato: PlatoListDTO[] = [];

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;

  constructor(
    private fb: FormBuilder,
    private xS: Platomenuservice,
    private pS: Menumensualservice,
    private platoS: Platoservice,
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
      fecha: [this.hoy(), [Validators.required]],
      platoIdPlato: ['', [Validators.required]],
      cambiadoPorDelegada: [false],
    });
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.pS.listId(this.id).subscribe({
      next: data => { this.padre = data; this.cdr.detectChanges(); },
    });
    this.listar();
    this.platoS.list().subscribe({
      next: data => { this.listaPlato = data; this.cdr.detectChanges(); },
    });
  }

  listar(): void {
    this.xS.listarPorMenu(this.id).subscribe({
      next: data => { this.dataSource = data; this.cdr.detectChanges(); },
      error: () => this.notificar('No se pudo cargar la lista', 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  agregar(formDir: FormGroupDirective): void {
    if (this.form.invalid || this.guardando) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const dto: PlatoMenuInsertDTO = {
      idPlatoMenu: 0,
      menuIdMenu: this.id,
      fecha: v.fecha ?? '',
      platoIdPlato: Number(v.platoIdPlato),
      cambiadoPorDelegada: !!v.cambiadoPorDelegada,
    };
    this.guardando = true;
    this.xS.insert(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.notificar('Agregado correctamente', 'exito');
        formDir.resetForm({ fecha: this.hoy(), platoIdPlato: '', cambiadoPorDelegada: false });
        this.listar();
      },
      error: err => {
        this.guardando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo agregar', 'error');
      },
    });
  }

  eliminar(obj: PlatoMenuListDTO): void {
    this.dialog.open(this.dialogEliminar, { data: obj, width: '440px' })
      .afterClosed()
      .subscribe(confirmado => {
        if (confirmado) {
          this.xS.delete(obj.idPlatoMenu).subscribe({
            next: () => { this.notificar('Se eliminó correctamente', 'exito'); this.listar(); },
            error: err => this.notificar(err?.error?.message ?? 'No se pudo eliminar', 'error'),
          });
        }
      });
  }
}
