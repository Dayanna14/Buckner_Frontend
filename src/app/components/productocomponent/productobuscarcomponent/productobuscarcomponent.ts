import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { Productoservice } from '../../../services/productoservice';
import { Loginservice } from '../../../services/loginservice';

@Component({
  selector: 'app-productobuscarcomponent',
  imports: [FormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatTableModule,
    MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './productobuscarcomponent.html',
  styleUrl: './productobuscarcomponent.css',
})
export class Productobuscarcomponent {
  dataSource: ProductoListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];
  texto: string = '';
  buscado: boolean = false;

  constructor(
    private xS: Productoservice,
    private loginService: Loginservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  get esAdmin(): boolean {
    return this.loginService.hasAnyRole(['ADMIN']);
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  buscar(): void {
    const valor = this.texto.trim();
    if (!valor) {
      this.dataSource = [];
      this.notificar('Escribe qué quieres buscar', 'advertencia');
      return;
    }
    this.xS.buscarPorCodigoBarras(valor).subscribe({
      // Puede volver una lista o un solo resultado
      next: (data: ProductoListDTO[] | ProductoListDTO) => {
        this.dataSource = Array.isArray(data) ? data : [data];
        this.buscado = true;
        this.cdr.detectChanges();
      },
      error: () => {
        // 404: no existe
        this.dataSource = [];
        this.buscado = true;
        this.cdr.detectChanges();
      },
    });
  }
}
