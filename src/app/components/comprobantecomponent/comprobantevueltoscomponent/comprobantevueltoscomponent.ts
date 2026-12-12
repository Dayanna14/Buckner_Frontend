import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { Comprobanteservice } from '../../../services/comprobanteservice';

@Component({
  selector: 'app-comprobantevueltoscomponent',
  imports: [DatePipe, CurrencyPipe, RouterLink, MatTableModule, MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './comprobantevueltoscomponent.html',
  styleUrl: './comprobantevueltoscomponent.css',
})
export class Comprobantevueltoscomponent implements OnInit {
  dataSource: ComprobanteListDTO[] = [];
  displayedColumns: string[] = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

  constructor(
    private xS: Comprobanteservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.xS.vueltosPendientes().subscribe({
      next: data => { this.dataSource = data; this.cdr.detectChanges(); },
      error: () => this.notificar('No se pudo cargar la lista', 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
