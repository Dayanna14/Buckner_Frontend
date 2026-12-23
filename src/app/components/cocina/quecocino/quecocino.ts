import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { Platosservice } from '../../../services/platosservice';
import { Versionesservice } from '../../../services/versionesservice';
import { Ingredientesservice } from '../../../services/ingredientesservice';
import { Productosservice } from '../../../services/productosservice';
import { Platosdelmenuservice } from '../../../services/platosdelmenuservice';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { DatosQueCocino, PlatoPosible, esBasico, haceCuanto, platosPosibles } from '../quecocino-util';
import { iconoProteina } from '../cocina-util';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

const GUARDADO = 'rb-que-cocino';

// «¿Qué cocino?»: marcas lo que hay en la cocina y te dice qué platos del recetario salen
@Component({
  selector: 'app-quecocino',
  imports: [FormsModule, RouterLink, MatIconModule, Mascotacomponent],
  templateUrl: './quecocino.html',
  styleUrl: './quecocino.css',
})
export class Quecocinocomponent implements OnInit {
  private readonly pS = inject(Platosservice);
  private readonly vS = inject(Versionesservice);
  private readonly iS = inject(Ingredientesservice);
  private readonly prodS = inject(Productosservice);
  private readonly pmS = inject(Platosdelmenuservice);
  readonly icono = iconoProteina;
  readonly haceCuanto = (f: string | null) => haceCuanto(f, hoyISO());

  cargando = signal(true);
  error = signal('');
  datos = signal<DatosQueCocino | null>(null);
  productos = signal<ProductoDTO[]>([]);
  hay = signal<Set<number>>(new Set());
  buscar = signal('');
  verTodos = signal(false);

  // Solo los productos que se usan en alguna receta, sin los básicos (sal, aceite…)
  readonly usados = computed(() => {
    const d = this.datos();
    if (!d) return [] as ProductoDTO[];
    const ids = new Set(d.ingredientes.map((i) => i.idProducto));
    return this.productos().filter((p) => ids.has(p.idProducto) && !esBasico(p.nombre)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  });
  readonly filtrados = computed(() => {
    const t = this.buscar().trim().toLowerCase();
    const l = t ? this.usados().filter((p) => p.nombre.toLowerCase().includes(t)) : this.usados();
    // Lo marcado va arriba para que se vea qué elegiste
    return [...l].sort((a, b) => Number(this.hay().has(b.idProducto!)) - Number(this.hay().has(a.idProducto!)));
  });
  readonly visibles = computed(() => (this.verTodos() || this.buscar() ? this.filtrados() : this.filtrados().slice(0, 24)));
  readonly resultados = computed<PlatoPosible[]>(() => {
    const d = this.datos();
    return d && this.hay().size ? platosPosibles(d, this.hay()).filter((p) => p.tengo.length > 0).slice(0, 6) : [];
  });

  ngOnInit(): void {
    forkJoin({ platos: this.pS.list(), versiones: this.vS.list(), ingredientes: this.iS.list(), productos: this.prodS.list(), enMenus: this.pmS.list() }).subscribe({
      next: (r) => {
        this.datos.set({ platos: r.platos, versiones: r.versiones, ingredientes: r.ingredientes, enMenus: r.enMenus });
        this.productos.set(r.productos.filter((p) => p.activo !== false));
        // Lo último que marcó en este equipo; si no, lo que la despensa dice que hay
        let ids: number[] = [];
        try { ids = JSON.parse(localStorage.getItem(GUARDADO) ?? '[]'); } catch { ids = []; }
        if (!ids.length) ids = r.productos.filter((p) => (p.stockEstimado ?? 0) > 0).map((p) => p.idProducto!);
        this.hay.set(new Set(ids));
        this.cargando.set(false);
      },
      error: () => { this.error.set('No se pudo cargar el recetario. Prueba otra vez.'); this.cargando.set(false); },
    });
  }

  cambiar(id: number | null): void {
    if (id == null) return;
    const s = new Set(this.hay());
    s.has(id) ? s.delete(id) : s.add(id);
    this.hay.set(s);
    localStorage.setItem(GUARDADO, JSON.stringify([...s]));
  }

  limpiar(): void {
    this.hay.set(new Set());
    localStorage.removeItem(GUARDADO);
  }
}
