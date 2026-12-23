import { Component, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, concatMap, forkJoin, from, of, switchMap, toArray } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Pestanascomponent, PESTANAS_COCINA } from '../../pestanascomponent/pestanascomponent';
import { Platosservice } from '../../../services/platosservice';
import { Versionesservice } from '../../../services/versionesservice';
import { Ingredientesservice } from '../../../services/ingredientesservice';
import { Productosservice } from '../../../services/productosservice';
import { Productosrestriccionservice } from '../../../services/productosrestriccionservice';
import { Restriccionservice } from '../../../services/restriccionservice';
import { Platosdelmenuservice } from '../../../services/platosdelmenuservice';
import { Loginservice } from '../../../services/loginservice';
import { PlatoDTO } from '../../../models/PlatoDTO';
import { VersionRecetaDTO } from '../../../models/VersionRecetaDTO';
import { IngredienteDTO } from '../../../models/IngredienteDTO';
import { ProductoDTO } from '../../../models/ProductoDTO';
import { ProductoRestriccionDTO } from '../../../models/ProductoRestriccionDTO';
import { RestriccionAlimentariaDTO } from '../../../models/RestriccionAlimentariaDTO';
import { PlatoDelMenuDTO } from '../../../models/PlatoDelMenuDTO';
import { Choques, PROTEINAS, cant, iconoProteina } from '../cocina-util';
import { hoyISO, textoError } from '../../usuarioscomponent/usuarias-util';
import { Ui } from '../../../services/uiservice';
import { videoDe } from '../videos-util';

