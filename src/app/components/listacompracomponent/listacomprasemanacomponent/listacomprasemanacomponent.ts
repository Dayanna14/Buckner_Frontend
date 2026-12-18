import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Loginservice } from '../../../services/loginservice';
import { Usersservice } from '../../../services/usersservice';
import { emojiProducto } from '../../../utils/emojiproducto';
import { celebrar } from '../../../utils/celebrar';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';

// Compras: la lista abierta más reciente y quién va a comprar
@Component({
  selector: 'app-listacomprasemanacomponent',
  imports: [Cargandocomponent, DatePipe, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './listacomprasemanacomponent.html',
  styleUrl: './listacomprasemanacomponent.css',
})
export class Listacomprasemanacomponent implements OnInit {
  miId: number = 0;
  lista: ListaCompraListDTO | null = null;
  items: ItemListaCompraListDTO[] = [];
  cargando: boolean = true;

  constructor(
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private uS: Usersservice,
    private loginService: Loginservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  // Solo la delegada y la asistenta cambian el estado de los productos
  get esEquipo(): boolean {
    return this.loginService.hasAnyRole(['ADMIN', 'DELEGADA']);
  }

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: yo => { this.miId = yo.id ?? 0; this.cdr.detectChanges(); } });
    this.lS.list().subscribe({
      next: data => {
        const orden = [...data].sort((a, b) => b.fecha.localeCompare(a.fecha));
        this.lista = orden.find(l => !l.cerrada) ?? orden[0] ?? null;
        if (this.lista) {
          this.iS.listarPorLista(this.lista.idLista).subscribe({
            next: items => { this.items = items; this.cargando = false; this.cdr.detectChanges(); },
          });
        } else {
          this.cargando = false;
          this.cdr.detectChanges();
        }
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); },
    });
  }

  get comprados(): number {
    return this.items.filter(i => i.estado === 'COMPRADO').length;
  }

  emoji(nombre: string): string {
    return emojiProducto(nombre);
  }

  clase(estado: string): string {
    if (estado === 'COMPRADO') return 'chip exito';
    if (estado === 'NO_HABIA') return 'chip error';
    return 'chip atencion';
  }

  texto(estado: string): string {
    return estado === 'NO_HABIA' ? 'No había' : estado.charAt(0) + estado.slice(1).toLowerCase();
  }

  // Pendiente → Comprado → No había → Pendiente
  cambiar(item: ItemListaCompraListDTO): void {
    if (!this.esEquipo) return;
    const sigue: Record<string, string> = { PENDIENTE: 'COMPRADO', COMPRADO: 'NO_HABIA', NO_HABIA: 'PENDIENTE' };
    const dto: ItemListaCompraInsertDTO = {
      idItem: item.idItem,
      listaIdLista: item.listaIdLista,
      productoIdProducto: item.productoIdProducto,
      cantidad: item.cantidad,
      precioUnitario: item.precioUnitario,
      estado: sigue[item.estado] ?? 'PENDIENTE',
    };
    this.iS.update(dto).subscribe({
      next: () => {
        item.estado = dto.estado;
        if (dto.estado === 'COMPRADO' && this.items.every(i => i.estado === 'COMPRADO')) celebrar();
        this.cdr.detectChanges();
      },
      error: () => this.snackBar.open('No se pudo cambiar', 'Cerrar', { duration: 3000, panelClass: ['noti-error'] }),
    });
  }
}
