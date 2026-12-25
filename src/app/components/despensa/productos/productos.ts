import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Pestanascomponent, PESTANAS_DESPENSA } from '../../pestanascomponent/pestanascomponent';
import { Productosservice } from '../../../services/productosservice';
import { Productosrestriccionservice } from '../../../services/productosrestriccionservice';
import { Restriccionservice } from '../../../services/restriccionservice';
import { Openfoodfactsservice } from '../../../services/openfoodfactsservice';
import { Loginservice } from '../../../services/loginservice';
import { LUGARES_COMPRA, ProductoDTO } from '../../../models/ProductoDTO';
import { ProductoRestriccionDTO } from '../../../models/ProductoRestriccionDTO';
import { RestriccionAlimentariaDTO } from '../../../models/RestriccionAlimentariaDTO';
import { CATEGORIAS_PRODUCTO, Choques, GrupoRestriccion, UNIDADES, agrupar, cant, iconoCategoria, num, porAgotarse, usuariasTexto } from '../../cocina/cocina-util';
import { textoError } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

// Mockup 03_delegada_05: Productos (catálogo de la despensa y sus restricciones)
@Component({
  selector: 'app-productos',
  imports: [Mascotacomponent, FormsModule, MatIconModule, MatTooltipModule, MatDialogModule, Pestanascomponent],
  templateUrl: './productos.html',
  styleUrl: './productos.css',
})
export class Productoscomponent implements OnInit {
  private readonly pS = inject(Productosservice);
  private readonly prS = inject(Productosrestriccionservice);
  private readonly rS = inject(Restriccionservice);
  private readonly off = inject(Openfoodfactsservice);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly pestanas = PESTANAS_DESPENSA;
  readonly cant = cant;
  readonly num = num;
  readonly bajo = porAgotarse;
  readonly iconoCat = iconoCategoria;
  readonly nUsuarias = usuariasTexto;
  readonly categoriasSug = CATEGORIAS_PRODUCTO;
  readonly unidades = UNIDADES;
  @ViewChild('dlgProducto') dlgProducto!: TemplateRef<any>;

  cargando = signal(true);
  productos = signal<ProductoDTO[]>([]);
  vinculos = signal<ProductoRestriccionDTO[]>([]);
  restricciones = signal<RestriccionAlimentariaDTO[]>([]);
  texto = signal('');
  categoria = signal('');
  idSel = signal<number | null>(null);
  ocupado = signal(false);

  readonly categorias = computed(() => [...new Set(this.productos().map((p) => p.categoria))].sort());
  readonly filtrados = computed(() => {
    const t = this.normal(this.texto().trim());
    return this.productos().filter((p) => (!this.categoria() || p.categoria === this.categoria())
      && (!t || this.normal(p.nombre).includes(t) || (p.codigoBarras ?? '') === t));
  });
  readonly sel = computed(() => this.productos().find((p) => p.idProducto === this.idSel()) ?? null);
  readonly noApto = computed(() => Choques.deProducto(this.idSel(), this.vinculos(), this.restricciones()));
  // Restricciones de la casa (activas) que aún no están vinculadas a este producto
  readonly porVincular = computed(() => {
    const ya = new Set(this.noApto().map((g) => g.clave));
    return agrupar(this.restricciones().filter((r) => r.activa !== false)).filter((g) => !ya.has(g.clave));
  });
  vincularClave = '';

  // Formulario del diálogo
  form: ProductoDTO = new ProductoDTO();
  readonly lugares = LUGARES_COMPRA;
  lugar(p: ProductoDTO): string { return this.lugares.find((l) => l.valor === p.compra)?.texto ?? ''; }
  esNuevo = true;
  errores: Record<string, string> = {};
  errorDlg = signal<string | null>(null);
  buscandoOff = signal(false);
  private ref: MatDialogRef<any> | null = null;

  ngOnInit(): void {
    this.cargar();
    const q = this.route.snapshot.queryParamMap;
    if (q.get('nuevo')) setTimeout(() => this.nuevo());
  }

