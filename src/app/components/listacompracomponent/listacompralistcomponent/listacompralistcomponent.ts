import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-listacompralistcomponent',
  imports: [MatTableModule, MatPaginatorModule, MatIconModule, MatButtonModule, MatDialogModule, MatSnackBarModule, RouterLink, DatePipe],
  templateUrl: './listacompralistcomponent.html',
  styleUrl: './listacompralistcomponent.css',
})
export class Listacompralistcomponent implements OnInit {
  dataSource = new MatTableDataSource<ListaCompraListDTO>();
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  armando: boolean = false;

  constructor(
    private router: Router,
    private xS: Listacompraservice,
    private loginService: Loginservice,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  // La asistenta ve la barra lateral; la delegada, la barra de abajo
  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    this.xS.list().subscribe({
      next: data => {
        this.dataSource.data = data;
        this.dataSource.paginator = this.paginator;
        this.cdr.detectChanges();
      },
      error: () => this.notificar('No se pudo cargar la lista', 'error'),
    });
  }

  // La compra del mes: la arma o la completa, y la abre
  armarMakro(): void {
    if (this.armando) return;
    this.armando = true;
    this.xS.armarMakro().subscribe({
      next: (l) => { this.armando = false; this.router.navigate(['/compras/productos', l.idLista]); },
      error: (e) => { this.armando = false; this.notificar(e?.error?.message ?? 'No se pudo armar la lista de Makro', 'error'); this.cdr.detectChanges(); },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  eliminar(obj: ListaCompraListDTO): void {
    this.dialog.open(this.dialogEliminar, { data: obj, width: '440px' })
      .afterClosed()
      .subscribe(confirmado => {
        if (confirmado) {
          this.xS.delete(obj.idLista!).subscribe({
            next: () => { this.notificar('Se eliminó correctamente', 'exito'); this.listar(); },
            // 409: tiene datos relacionados (el backend explica el motivo)
            error: err => this.notificar(err?.error?.message ?? 'No se pudo eliminar', 'error'),
          });
        }
      });
  }
}