// Mockup 03_delegada_04: Platos y recetas (cada cambio de receta es una versión nueva)
@Component({
  selector: 'app-platosrecetas',
  imports: [FormsModule, MatIconModule, MatTooltipModule, MatDialogModule, Pestanascomponent],
  templateUrl: './platosrecetas.html',
  styleUrl: './platosrecetas.css',
})
export class Platosrecetascomponent implements OnInit {
  // Link al video de cómo se prepara (si el plato tiene)
  readonly video = videoDe;
  private readonly pS = inject(Platosservice);
  private readonly vS = inject(Versionesservice);
  private readonly iS = inject(Ingredientesservice);
  private readonly prodS = inject(Productosservice);
  private readonly prS = inject(Productosrestriccionservice);
  private readonly rS = inject(Restriccionservice);
  private readonly pmS = inject(Platosdelmenuservice);
  private readonly dialog = inject(MatDialog);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);
  readonly pestanas = PESTANAS_COCINA;
  readonly icono = iconoProteina;
  readonly cant = cant;
  readonly proteinasSug = PROTEINAS;
  @ViewChild('dlgPlato') dlgPlato!: TemplateRef<any>;
  @ViewChild('dlgIngrediente') dlgIngrediente!: TemplateRef<any>;

  cargando = signal(true);
  platos = signal<PlatoDTO[]>([]);
  versiones = signal<VersionRecetaDTO[]>([]);
  ingredientes = signal<IngredienteDTO[]>([]);
  productos = signal<ProductoDTO[]>([]);
  vinculos = signal<ProductoRestriccionDTO[]>([]);
  restricciones = signal<RestriccionAlimentariaDTO[]>([]);
  enMenus = signal<PlatoDelMenuDTO[]>([]);
  texto = signal('');
  proteina = signal('');
  idSel = signal<number | null>(null);
  idVer = signal<number | null>(null);
  ocupado = signal(false);

  readonly proteinas = computed(() => [...new Set(this.platos().map((p) => p.tipoProteina))].sort());
  readonly filtrados = computed(() => {
    const t = this.texto().trim().toLowerCase();
    return this.platos().filter((p) => (!this.proteina() || p.tipoProteina === this.proteina()) && (!t || p.nombre.toLowerCase().includes(t)));
  });
  readonly sel = computed(() => this.platos().find((p) => p.idPlato === this.idSel()) ?? null);
  readonly versionesSel = computed(() => this.versiones().filter((v) => v.idPlato === this.idSel()).sort((a, b) => b.version - a.version));
  readonly vigente = computed(() => this.versionesSel().find((v) => v.estado === 'VIGENTE') ?? null);
  readonly ver = computed(() => this.versionesSel().find((v) => v.idVersion === this.idVer()) ?? this.vigente() ?? this.versionesSel()[0] ?? null);
  readonly ingVer = computed(() => {
    const v = this.ver();
    return v ? this.ingredientes().filter((i) => i.idVersion === v.idVersion).sort((a, b) => (a.nombreProducto ?? '').localeCompare(b.nombreProducto ?? '')) : [];
  });
  readonly usadaEnMenus = computed(() => !!this.ver() && this.enMenus().some((pm) => pm.idVersion === this.ver()!.idVersion));
  // Se puede cambiar la receta: versión VIGENTE que todavía no salió en ningún menú (o el plato aún no tiene receta)
  readonly editable = computed(() => !this.ver() || (this.ver()!.estado === 'VIGENTE' && !this.usadaEnMenus()));

  // Diálogo plato
  formPlato: PlatoDTO = new PlatoDTO();
  platoNuevo = true;
  // Diálogo ingrediente
  formIng: IngredienteDTO = new IngredienteDTO();
  ingNuevo = true;
  errores: Record<string, string> = {};
  errorDlg = signal<string | null>(null);
  private ref: MatDialogRef<any> | null = null;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    forkJoin({
      p: this.pS.list(), v: this.vS.list(), i: this.iS.list(), pr: this.prodS.list(),
      pv: this.prS.list().pipe(catchError(() => of([] as ProductoRestriccionDTO[]))),
      r: this.rS.list().pipe(catchError(() => of([] as RestriccionAlimentariaDTO[]))),
      pm: this.pmS.list().pipe(catchError(() => of([] as PlatoDelMenuDTO[]))),
    }).subscribe({
      next: ({ p, v, i, pr, pv, r, pm }) => {
        this.platos.set(p.sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre)));
        this.versiones.set(v);
        this.ingredientes.set(i);
        this.productos.set(pr);
        this.vinculos.set(pv);
        this.restricciones.set(r);
        this.enMenus.set(pm);
        if (!this.sel() && this.platos().length) this.idSel.set(this.platos()[0].idPlato);
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar los platos.')); },
    });
  }

  elegir(p: PlatoDTO): void {
    this.idSel.set(p.idPlato);
    this.idVer.set(null);
  }

  noAptoPara(idProducto: number | null): string[] {
    return Choques.deProducto(idProducto, this.vinculos(), this.restricciones().filter((r) => r.activa !== false)).map((g) => g.descripcion);
  }

  vecesEnMenu(): number {
    return this.enMenus().filter((pm) => pm.idPlato === this.idSel()).length;
  }

  // ===== Plato =====
  nuevoPlato(): void {
    this.platoNuevo = true;
    this.formPlato = { ...new PlatoDTO(), tipoProteina: this.proteina() || 'Pollo' };
    this.abrir(this.dlgPlato);
  }

  editarPlato(): void {
    const p = this.sel();
    if (!p) return;
    this.platoNuevo = false;
    this.formPlato = { ...p };
    this.abrir(this.dlgPlato);
  }

  guardarPlato(): void {
    const f = this.formPlato, e: Record<string, string> = {};
    f.nombre = (f.nombre ?? '').trim();
    f.tipoProteina = (f.tipoProteina ?? '').trim();
    if (!f.nombre) e['nombre'] = 'Escribe el nombre del plato.';
    else if (f.nombre.length > 100) e['nombre'] = 'Máximo 100 caracteres.';
    else if (this.platos().some((x) => x.idPlato !== f.idPlato && x.nombre.trim().toLowerCase() === f.nombre.toLowerCase())) e['nombre'] = 'Ya existe un plato con ese nombre.';
    if (!f.tipoProteina) e['tipoProteina'] = 'Escribe la proteína.';
    else if (f.tipoProteina.length > 50) e['tipoProteina'] = 'Máximo 50 caracteres.';
    this.errores = e;
    if (Object.keys(e).length) return;
    const pet = this.platoNuevo ? this.pS.insert({ ...f, idPlato: null, activo: true, sugeridoPorIa: false }) : this.pS.update(f);
    pet.subscribe({
      next: (g) => {
        this.ref?.close();
        this.ui.exito(this.platoNuevo ? `${g.nombre} se agregó. Ahora agrégale sus ingredientes.` : 'Plato actualizado.');
        this.idSel.set(g.idPlato);
        this.idVer.set(null);
        this.cargar();
      },
      error: (err) => this.errorDlg.set(textoError(err, 'No se pudo guardar el plato.')),
    });
  }

  cambiarActivo(): void {
    const p = this.sel();
    if (!p || this.ocupado()) return;
    this.ocupado.set(true);
    this.pS.update({ ...p, activo: !p.activo }).subscribe({
      next: (g) => {
        this.platos.update((l) => l.map((x) => (x.idPlato === p.idPlato ? { ...x, ...g } : x)));
        this.ocupado.set(false);
        this.ui.exito(p.activo ? `${p.nombre} quedó inactivo: ya no se puede poner en el menú.` : `${p.nombre} está activo.`);
      },
      error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo guardar.')); },
    });
  }

  eliminarPlato(): void {
    const p = this.sel();
    if (!p) return;
    this.ui.confirmar({ titulo: '¿Eliminar este plato?', detalle: 'Si ya estuvo en algún menú, mejor desactívalo para no perder el historial.', boton: 'Sí, eliminar', peligro: true }).subscribe((si) => {
      if (!si) return;
      this.pS.delete(p.idPlato!).subscribe({
        next: () => { this.idSel.set(null); this.ui.exito('Plato eliminado.'); this.cargar(); },
        error: (e) => this.ui.error(textoError(e, 'No se pudo eliminar: ya tiene recetas o estuvo en menús. Desactívalo.')),
      });
    });
  }

  // ===== Versiones =====
  // Nueva versión: copia los ingredientes de la vigente; la anterior queda REEMPLAZADA (historial)
  nuevaVersion(): void {
    const p = this.sel();
    if (!p) return;
    const base = this.vigente() ?? this.versionesSel()[0] ?? null;
    const numero = (this.versionesSel()[0]?.version ?? 0) + 1;
    const copiar = base ? this.ingredientes().filter((i) => i.idVersion === base.idVersion) : [];
    this.ui.confirmar({
      titulo: `¿Crear la versión ${numero}?`,
      detalle: (base ? `Se copia la versión ${base.version} con sus ${copiar.length} ingrediente(s) y desde hoy se usa la nueva. ` : '') + 'La versión anterior queda como historial.',
      boton: 'Sí, crear',
    }).subscribe((si) => {
      if (!si) return;
      this.ocupado.set(true);
      this.vS.insert({ idVersion: null, idPlato: p.idPlato, version: numero, fechaInicio: hoyISO(), estado: 'VIGENTE' }).pipe(
        switchMap((v) => (copiar.length
          ? from(copiar).pipe(concatMap((i) => this.iS.insert({ ...i, idIngrediente: null, idVersion: v.idVersion })), toArray(), switchMap(() => of(v)))
          : of(v))),
      ).subscribe({
        next: (v) => { this.ocupado.set(false); this.idVer.set(v.idVersion); this.ui.exito(`Versión ${numero} creada. Ya puedes cambiar sus ingredientes.`); this.cargar(); },
        error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo crear la versión.')); this.cargar(); },
      });
    });
  }

  // ===== Ingredientes =====
  nuevoIngrediente(): void {
    this.ingNuevo = true;
    this.formIng = { ...new IngredienteDTO(), idPlato: this.idSel(), idVersion: this.ver()?.idVersion ?? null, cantidadPorPersona: null as any };
    this.abrir(this.dlgIngrediente);
  }

  editarIngrediente(i: IngredienteDTO): void {
    this.ingNuevo = false;
    this.formIng = { ...i };
    this.abrir(this.dlgIngrediente);
  }

  unidadIng(): string {
    return this.productos().find((p) => p.idProducto === this.formIng.idProducto)?.unidad ?? '';
  }

  productosParaIng(): ProductoDTO[] {
    return this.productos().filter((p) => p.activo || p.idProducto === this.formIng.idProducto).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  guardarIngrediente(): void {
    const f = this.formIng, e: Record<string, string> = {};
    if (!f.idProducto) e['producto'] = 'Elige el producto.';
    else if (this.ingVer().some((i) => i.idIngrediente !== f.idIngrediente && i.idProducto === f.idProducto)) e['producto'] = 'Ese producto ya está en la receta.';
    if (f.cantidadPorPersona == null || (f.cantidadPorPersona as any) === '' || !(Number(f.cantidadPorPersona) > 0)) e['cantidad'] = 'La cantidad por persona debe ser mayor que 0.';
    this.errores = e;
    if (Object.keys(e).length) return;
    const obj: IngredienteDTO = { ...f, cantidadPorPersona: Number(f.cantidadPorPersona) };
    const pet: Observable<IngredienteDTO> = this.ingNuevo ? this.iS.insert({ ...obj, idIngrediente: null }) : this.iS.update(obj);
    pet.subscribe({
      next: (g) => {
        this.ref?.close();
        this.ui.exito(this.ingNuevo ? `${g.nombreProducto ?? 'Ingrediente'} agregado a la receta.` : 'Ingrediente actualizado.');
        if (!this.ver() && g.idVersion) this.idVer.set(g.idVersion);
        this.cargar();
      },
      error: (err) => this.errorDlg.set(textoError(err, 'No se pudo guardar el ingrediente.')),
    });
  }

  eliminarIngrediente(i: IngredienteDTO): void {
    this.ui.confirmar({ titulo: '¿Quitar este ingrediente?', detalle: `${i.nombreProducto} sale de la receta.`, boton: 'Sí, quitar', peligro: true }).subscribe((si) => {
      if (!si) return;
      this.iS.delete(i.idIngrediente!).subscribe({
        next: () => { this.ingredientes.update((l) => l.filter((x) => x.idIngrediente !== i.idIngrediente)); this.ui.exito('Ingrediente quitado.'); },
        error: (e) => this.ui.error(textoError(e, 'No se pudo quitar.')),
      });
    });
  }

  private abrir(t: TemplateRef<any>): void {
    this.errores = {};
    this.errorDlg.set(null);
    this.ref = this.dialog.open(t, { width: '520px', maxWidth: '94vw', panelClass: 'dlg-rb' });
  }
}