  cargar(): void {
    forkJoin({ p: this.pS.list(), v: this.prS.list(), r: this.rS.list() }).subscribe({
      next: ({ p, v, r }) => {
        this.productos.set(p.sort((a, b) => Number(b.activo) - Number(a.activo) || Number(porAgotarse(b)) - Number(porAgotarse(a)) || a.nombre.localeCompare(b.nombre)));
        this.vinculos.set(v);
        this.restricciones.set(r);
        if (!this.sel() && this.productos().length) this.idSel.set(this.productos()[0].idProducto);
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los productos.')); },
    });
  }

  private normal(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  diasQueQuedan(p: ProductoDTO): string {
    if (!p.consumoDiario) return '';
    const d = Number(p.stockEstimado) / Number(p.consumoDiario);
    return d < 1 ? ' · se acaba hoy' : ` · alcanza para ~${Math.floor(d)} día${Math.floor(d) === 1 ? '' : 's'}`;
  }

  // ===== Activo / inactivo =====
  cambiarActivo(): void {
    const p = this.sel();
    if (!p || this.ocupado()) return;
    this.ocupado.set(true);
    this.pS.update({ ...p, activo: !p.activo }).subscribe({
      next: (g) => {
        this.productos.update((l) => l.map((x) => (x.idProducto === p.idProducto ? { ...x, ...g } : x)));
        this.ocupado.set(false);
        this.ui.exito(p.activo ? `${p.nombre} quedó inactivo: ya no aparece en las listas.` : `${p.nombre} está activo.`);
      },
      error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo guardar.')); },
    });
  }

  // ===== No apto para =====
  vincular(): void {
    const p = this.sel();
    const g = this.porVincular().find((x) => x.clave === this.vincularClave);
    if (!p || !g) { this.ui.error('Elige una restricción.'); return; }
    forkJoin(g.ids.map((id) => this.prS.insert({ idProductoRestriccion: null, idProducto: p.idProducto, idRestriccion: id }))).subscribe({
      next: () => { this.vincularClave = ''; this.recargarVinculos(); this.ui.exito(`${p.nombre} ya no se recomendará para ${g.descripcion.toLowerCase()} (${usuariasTexto(g.usuarias.length)}).`); },
      error: (e) => { this.recargarVinculos(); this.ui.error(textoError(e, 'No se pudo vincular.')); },
    });
  }

  desvincular(g: GrupoRestriccion): void {
    const p = this.sel();
    if (!p) return;
    const ids = this.vinculos().filter((v) => v.idProducto === p.idProducto && g.ids.includes(v.idRestriccion!));
    this.ui.confirmar({ titulo: '¿Quitar esta restricción?', detalle: `${p.nombre} volverá a ser apto para ${g.descripcion.toLowerCase()}.`, boton: 'Sí, quitar', peligro: true }).subscribe((si) => {
      if (!si) return;
      forkJoin(ids.map((v) => this.prS.delete(v.idProductoRestriccion!))).subscribe({
        next: () => { this.recargarVinculos(); this.ui.exito('Restricción quitada.'); },
        error: (e) => { this.recargarVinculos(); this.ui.error(textoError(e, 'No se pudo quitar.')); },
      });
    });
  }

  private recargarVinculos(): void {
    this.prS.list().subscribe((v) => this.vinculos.set(v));
  }

  // ===== Nuevo / editar =====
  nuevo(): void {
    this.esNuevo = true;
    this.form = { ...new ProductoDTO(), categoria: this.categoria() || 'Abarrotes', unidad: 'kg' };
    if (/^\d{6,14}$/.test(this.texto().trim())) this.form.codigoBarras = this.texto().trim();
    this.abrirDlg();
  }

  editar(p: ProductoDTO): void {
    this.esNuevo = false;
    this.form = { ...p };
    this.abrirDlg();
  }

  private abrirDlg(): void {
    this.errores = {};
    this.errorDlg.set(null);
    this.ref = this.dialog.open(this.dlgProducto, { width: '560px', maxWidth: '94vw', panelClass: 'dlg-rb' });
  }

  // Open Food Facts (código abierto): con el código de barras propone nombre y categoría
  buscarCodigo(): void {
    const c = (this.form.codigoBarras ?? '').trim();
    if (!/^\d{6,14}$/.test(c)) { this.errores = { ...this.errores, codigoBarras: 'Escribe el código (solo números).' }; return; }
    this.buscandoOff.set(true);
    this.off.buscar(c).subscribe({
      next: (r) => {
        this.buscandoOff.set(false);
        if (!r) { this.ui.error('No se encontró ese código en Open Food Facts. Escribe el nombre a mano.'); return; }
        if (!this.form.nombre) this.form.nombre = r.nombre;
        if (r.categoria) this.form.categoria = r.categoria;
        this.ui.exito(`Encontrado: ${r.nombre}${r.marca ? ' · ' + r.marca : ''}.`);
      },
      error: () => { this.buscandoOff.set(false); this.ui.error('No se pudo consultar Open Food Facts.'); },
    });
  }

  private validar(): boolean {
    const f = this.form, e: Record<string, string> = {};
    f.nombre = (f.nombre ?? '').trim();
    f.categoria = (f.categoria ?? '').trim();
    f.unidad = (f.unidad ?? '').trim();
    f.codigoBarras = (f.codigoBarras ?? '').trim() || null;
    if (!f.nombre) e['nombre'] = 'Escribe el nombre.';
    else if (f.nombre.length > 100) e['nombre'] = 'Máximo 100 caracteres.';
    else if (this.productos().some((x) => x.idProducto !== f.idProducto && x.nombre.trim().toLowerCase() === f.nombre.toLowerCase())) e['nombre'] = 'Ya existe un producto con ese nombre.';
    if (!f.categoria) e['categoria'] = 'Escribe la categoría.';
    else if (f.categoria.length > 50) e['categoria'] = 'Máximo 50 caracteres.';
    if (!f.compra) e['compra'] = 'Elige dónde se compra.';
    if (!f.unidad) e['unidad'] = 'Elige la unidad.';
    else if (f.unidad.length > 20) e['unidad'] = 'Máximo 20 caracteres.';
    if (this.esNuevo && (f.stockEstimado == null || (f.stockEstimado as any) === '')) e['stockEstimado'] = 'Escribe cuánto hay ahora (0 si no hay).';
    for (const c of ['stockEstimado', 'stockMinimo', 'consumoDiario'] as const) {
      if (f[c] != null && (f[c] as any) !== '' && Number(f[c]) < 0) e[c] = 'No puede ser negativo.';
    }
    if (f.codigoBarras && !/^\d{6,14}$/.test(f.codigoBarras)) e['codigoBarras'] = 'Solo números (de 6 a 14 dígitos).';
    else if (f.codigoBarras && this.productos().some((x) => x.idProducto !== f.idProducto && x.codigoBarras === f.codigoBarras)) e['codigoBarras'] = 'Otro producto ya tiene ese código.';
    this.errores = e;
    return !Object.keys(e).length;
  }

  guardar(): void {
    this.errorDlg.set(null);
    if (!this.validar()) return;
    const vacio = (v: any) => (v === '' || v == null ? null : Number(v));
    const obj: ProductoDTO = { ...this.form, stockEstimado: Number(this.form.stockEstimado ?? 0), stockMinimo: vacio(this.form.stockMinimo), consumoDiario: vacio(this.form.consumoDiario) };
    const pet = this.esNuevo ? this.pS.insert({ ...obj, idProducto: null, activo: true }) : this.pS.update(obj);
    pet.subscribe({
      next: (g) => {
        this.ref?.close();
        this.ui.exito(this.esNuevo ? `${g.nombre} se agregó a la despensa.` : 'Producto actualizado.');
        this.idSel.set(g.idProducto);
        this.cargar();
      },
      error: (e) => this.errorDlg.set(textoError(e, 'No se pudo guardar el producto.')),
    });
  }

  eliminar(): void {
    const p = this.sel();
    if (!p) return;
    this.ui.confirmar({ titulo: '¿Eliminar este producto?', detalle: 'Si ya tiene movimientos o está en recetas, mejor desactívalo para no perder el historial.', boton: 'Sí, eliminar', peligro: true }).subscribe((si) => {
      if (!si) return;
      this.pS.delete(p.idProducto!).subscribe({
        next: () => { this.idSel.set(null); this.ui.exito('Producto eliminado.'); this.cargar(); },
        error: (e) => this.ui.error(textoError(e, 'No se pudo eliminar: ya tiene movimientos o recetas. Desactívalo.')),
      });
    });
  }
}
