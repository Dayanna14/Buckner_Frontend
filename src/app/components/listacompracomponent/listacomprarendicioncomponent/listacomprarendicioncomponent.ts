import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { EntregaDineroListDTO } from '../../../models/EntregaDineroListDTO';
import { EntregaDineroInsertDTO } from '../../../models/EntregaDineroInsertDTO';
import { RendicionCompraListDTO } from '../../../models/RendicionCompraListDTO';
import { RendicionCompraInsertDTO } from '../../../models/RendicionCompraInsertDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Entregadineroservice } from '../../../services/entregadineroservice';
import { Rendicioncompraservice } from '../../../services/rendicioncompraservice';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';
import { Ui } from '../../../services/uiservice';
import { Roleservice } from '../../../services/roleservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';

// Rendición de una compra (RF-81, RF-87, RF-88 y RF-89)
// Usa signals: la pantalla se actualiza sola cuando llegan los datos del backend
@Component({
  selector: 'app-listacomprarendicioncomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './listacomprarendicioncomponent.html',
  styleUrl: './listacomprarendicioncomponent.css',
})
export class Listacomprarendicioncomponent implements OnInit {
  idLista: number = 0;
  lista = signal<ListaCompraListDTO | null>(null);
  items = signal<ItemListaCompraListDTO[]>([]);
  comprobantes = signal<ComprobanteListDTO[]>([]);
  entregas = signal<EntregaDineroListDTO[]>([]);
  rendicion = signal<RendicionCompraListDTO | null>(null);
  devuelto = signal<number | null>(null);
  guardando = signal(false);
  montoEntrega = signal<number | null>(null);
  miId: number | null = null;
  readonly esAdmin: boolean;

  recibido = computed(() => this.entregas().reduce((s, x) => s + Number(x.monto), 0));
  gastado = computed(() => this.comprobantes().reduce((s, x) => s + Number(x.total), 0));
  saldo = computed(() => Math.round((this.recibido() - this.gastado()) * 100) / 100);
  sinConfirmar = computed(() => this.comprobantes().filter((c) => !c.idConfirmadoPor).length);
  sinRevisar = computed(() => this.items().filter((i) => i.estado === 'PENDIENTE').length);
  // Suma de lo que costó cada producto, para compararla con las boletas
  sumaProductos = computed(() => this.items().reduce((s, i) => s + (i.precioUnitario ? Number(i.precioUnitario) * Number(i.cantidad) : 0), 0));
  cuadra = computed(() => Math.abs(this.sumaProductos() - this.gastado()) < 0.5);

  constructor(
    private route: ActivatedRoute,
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private cS: Comprobanteservice,
    private eS: Entregadineroservice,
    private rS: Rendicioncompraservice,
    private uS: Usersservice,
    loginS: Loginservice,
    private ui: Ui,
    private roS: Roleservice,
    private nS: Notificacionesservice,
  ) {
    this.esAdmin = loginS.hasAnyRole(['ADMIN']);
  }

  ngOnInit(): void {
    this.uS.yo().pipe(catchError(() => of(null))).subscribe((yo) => (this.miId = yo?.id ?? null));
    // Angular reutiliza esta pantalla al pasar de un id a otro: se recarga con cada cambio de la ruta
    this.route.paramMap.subscribe((p) => { this.idLista = Number(p.get('id')); this.listar(); });
  }

  listar(): void {
    const id = this.idLista;
    forkJoin({
      l: this.lS.listId(id).pipe(catchError(() => of(null))),
      i: this.iS.listarPorLista(id).pipe(catchError(() => of([] as ItemListaCompraListDTO[]))),
      c: this.cS.list().pipe(catchError(() => of([] as ComprobanteListDTO[]))),
      e: this.eS.listarPorLista(id).pipe(catchError(() => of([] as EntregaDineroListDTO[]))),
      r: this.rS.list().pipe(catchError(() => of([] as RendicionCompraListDTO[]))),
    }).subscribe(({ l, i, c, e, r }) => {
      if (id !== this.idLista) return; // llegó tarde: ya se abrió otra lista
      const rend = r.find((x) => x.idLista === id) ?? null;
      this.lista.set(l);
      this.items.set(i);
      this.comprobantes.set(c.filter((x) => x.idLista === id));
      this.entregas.set(e);
      this.rendicion.set(rend);
      this.devuelto.set(rend?.montoDevuelto ?? null);
    });
  }

