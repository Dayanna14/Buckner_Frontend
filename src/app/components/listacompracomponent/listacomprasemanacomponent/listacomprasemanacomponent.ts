import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { catchError, forkJoin, of } from 'rxjs';
import { Loginservice } from '../../../services/loginservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Entregadineroservice } from '../../../services/entregadineroservice';
import { Productoservice } from '../../../services/productoservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { DatosLimpieza, Milimpiezadatos, misTurnos } from '../../limpieza/mi-limpieza.datos';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { ComprobanteInsertDTO } from '../../../models/ComprobanteInsertDTO';
import { EntregaDineroListDTO } from '../../../models/EntregaDineroListDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { deISO } from '../../limpieza/limpieza-util';
import { hoyISO, iniciales, textoError } from '../../usuarioscomponent/usuarias-util';
import { sumarDias } from '../../cocina/cocina-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Compras de usuaria y delegada (mockup «Usuaria · Compras»):
// tu turno de compras, la lista de la semana, tus boletas y lo que va de la semana.
// La delegada además confirma las boletas (y el vuelto).
@Component({
  selector: 'app-listacomprasemanacomponent',
  imports: [Mascotacomponent, RouterLink, MatIconModule, MatSnackBarModule],
  templateUrl: './listacomprasemanacomponent.html',
  styleUrl: './listacomprasemanacomponent.css',
})
export class Listacomprasemanacomponent implements OnInit {
  esDelegada: boolean = false;
  hoy: string = hoyISO();
  iniciales = iniciales;
  cargando: boolean = true;
  guardando: number | null = null;

  d: DatosLimpieza | null = null;
  miId: number = 0;
  lista: ListaCompraListDTO | null = null;
  items: ItemListaCompraListDTO[] = [];
  makro: ItemListaCompraListDTO[] = []; // lo que falta de la compra del mes
  boletas: ComprobanteListDTO[] = [];
  dinero: EntregaDineroListDTO[] = [];
  agotados = new Set<number>();

  proximoTurno: TurnoDTO | null = null;

  // Compras es de toda la semana (lunes a domingo); el turno se guarda con la fecha del domingo
  semanaDeTurno(t: TurnoDTO): string {
    const lunes = sumarDias(t.fechaProgramada.slice(0, 10), -6);
    const a = deISO(lunes); const b = deISO(t.fechaProgramada.slice(0, 10));
    const mes = (d: Date) => d.toLocaleDateString('es-PE', { month: 'long' }).toLowerCase();
    const rango = a.getMonth() === b.getMonth() ? `del ${a.getDate()} al ${b.getDate()} de ${mes(b)}` : `del ${a.getDate()} de ${mes(a)} al ${b.getDate()} de ${mes(b)}`;
    return lunes <= this.hoy ? `Esta semana, ${rango}` : `Semana ${rango}`;
  }
  companera: string = '';
  quienesCompran: string = '';
  puedoMarcar: boolean = false;
  misBoletas: ComprobanteListDTO[] = [];
  porConfirmar: ComprobanteListDTO[] = [];
  vueltoPendiente: ComprobanteListDTO[] = [];
  recibido: number = 0;
  gastado: number = 0;
  pendientes: number = 0;

  constructor(
    private loginService: Loginservice,
    private datos: Milimpiezadatos,
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private cS: Comprobanteservice,
    private edS: Entregadineroservice,
    private pS: Productoservice,
    private nS: Notificacionesservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.esDelegada = this.loginService.hasAnyRole(['DELEGADA']);
    this.listar();
  }

