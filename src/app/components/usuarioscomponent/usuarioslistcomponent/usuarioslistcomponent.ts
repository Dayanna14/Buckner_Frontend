import { ChangeDetectorRef, Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-usuarioslistcomponent',
  imports: [MatTableModule, MatPaginatorModule, MatIconModule, MatButtonModule, MatDialogModule, MatSnackBarModule, RouterLink, DatePipe, MatSlideToggleModule],
  templateUrl: './usuarioslistcomponent.html',
  styleUrl: './usuarioslistcomponent.css',
})
export class Usuarioslistcomponent implements OnInit {
  dataSource = new MatTableDataSource<UsersListDTO>();
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private xS: Usersservice,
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

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  eliminar(obj: UsersListDTO): void {
    this.dialog.open(this.dialogEliminar, { data: obj, width: '440px' })
      .afterClosed()
      .subscribe(confirmado => {
        if (confirmado) {
          this.xS.delete(obj.id!).subscribe({
            next: () => { this.notificar('Se eliminó correctamente', 'exito'); this.listar(); },
            // 409: tiene datos relacionados (el backend explica el motivo)
            error: err => this.notificar(err?.error?.message ?? 'No se pudo eliminar', 'error'),
          });
        }
      });
  }

  // Activa o desactiva la cuenta sin borrarla
  cambiarEstado(obj: UsersListDTO): void {
    const nuevo = !obj.enabled;
    this.xS.cambiarEstado(obj.id!, nuevo).subscribe({
      next: () => {
        this.notificar(nuevo ? 'Cuenta activada' : 'Cuenta desactivada', 'exito');
        this.listar();
      },
      error: err => {
        this.notificar(err?.error?.message ?? 'No se pudo cambiar el estado', 'error');
        this.listar();
      },
    });
  }
}