  // Solo la administración registra la rendición (el backend lo exige): la delegada o la encargada
  // marcan los productos y sus precios, y le avisan a la administración que ya está lista para revisar
  avisarLista(): void {
    const l = this.lista();
    if (!l) return;
    this.guardando.set(true);
    this.roS.list().subscribe({
      next: (roles) => {
        const admins = roles.filter((r) => r.rol === 'ADMIN').map((r) => r.userId);
        const msg = `La compra del ${this.fechaC(l.fecha)} está lista para revisar: boletas por ${this.soles(this.gastado())}.`;
        this.nS.avisarVarias(admins, 'COMPRA', msg, l.idLista).subscribe({
          next: () => { this.guardando.set(false); this.ui.exito('Listo: la administración revisará la compra'); },
          error: () => { this.guardando.set(false); this.ui.error('No se pudo avisar a la administración'); },
        });
      },
      error: () => { this.guardando.set(false); this.ui.error('No se pudo avisar a la administración'); },
    });
  }

  // La administración anota el dinero que le dio a la encargada de la compra
  registrarEntrega(): void {
    const l = this.lista();
    const monto = Number(this.montoEntrega());
    if (!l || !this.miId) return;
    if (!(monto > 0)) { this.ui.error('Escribe cuánto dinero entregaste'); return; }
    const obj = new EntregaDineroInsertDTO();
    obj.idLista = l.idLista;
    obj.monto = monto;
    obj.idEntregadoPor = this.miId;
    obj.idRecibidoPor = l.idUsuario;
    this.guardando.set(true);
    this.eS.insert(obj).subscribe({
      next: () => { this.guardando.set(false); this.montoEntrega.set(null); this.ui.exito('Entrega de dinero registrada'); this.listar(); },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo registrar la entrega'); },
    });
  }

  // RF-87 y RF-81: marcar cada producto y anotar su precio
  marcar(it: ItemListaCompraListDTO, estado: string): void {
    const obj = new ItemListaCompraInsertDTO();
    obj.idItem = it.idItem;
    obj.cantidad = it.cantidad;
    obj.precioUnitario = estado === 'COMPRADO' ? it.precioUnitario : null;
    obj.estado = estado;
    obj.idLista = it.idLista;
    obj.idProducto = it.idProducto;
    this.iS.update(obj).subscribe({
      next: (r) => this.items.update((lista) => lista.map((x) => (x.idItem === r.idItem ? { ...x, estado: r.estado, precioUnitario: r.precioUnitario } : x))),
      error: (e) => this.ui.error(e?.error?.message ?? 'No se pudo guardar el producto'),
    });
  }

  guardarPrecio(it: ItemListaCompraListDTO): void {
    if (it.estado !== 'COMPRADO') return;
    this.marcar(it, 'COMPRADO');
  }

  private datos(estado: string): RendicionCompraInsertDTO {
    const rend = this.rendicion();
    const devuelto = this.devuelto();
    const obj = new RendicionCompraInsertDTO();
    obj.idRendicion = rend?.idRendicion ?? 0;
    obj.idLista = this.idLista;
    obj.totalRecibido = this.recibido();
    obj.totalGastado = this.gastado();
    obj.estado = estado;
    obj.montoDevuelto = devuelto;
    if (devuelto) obj.idDevolucionConfirmadaPor = rend?.idDevolucionConfirmadaPor ?? this.miId;
    if (estado !== 'PENDIENTE') {
      obj.idRevisadoPor = this.miId;
      // Hora local (Lima), no UTC
      const d = new Date();
      obj.fechaRevision = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    }
    return obj;
  }

  // La delegada rinde; la administración aprueba u observa (RF-88)
  guardar(estado: string): void {
    const obj = this.datos(estado);
    this.guardando.set(true);
    const pedido = this.rendicion() ? this.rS.update(obj) : this.rS.insert(obj);
    pedido.subscribe({
      next: () => {
        this.guardando.set(false);
        this.ui.exito(estado === 'APROBADA' ? 'Rendición aprobada' : estado === 'OBSERVADA' ? 'Rendición observada' : 'Rendición enviada');
        this.listar();
      },
      error: (e) => { this.guardando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo guardar la rendición'); },
    });
  }

  fechaC(f: string): string {
    return f ? new Date(f + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }) : '';
  }

  soles(v: number | null): string {
    return 'S/ ' + Number(v ?? 0).toFixed(2);
  }

  textoEstado(e: string): string {
    return e === 'APROBADA' ? 'Aprobada' : e === 'OBSERVADA' ? 'Observada' : 'Por revisar';
  }
}
