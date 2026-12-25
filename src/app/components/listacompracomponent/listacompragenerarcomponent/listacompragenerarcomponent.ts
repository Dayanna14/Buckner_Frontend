import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { MatIconModule } from '@angular/material/icon';
import { MenuSemanalDTO } from '../../../models/MenuSemanalDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { CalculoCompraDTO } from '../../../models/CalculoCompraDTO';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Usersservice } from '../../../services/usersservice';
import { Participacionservice } from '../../../services/participacionservice';
import { ParticipacionActividadDTO } from '../../../models/ParticipacionActividadDTO';
import { Ui } from '../../../services/uiservice';

// Lista de compras desde el menú (RF-75, RF-76 y RF-77)
@Component({
  selector: 'app-listacompragenerarcomponent',
  imports: [FormsModule, RouterLink, MatIconModule],
  templateUrl: './listacompragenerarcomponent.html',
  styleUrl: './listacompragenerarcomponent.css',
})
export class Listacompragenerarcomponent implements OnInit {
  // Estado con signals (zoneless): así no aparece NG0100 al llegar los datos
  menus = signal<MenuSemanalDTO[]>([]);
  idMenu = signal<number | null>(null);
  personas = signal<number | null>(null);
  calculo = signal<CalculoCompraDTO[]>([]);
  calculando = signal(false);
  creando = signal(false);
  cargando = signal(true);
  listas = signal<ListaCompraListDTO[]>([]);

  constructor(
    private mS: Menussemanalesservice,
    private lS: Listacompraservice,
    private uS: Usersservice,
    private pS: Participacionservice,
    private router: Router,
    private ui: Ui,
  ) {}

  ngOnInit(): void {
    forkJoin({
      u: this.uS.listarActivas().pipe(catchError(() => of([] as UsersListDTO[]))),
      m: this.mS.list().pipe(catchError(() => of([] as MenuSemanalDTO[]))),
      l: this.lS.list().pipe(catchError(() => of([] as ListaCompraListDTO[]))),
      p: this.pS.list().pipe(catchError(() => of([] as ParticipacionActividadDTO[]))),
    }).subscribe(({ u, m, l, p }) => {
      this.listas.set(l);
      // RF-76: por defecto, las residentes activas que comen de la cocina de la casa
      // (actividad COCINA activa). Si nadie la tiene registrada, se cuentan todas las activas.
      const comen = new Set(p.filter((x) => x.tipoActividad === 'COCINA' && x.activa).map((x) => x.idUsuario));
      const conCocina = u.filter((x) => comen.has(x.id)).length;
      this.personas.set((comen.size ? conCocina : u.length) || null);
      // Solo los menús aprobados o publicados sirven para comprar
      const menus = m.filter((x) => x.estado === 'APROBADO' || x.estado === 'PUBLICADO').sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio));
      this.menus.set(menus);
      this.idMenu.set(menus[0]?.idMenuSemanal ?? null);
      this.cargando.set(false);
      this.calcular();
    });
  }

  calcular(): void {
    const id = this.idMenu();
    if (!id) { this.calculo.set([]); return; }
    this.calculando.set(true);
    this.lS.calculo(id, this.personas()).subscribe({
      next: (c) => { this.calculo.set(c); this.calculando.set(false); },
      error: (e) => { this.calculo.set([]); this.calculando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo calcular'); },
    });
  }

  // La compra de un menú se hace el domingo anterior y solo hay una lista SEMANAL por domingo (igual que el backend)
  readonly yaExiste = computed<ListaCompraListDTO | null>(() => {
    const m = this.menus().find((x) => x.idMenuSemanal === this.idMenu());
    if (!m) return null;
    const d = new Date(m.fechaInicio + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    const domingo = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return this.listas().find((l) => l.tipo === 'SEMANAL' && l.fecha === domingo) ?? null;
  });

  readonly porComprar = computed(() => this.calculo().filter((c) => Number(c.cantidadPorComprar) > 0 && c.compra !== 'MAKRO'));
  readonly faltaMakro = computed(() => this.calculo().filter((c) => Number(c.cantidadPorComprar) > 0 && c.compra === 'MAKRO'));
  readonly alcanza = computed(() => this.calculo().filter((c) => Number(c.cantidadPorComprar) <= 0));

  crear(): void {
    const id = this.idMenu();
    if (!id) return;
    this.creando.set(true);
    this.lS.generar(id, this.personas()).subscribe({
      next: (l) => { this.ui.exito('Lista creada. Ajusta las cantidades si hace falta.'); this.router.navigate(['/compras/productos', l.idLista]); },
      error: (e) => { this.creando.set(false); this.ui.error(e?.error?.message ?? 'No se pudo crear la lista'); },
    });
  }

  semana(m: MenuSemanalDTO): string {
    const f = (v: string) => new Date(v + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    return `Semana del ${f(m.fechaInicio)} al ${f(m.fechaFin)}`;
  }

  num(v: number): string {
    return Number(v).toLocaleString('es-PE', { maximumFractionDigits: 2 });
  }
}
