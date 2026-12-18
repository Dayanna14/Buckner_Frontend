import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Escanercomponent } from '../../escanercomponent/escanercomponent';
import { forkJoin } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ProductoListDTO } from '../../../models/ProductoListDTO';
import { ReporteDespensaInsertDTO } from '../../../models/ReporteDespensaInsertDTO';
import { Productoservice } from '../../../services/productoservice';
import { Reportedespensaservice } from '../../../services/reportedespensaservice';
import { Usersservice } from '../../../services/usersservice';
import { emojiProducto } from '../../../utils/emojiproducto';

// Despensa: lo que se está acabando y el botón "se acabó"
@Component({
  selector: 'app-productoestadocomponent',
  imports: [DecimalPipe, FormsModule, RouterLink, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSnackBarModule],
  templateUrl: './productoestadocomponent.html',
  styleUrl: './productoestadocomponent.css',
})
export class Productoestadocomponent implements OnInit {
  miId: number = 0;
  productos: ProductoListDTO[] = [];
  porAcabar: ProductoListDTO[] = [];
  elegido: number | null = null;
  codigo: string = '';
  enviando: boolean = false;
  filtro: 'todos' | 'bajos' = 'todos';

  get visibles(): ProductoListDTO[] {
    if (this.filtro === 'todos') return this.productos;
    const ids = new Set(this.porAcabar.map(p => p.idProducto));
    return this.productos.filter(p => ids.has(p.idProducto));
  }

  // Al tocar una tarjeta de arriba se filtra la lista y baja hasta ella
  filtrar(f: 'todos' | 'bajos'): void {
    this.filtro = f;
    const destino = document.querySelector(window.innerWidth >= 1024 ? '.inventario' : '.lista');
    destino?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  constructor(
    private pS: Productoservice,
    private rdS: Reportedespensaservice,
    private uS: Usersservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: yo => { this.miId = yo.id ?? 0; } });
    forkJoin({ todos: this.pS.list(), poco: this.pS.porAcabarse() }).subscribe({
      next: ({ todos, poco }) => {
        this.productos = [...todos].sort((a, b) => a.nombre.localeCompare(b.nombre));
        this.porAcabar = poco;
        this.cdr.detectChanges();
      },
    });
  }

  emoji(p: ProductoListDTO): string {
    return emojiProducto(p.nombre + ' ' + p.categoria);
  }

  dias(p: ProductoListDTO): number {
    return p.consumoDiario > 0 ? p.stockEstimado / p.consumoDiario : 99;
  }

  // Barra llena = alcanza para 7 días o más
  ancho(p: ProductoListDTO): number {
    return Math.max(4, Math.min(100, (this.dias(p) / 7) * 100));
  }

  // Abre la cámara y busca el producto por su código
  escanear(): void {
    this.dialog.open(Escanercomponent, { panelClass: 'rb-dialogo' }).afterClosed().subscribe((codigo?: string) => {
      if (!codigo) return;
      this.codigo = codigo;
      this.buscarCodigo();
    });
  }

  buscarCodigo(): void {
    const c = this.codigo.trim();
    if (!c) return;
    this.pS.buscarPorCodigoBarras(c).subscribe({
      next: p => { this.elegido = p.idProducto; this.cdr.detectChanges(); },
      error: () => this.notificar('No encontramos ese código. Elige el producto de la lista', 'advertencia'),
    });
  }

  reportar(tipo: 'QUEDA_POCO' | 'SE_ACABO'): void {
    if (this.elegido === null || this.enviando) {
      this.notificar('Primero elige el producto', 'advertencia');
      return;
    }
    const dto: ReporteDespensaInsertDTO = {
      idReporte: 0,
      productoIdProducto: this.elegido,
      usuarioId: this.miId,
      tipo,
      fecha: this.hoy(),
    };
    this.enviando = true;
    this.rdS.insert(dto).subscribe({
      next: () => {
        this.enviando = false;
        this.elegido = null;
        this.codigo = '';
        this.notificar('¡Gracias! Le avisamos a la delegada', 'exito');
        this.cdr.detectChanges();
      },
      error: err => {
        this.enviando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo avisar', 'error');
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'center', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  hoy(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
