import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ItemListaCompraListDTO } from '../../../models/ItemListaCompraListDTO';
import { ItemListaCompraInsertDTO } from '../../../models/ItemListaCompraInsertDTO';
import { PlatoMenuListDTO } from '../../../models/PlatoMenuListDTO';
import { IngredientePlatoListDTO } from '../../../models/IngredientePlatoListDTO';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Platomenuservice } from '../../../services/platomenuservice';
import { Ingredienteplatoservice } from '../../../services/ingredienteplatoservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';

// Compras de la asistenta (igual al Figma). La tabla del CRUD sigue en /compras/listar.
@Component({
  selector: 'app-listacomprapanelcomponent',
  imports: [DatePipe, DecimalPipe, TitleCasePipe, RouterLink, MatSnackBarModule],
  templateUrl: './listacomprapanelcomponent.html',
  styleUrl: './listacomprapanelcomponent.css',
})
export class Listacomprapanelcomponent implements OnInit {
  // Lo que la casa piensa gastar por semana (no está en la base de datos)
  readonly presupuesto = 350;

  cargando: boolean = true;
  lunes: Date = new Date();
  domingo: Date = new Date();
  listas: ListaCompraListDTO[] = []; // las de esta semana (o las abiertas)
  items: ItemListaCompraListDTO[] = [];
  platosMenu: PlatoMenuListDTO[] = [];
  ingredientes: IngredientePlatoListDTO[] = [];
  comprobantes: ComprobanteListDTO[] = [];
  tipo: string = '';

  armando: boolean = false;

  constructor(
    private router: Router,
    private lS: Listacompraservice,
    private iS: Itemlistacompraservice,
    private pmS: Platomenuservice,
    private ingS: Ingredienteplatoservice,
    private cS: Comprobanteservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const hoy = new Date();
    this.lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7));
    this.domingo = new Date(this.lunes);
    this.domingo.setDate(this.lunes.getDate() + 6);
    this.cargar();
  }

  cargar(): void {
    const ini = this.iso(this.lunes);
    const fin = this.iso(this.domingo);
    forkJoin({ listas: this.lS.list(), items: this.iS.list(), pm: this.pmS.list(), ing: this.ingS.list(), comp: this.cS.list() }).subscribe({
      next: ({ listas, items, pm, ing, comp }) => {
        let semana = listas.filter((l) => l.fecha >= ini && l.fecha <= fin);
        if (!semana.length) semana = listas.filter((l) => !l.cerrada);
        this.listas = semana.sort((a, b) => a.fecha.localeCompare(b.fecha));
        const ids = new Set(this.listas.map((l) => l.idLista));
        this.items = items.filter((i) => ids.has(i.idLista));
        this.platosMenu = pm.filter((p) => p.fecha >= ini && p.fecha <= fin);
        this.ingredientes = ing;
        this.comprobantes = comp.filter((c) => c.idLista !== null && ids.has(c.idLista));
        if (!this.tipos.includes(this.tipo)) this.tipo = this.tipos[0] ?? '';
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar las compras', 'error');
      },
    });
  }

  get tipos(): string[] { return [...new Set(this.listas.map((l) => l.tipo))]; }
  get delTipo(): ItemListaCompraListDTO[] { const ids = new Set(this.listas.filter((l) => l.tipo === this.tipo).map((l) => l.idLista)); return this.items.filter((i) => ids.has(i.idLista)); }
  get comprados(): number { return this.items.filter((i) => i.estado === 'COMPRADO').length; }
  get faltan(): number { return this.items.filter((i) => i.estado === 'PENDIENTE').length; }
  get gastado(): number { return this.comprobantes.reduce((s, c) => s + c.total, 0); }
  get avance(): number { return this.items.length ? (this.comprados * 100) / this.items.length : 0; }

  // "Dani va al mercado · Bea a Makro el sábado"
  get quienVa(): string {
    return this.listas.map((l, i) => {
      const lugar = l.tipo === 'MAKRO' ? 'Makro' : 'al mercado';
      const cuando = new DatePipe('es-PE').transform(l.fecha, 'EEEE');
      return i === 0 ? `${l.apodoUsuario} va ${lugar === 'Makro' ? 'a Makro' : lugar} el ${cuando}` : `${l.apodoUsuario} ${lugar === 'Makro' ? 'a Makro' : 'al mercado'} el ${cuando}`;
    }).join(' · ');
  }

  // Para qué plato de la semana se compra
  para(i: ItemListaCompraListDTO): string {
    const platos = new Set(
      this.ingredientes
        .filter((g) => g.productoIdProducto === i.idProducto)
        .map((g) => g.platoIdPlato),
    );
    const nombres = [...new Set(this.platosMenu.filter((p) => platos.has(p.platoIdPlato)).map((p) => p.platoNombre))];
    if (!nombres.length) return 'Varios platos';
    return nombres.length > 2 ? `${nombres.slice(0, 2).join(', ')} y más` : nombres.join(', ');
  }

  // Marca o desmarca como comprado
  cambiar(i: ItemListaCompraListDTO): void {
    const dto: ItemListaCompraInsertDTO = {
      idItem: i.idItem,
      idLista: i.idLista,
      idProducto: i.idProducto,
      cantidad: i.cantidad,
      precioUnitario: i.precioUnitario,
      estado: i.estado === 'COMPRADO' ? 'PENDIENTE' : 'COMPRADO',
    };
    this.iS.update(dto).subscribe({
      next: () => { i.estado = dto.estado; this.cdr.detectChanges(); },
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo cambiar', 'error'),
    });
  }

  // La compra del mes: la arma o la completa, y la abre
  armarMakro(): void {
    if (this.armando) return;
    this.armando = true;
    this.lS.armarMakro().subscribe({
      next: (l) => { this.armando = false; this.router.navigate(['/compras/productos', l.idLista]); },
      error: (e) => { this.armando = false; this.notificar(e?.error?.message ?? 'No se pudo armar la lista de Makro', 'error'); this.cdr.detectChanges(); },
    });
  }

  nombreTipo(t: string): string {
    return t === 'MAKRO' ? 'Makro' : t === 'MERCADO' ? 'Mercado' : t.charAt(0) + t.slice(1).toLowerCase();
  }

  emoji(nombre: string): string {
    const n = nombre.toLowerCase();
    if (n.includes('pollo')) return '🍗';
    if (n.includes('arroz')) return '🍚';
    if (n.includes('pescado')) return '🐟';
    if (n.includes('lenteja') || n.includes('frejol') || n.includes('menestra')) return '🫘';
    if (n.includes('tomate')) return '🍅';
    if (n.includes('aceite')) return '🫒';
    if (n.includes('papel')) return '🧻';
    return '🛒';
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
}
