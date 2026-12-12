import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { Productoservice } from '../../../services/productoservice';

@Component({
  selector: 'app-productoporacabarsecomponent',
  imports: [DecimalPipe, RouterLink, MatTableModule, MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './productoporacabarsecomponent.html',
  styleUrl: './productoporacabarsecomponent.css',
})
export class Productoporacabarsecomponent implements OnInit {
  dataSource: ProductoListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];

  constructor(
    private xS: Productoservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.xS.porAcabarse().subscribe({
      next: data => { this.dataSource = data; this.cdr.detectChanges(); },
      error: () => this.notificar('No se pudo cargar la lista', 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
