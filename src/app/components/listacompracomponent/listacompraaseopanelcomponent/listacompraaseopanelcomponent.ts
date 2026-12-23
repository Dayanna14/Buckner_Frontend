import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Ui } from '../../../services/uiservice';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { iniciales, textoError } from '../../usuarioscomponent/usuarias-util';
import { LineaMakro, cantidadTexto, resumenParaMakro, textoEstado } from '../aseo-util';

interface ListaChica { lista: ListaCompraListDTO; items: ItemListaCompraListDTO[]; }

// Listas de aseo (administración): lo que pidió cada chica, el total para Makro
// y qué se compró. Al cerrar la lista, a la chica le llega el aviso.
@Component({
  selector: 'app-listacompraaseopanelcomponent',
  imports: [MatIconModule],
  templateUrl: './listacompraaseopanelcomponent.html',
  styleUrl: './listacompraaseopanelcomponent.css',
})
export class Listacompraaseopanelcomponent implements OnInit {
  cargando: boolean = true;
  ocupado: number | null = null;
  abiertas: ListaChica[] = [];
  cerradas: ListaCompraListDTO[] = [];
  makro: LineaMakro[] = [];
  estado = textoEstado;
  cant = cantidadTexto;
  iniciales = iniciales;

  constructor(
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private nS: Notificacionesservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.lS.personales().subscribe({
      next: (listas) => {
        const orden = (a: ListaCompraListDTO, b: ListaCompraListDTO) => b.fecha.localeCompare(a.fecha) || b.idLista - a.idLista;
        const abiertas = listas.filter((l) => !l.cerrada).sort(orden);
        this.cerradas = listas.filter((l) => l.cerrada).sort(orden).slice(0, 8);
        if (!abiertas.length) { this.abiertas = []; this.makro = []; this.listo(); return; }
        forkJoin(abiertas.map((l) => this.iS.listarPorLista(l.idLista).pipe(catchError(() => of([] as ItemListaCompraListDTO[])))))
          .subscribe((todos) => {
            this.abiertas = abiertas.map((lista, i) => ({ lista, items: todos[i].sort((a, b) => a.nombreProducto.localeCompare(b.nombreProducto, 'es')) }))
              .filter((a) => a.items.length);
            this.makro = resumenParaMakro(this.abiertas.flatMap((a) => a.items));
            this.listo();
          });
      },
      error: (e) => { this.cargando = false; this.ui.error(textoError(e, 'No se pudieron cargar las listas')); this.cdr.detectChanges(); },
    });
  }

  private listo(): void {
    this.cargando = false;
    this.cdr.detectChanges();
  }

  pendientes(a: ListaChica): number {
    return a.items.filter((i) => i.estado === 'PENDIENTE').length;
  }

  marcar(i: ItemListaCompraListDTO, estado: 'COMPRADO' | 'NO_ENCONTRADO' | 'PENDIENTE'): void {
    const nuevo = i.estado === estado ? 'PENDIENTE' : estado; // tocar otra vez lo deja pendiente
    const obj: ItemListaCompraInsertDTO = {
      idItem: i.idItem, cantidad: i.cantidad, precioUnitario: i.precioUnitario, estado: nuevo,
      idLista: i.idLista, idProducto: i.idProducto, nota: i.nota,
    };
    this.ocupado = i.idItem;
    this.iS.update(obj).subscribe({
      next: () => {
        i.estado = nuevo;
        this.ocupado = null;
        this.makro = resumenParaMakro(this.abiertas.flatMap((a) => a.items));
        this.cdr.detectChanges();
      },
      error: (e) => { this.ocupado = null; this.ui.error(textoError(e, 'No se pudo marcar')); this.cdr.detectChanges(); },
    });
  }

  // Cierra la lista (ya no se cambia) y le avisa a la chica cómo le fue
  cerrar(a: ListaChica): void {
    const comprados = a.items.filter((i) => i.estado === 'COMPRADO').length;
    const noHabia = a.items.filter((i) => i.estado === 'NO_ENCONTRADO').length;
    const pend = this.pendientes(a);
    this.ui.confirmar({
      titulo: `¿Cerrar la lista de ${a.lista.apodoUsuario}?`,
      detalle: pend ? `Quedan ${pend} sin marcar; se cerrarán como pendientes. Después ya no se puede cambiar.` : 'Después ya no se puede cambiar. Le avisaremos qué se compró.',
      boton: 'Cerrar y avisar',
    }).subscribe((si) => {
      if (!si) return;
      this.ocupado = a.lista.idLista;
      const l = a.lista;
      this.lS.update({ idLista: l.idLista, fecha: l.fecha, tipo: l.tipo, cerrada: true, idUsuario: l.idUsuario }).subscribe({
        next: () => {
          const partes = [`${comprados} comprado${comprados === 1 ? '' : 's'}`];
          if (noHabia) partes.push(`${noHabia} no había`);
          if (pend) partes.push(`${pend} quedaron pendientes`);
          this.nS.avisar(l.idUsuario, 'COMPRA', `Tu lista de aseo ya está lista: ${partes.join(', ')}. Mira el detalle en Compras › Mi lista de aseo.`, l.idLista).subscribe();
          this.ocupado = null;
          this.ui.exito('Lista cerrada y aviso enviado');
          this.cargar();
        },
        error: (e) => { this.ocupado = null; this.ui.error(textoError(e, 'No se pudo cerrar')); this.cdr.detectChanges(); },
      });
    });
  }

  fechaTexto(iso: string): string {
    const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
  }
}