  listar(): void {
    forkJoin({
      d: this.datos.cargar(),
      listas: this.lS.list().pipe(catchError(() => of([] as ListaCompraListDTO[]))),
      boletas: this.cS.list().pipe(catchError(() => of([] as ComprobanteListDTO[]))),
      agotados: this.pS.porAcabarse().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ d, listas, boletas, agotados }) => {
        this.d = d;
        this.miId = d.yo?.id ?? 0;
        this.boletas = [...boletas].sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '') || b.idComprobante - a.idComprobante);
        this.agotados = new Set(agotados.map((p) => p.idProducto));
        // La lista vigente: la abierta más reciente que ya empezó (o la próxima)
        const abiertas = listas.filter((l) => !l.cerrada && l.tipo !== 'MAKRO').sort((a, b) => b.fecha.localeCompare(a.fecha));
        this.lista = abiertas.find((x) => x.fecha <= this.hoy) ?? abiertas[abiertas.length - 1] ?? null;
        this.cargando = false;
        // La de Makro es del mes: se mira aparte
        const makro = listas.filter((l) => !l.cerrada && l.tipo === 'MAKRO').sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
        if (makro) this.iS.listarPorLista(makro.idLista).pipe(catchError(() => of([] as ItemListaCompraListDTO[]))).subscribe((l) => { this.makro = l.filter((i) => i.estado !== 'COMPRADO'); this.cdr.detectChanges(); });
        this.armar();
        if (this.lista) this.listarLista(this.lista.idLista);
      },
      error: () => {
        this.cargando = false;
        this.notificar('No se pudo cargar Compras', 'error');
        this.cdr.detectChanges();
      },
    });
  }

  listarLista(idLista: number): void {
    forkJoin({
      items: this.iS.listarPorLista(idLista).pipe(catchError(() => of([] as ItemListaCompraListDTO[]))),
      dinero: this.edS.listarPorLista(idLista).pipe(catchError(() => of([] as EntregaDineroListDTO[]))),
    }).subscribe(({ items, dinero }) => {
      this.items = items;
      this.dinero = dinero;
      this.armar();
    });
  }

  // Calcula lo que muestra la pantalla
  armar(): void {
    const d = this.d;
    const ini = this.lista?.fecha ?? this.hoy;
    const fin = sumarDias(ini, 6);
    const compras = (d?.turnos ?? []).filter((t) => t.tipoActividad === 'COMPRAS' && t.estado !== 'CANCELADO' && t.fechaProgramada >= ini && t.fechaProgramada <= fin);
    const nombres = [...new Set(compras.map((t) => this.apodo(t.idUsuario)))];
    this.quienesCompran = nombres.length ? 'Compran ' + nombres.join(' y ') : '';
    this.puedoMarcar = this.esDelegada || compras.some((t) => t.idUsuario === this.miId);
    this.proximoTurno = d ? misTurnos(d).filter((t) => t.tipoActividad === 'COMPRAS' && t.estado !== 'CANCELADO' && t.fechaProgramada >= sumarDias(this.hoy, -6))
      .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0] ?? null : null;
    const t = this.proximoTurno;
    const otra = t && d ? d.turnos.find((x) => x.tipoActividad === 'COMPRAS' && x.fechaProgramada === t.fechaProgramada && x.idUsuario !== this.miId) : undefined;
    this.companera = otra ? this.apodo(otra.idUsuario) : '';
    this.misBoletas = this.boletas.filter((b) => b.idUsuario === this.miId).slice(0, 4);
    this.porConfirmar = this.boletas.filter((b) => !b.idConfirmadoPor && b.idUsuario !== this.miId);
    this.vueltoPendiente = this.boletas.filter((b) => b.idUsuario === this.miId && this.vuelto(b) > 0 && b.vueltoRecibido == null);
    this.recibido = this.dinero.reduce((s, x) => s + Number(x.monto ?? 0), 0);
    this.gastado = this.boletas.filter((b) => b.idLista === this.lista?.idLista).reduce((s, b) => s + Number(b.total ?? 0), 0);
    this.pendientes = this.items.filter((i) => i.estado !== 'COMPRADO').length;
    this.cdr.detectChanges();
  }

  get nombresMakro(): string {
    return this.makro.map((i) => i.nombreProducto).join(', ') + '.';
  }

  marcar(i: ItemListaCompraListDTO): void {
    if (!this.puedoMarcar || this.guardando) return;
    const dto: ItemListaCompraInsertDTO = {
      idItem: i.idItem,
      cantidad: i.cantidad,
      precioUnitario: i.precioUnitario,
      estado: i.estado === 'COMPRADO' ? 'PENDIENTE' : 'COMPRADO',
      idLista: i.idLista,
      idProducto: i.idProducto,
    };
    this.guardando = i.idItem;
    this.iS.update(dto).subscribe({
      next: (r) => {
        this.items = this.items.map((x) => (x.idItem === i.idItem ? r : x));
        this.guardando = null;
        this.armar();
      },
      error: (e) => {
        this.guardando = null;
        this.notificar(textoError(e, 'No se pudo marcar el producto'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  // Delegada: confirma la boleta (y si había vuelto, que ya lo recibió)
  confirmar(b: ComprobanteListDTO): void {
    const v = this.vuelto(b);
    const dto: ComprobanteInsertDTO = {
      idComprobante: b.idComprobante,
      fecha: b.fecha,
      serie: b.serie,
      numero: b.numero,
      total: b.total,
      montoRecibido: b.montoRecibido,
      vueltoRecibido: v > 0 ? v : b.vueltoRecibido,
      fotoUrl: b.fotoUrl,
      leidoPorIa: b.leidoPorIa,
      idLista: b.idLista,
      idUsuario: b.idUsuario,
      idConfirmadoPor: this.miId,
    };
    this.cS.update(dto).subscribe({
      next: (r) => {
        this.boletas = this.boletas.map((x) => (x.idComprobante === b.idComprobante ? r : x));
        this.nS.avisar(b.idUsuario, 'COMPRA', `La delegada confirmó tu boleta ${b.serie}-${b.numero}.`, b.idComprobante).subscribe();
        this.notificar('Boleta confirmada', 'exito');
        this.armar();
      },
      error: (e) => this.notificar(textoError(e, 'No se pudo confirmar la boleta'), 'error'),
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  apodo(id: number | null | undefined): string {
    return this.d?.usuarias.find((u) => u.id === id)?.apodo ?? 'una compañera';
  }
  vuelto(b: ComprobanteListDTO): number {
    return b.montoRecibido != null ? Math.max(0, Number(b.montoRecibido) - Number(b.total ?? 0)) : 0;
  }
  soles(n: number | null | undefined): string {
    return 'S/ ' + Number(n ?? 0).toFixed(2);
  }
  fecha(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = deISO(iso.slice(0, 10));
    return `${d.getDate()} de ${MESES[d.getMonth()]}`;
  }
  diaLargo(iso: string): string {
    const d = deISO(iso);
    return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
  }
  cantidad(i: ItemListaCompraListDTO): string {
    const n = Number(i.cantidad ?? 0);
    return `${Number.isInteger(n) ? n : n.toFixed(2)} ${i.unidadProducto ?? ''}`.trim();
  }
}
