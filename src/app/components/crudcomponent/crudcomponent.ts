import { Component, Input, OnInit, TemplateRef, ViewChild, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// ===== Cómo se describe un módulo =====
// Cada pantalla de módulo (Roles, Cargos, Egresos…) solo dice sus columnas, sus campos y qué servicio usa.
// Este componente arma la tabla, los filtros, el buscador, el panel Nuevo / Ver / Editar,
// las validaciones y la confirmación de eliminar, igual que en los mockups 05_modulo_*.

export interface Opcion {
  valor: any;
  texto: string;
}

export type TipoCampo = 'texto' | 'area' | 'fecha' | 'select' | 'si-no' | 'clave' | 'numero' | 'correo';

export interface Campo {
  campo: string;
  label: string;
  tipo: TipoCampo;
  requerido?: boolean;
  max?: number;        // largo máximo (el mismo de la columna en la base)
  min?: number;        // largo mínimo
  patron?: RegExp;
  mensajePatron?: string;
  opciones?: () => Opcion[];
  ayuda?: string;
  completo?: boolean;  // ocupa las 2 columnas del panel
  soloNuevo?: boolean; // solo aparece al registrar
  bloqueadoAlEditar?: boolean;
  generar?: () => string; // botón para proponer un valor (contraseña temporal)
  porDefecto?: () => any;
  oculto?: (valor: any, esNuevo: boolean) => boolean;
  sugerencias?: string[]; // lista para elegir o escribir (datalist)
}

export interface Columna {
  campo: string;
  titulo: string;
  tipo?: 'texto' | 'fecha' | 'chip' | 'si-no';
  valor?: (fila: any) => any;
  chip?: (fila: any) => string; // clase del chip: t-ok, t-mal, t-pen, t-rev, t-pro
}

export interface FiltroLista {
  texto: string; // "Activas", "Por usuaria"
  opciones: () => Opcion[];
  cumple: (fila: any, valor: any) => boolean;
}

export interface ConfigCrud {
  titulo: string;
  subtitulo: string;
  nuevoTexto: string;          // "Nueva usuaria"
  nombre: string;              // "usuaria" → "Editar usuaria"
  idCampo: string;             // "idCargo"
  columnas: Columna[];
  campos: Campo[];
  buscarEn: (fila: any) => string;
  filtros?: FiltroLista[];
  subtituloPanel?: (fila: any) => string;
  listar: () => Observable<any[]>;
  guardar: (obj: any, esNuevo: boolean) => Observable<any>;
  eliminar?: (fila: any) => Observable<any>;
  textoEliminar?: { titulo: string; detalle: string; boton: string };
  puedeEditar?: boolean;
  puedeCrear?: boolean;
  validar?: (valor: any, esNuevo: boolean) => string | null; // reglas entre campos (ej. fin ≥ inicio)
  mensajeGuardado?: (esNuevo: boolean, guardado: any) => string;
  nota?: string; // aviso fijo debajo de la lista
  icono?: string; // ícono de cada fila (mockup)
  volver?: { texto: string; ruta: string }; // enlace «< Configuración»
}

type Modo = 'cerrado' | 'nuevo' | 'ver' | 'editar';

@Component({
  selector: 'app-crud',
  imports: [RouterLink, ReactiveFormsModule, MatIconModule, MatTooltipModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './crudcomponent.html',
  styleUrl: './crudcomponent.css',
})
export class Crudcomponent implements OnInit {
  @Input({ required: true }) config!: ConfigCrud;

  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChild('dialogEliminar') dialogEliminar!: TemplateRef<any>;

  readonly filas = signal<any[]>([]);
  readonly cargando = signal(true);
  readonly texto = signal('');
  readonly valoresFiltro = signal<Record<number, any>>({});
  readonly pagina = signal(0);
  readonly porPagina = 8;

  modo = signal<Modo>('cerrado');
  seleccion = signal<any | null>(null);
  guardando = signal(false);
  errorGeneral = signal<string | null>(null);
  form = new FormGroup<Record<string, AbstractControl>>({});
  visibles: Record<string, boolean> = {};

  readonly filtradas = computed(() => {
    const t = this.normal(this.texto());
    const vf = this.valoresFiltro();
    return this.filas().filter((f) =>
      (!t || this.normal(this.config.buscarEn(f)).includes(t)) &&
      (this.config.filtros ?? []).every((fl, i) => vf[i] === undefined || vf[i] === '' || fl.cumple(f, vf[i])));
  });
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / this.porPagina)));
  readonly enPagina = computed(() => {
    const p = Math.min(this.pagina(), this.totalPaginas() - 1);
    return this.filtradas().slice(p * this.porPagina, (p + 1) * this.porPagina);
  });
  readonly paginas = computed(() => Array.from({ length: this.totalPaginas() }, (_, i) => i));
  readonly hayFiltro = computed(() => !!this.texto() || Object.values(this.valoresFiltro()).some((v) => v !== undefined && v !== ''));

  get panelAbierto(): boolean {
    return this.modo() !== 'cerrado';
  }

  ngOnInit(): void {
    this.cargar(true);
  }

  // ===== Lista =====
  cargar(revisarRuta = false): void {
    this.cargando.set(true);
    this.config.listar().subscribe({
      next: (lista) => {
        this.filas.set(lista ?? []);
        this.cargando.set(false);
        if (revisarRuta) this.abrirDesdeRuta();
      },
      error: (err) => {
        this.cargando.set(false);
        this.avisar(err?.error?.message ?? 'No se pudo cargar la lista.', 'error');
      },
    });
  }

  // /chicas/usuarias?nuevo=1 abre el panel Nuevo · ?editar=5 abre Editar · ?ver=5 abre Ver
  private abrirDesdeRuta(): void {
    const q = this.route.snapshot.queryParamMap;
    const id = Number(q.get('editar') ?? q.get('ver'));
    if (q.get('nuevo') && this.config.puedeCrear !== false) this.nuevo();
    else if (id) {
      const fila = this.filas().find((f) => f[this.config.idCampo] === id);
      if (fila) (q.get('editar') ? this.editar(fila) : this.ver(fila));
    }
  }

  buscar(v: string): void {
    this.texto.set(v);
    this.pagina.set(0);
  }

  filtrar(i: number, v: any): void {
    this.valoresFiltro.update((x) => ({ ...x, [i]: v }));
    this.pagina.set(0);
  }

  limpiarFiltros(): void {
    this.texto.set('');
    this.valoresFiltro.set({});
    this.pagina.set(0);
  }

  irPagina(p: number): void {
    if (p >= 0 && p < this.totalPaginas()) this.pagina.set(p);
  }

  valorColumna(fila: any, c: Columna): any {
    return c.valor ? c.valor(fila) : fila?.[c.campo];
  }

  // ===== Panel =====
  nuevo(): void {
    this.seleccion.set(null);
    this.armarForm(null);
    this.modo.set('nuevo');
  }

  ver(fila: any): void {
    this.seleccion.set(fila);
    this.modo.set('ver');
  }

  editar(fila: any): void {
    this.seleccion.set(fila);
    this.armarForm(fila);
    this.modo.set('editar');
  }

  cerrar(): void {
    this.modo.set('cerrado');
    this.seleccion.set(null);
    this.errorGeneral.set(null);
    // quita ?nuevo / ?editar de la dirección
    if (Object.keys(this.route.snapshot.queryParams).length) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
  }

  camposVisibles(): Campo[] {
    const esNuevo = this.modo() === 'nuevo';
    const v = this.form.getRawValue();
    return this.config.campos.filter((c) => (!c.soloNuevo || esNuevo) && !(c.oculto?.(v, esNuevo)));
  }

  camposVer(): Campo[] {
    return this.config.campos.filter((c) => c.tipo !== 'clave');
  }

  textoVer(c: Campo, fila: any): string {
    const v = fila?.[c.campo];
    if (v === null || v === undefined || v === '') return '—';
    if (c.tipo === 'si-no') return v ? 'Sí' : 'No';
    if (c.tipo === 'select') return c.opciones?.().find((o) => o.valor === v)?.texto ?? String(v);
    if (c.tipo === 'fecha') return this.fechaCorta(v);
    return String(v);
  }

  fechaCorta(v: string): string {
    const [a, m, d] = String(v).substring(0, 10).split('-');
    return d ? `${d}/${m}/${a}` : String(v);
  }

  private armarForm(fila: any | null): void {
    const controles: Record<string, AbstractControl> = {};
    const esNuevo = !fila;
    for (const c of this.config.campos) {
      if (c.soloNuevo && !esNuevo) continue;
      const v: ValidatorFn[] = [];
      if (c.requerido) v.push(c.tipo === 'texto' || c.tipo === 'area' || c.tipo === 'clave' || c.tipo === 'correo' ? this.noVacio : Validators.required);
      if (c.max) v.push(c.tipo === 'numero' ? Validators.max(c.max) : Validators.maxLength(c.max));
      if (c.min) v.push(c.tipo === 'numero' ? Validators.min(c.min) : Validators.minLength(c.min));
      if (c.tipo === 'correo') v.push(Validators.email);
      if (c.patron) v.push(Validators.pattern(c.patron));
      let inicial = fila ? fila[c.campo] : (c.porDefecto ? c.porDefecto() : (c.tipo === 'si-no' ? true : null));
      if (c.tipo === 'fecha' && inicial) inicial = String(inicial).substring(0, 10);
      if (c.tipo === 'texto' || c.tipo === 'area' || c.tipo === 'correo' || c.tipo === 'clave') inicial = inicial ?? '';
      controles[c.campo] = new FormControl({ value: inicial, disabled: !!(fila && c.bloqueadoAlEditar) }, v);
    }
    this.form = new FormGroup(controles);
    this.visibles = {};
    this.errorGeneral.set(null);
  }

  // Requerido que no acepta solo espacios (igual que @NotBlank del backend)
  private noVacio: ValidatorFn = (ctrl) =>
    ctrl.value === null || ctrl.value === undefined || String(ctrl.value).trim() === '' ? { required: true } : null;

  mal(campo: string): boolean {
    const c = this.form.get(campo);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  mensaje(c: Campo): string {
    const e = this.form.get(c.campo)?.errors ?? {};
    if (e['required']) return c.tipo === 'select' ? `Elige ${c.label.toLowerCase()}.` : `${c.label} es obligatorio.`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
    if (e['minlength']) return `Mínimo ${e['minlength'].requiredLength} caracteres.`;
    if (e['email']) return 'El correo no tiene un formato válido.';
    if (e['pattern']) return c.mensajePatron ?? 'El formato no es válido.';
    if (e['max']) return `No puede ser mayor que ${e['max'].max}.`;
    if (e['min']) return `No puede ser menor que ${e['min'].min}.`;
    return 'Revisa este campo.';
  }

  largo(campo: string): number {
    return String(this.form.get(campo)?.value ?? '').length;
  }

  cambiarSiNo(campo: string): void {
    const ctrl = this.form.get(campo);
    if (!ctrl || ctrl.disabled) return;
    ctrl.setValue(!ctrl.value);
    ctrl.markAsDirty();
  }

  generar(c: Campo): void {
    if (!c.generar) return;
    const ctrl = this.form.get(c.campo);
    ctrl?.setValue(c.generar());
    ctrl?.markAsTouched();
    this.visibles[c.campo] = true;
  }

  guardar(): void {
    this.form.markAllAsTouched();
    this.errorGeneral.set(null);
    if (this.form.invalid) {
      this.errorGeneral.set('Revisa los campos marcados en rojo.');
      return;
    }
    const esNuevo = this.modo() === 'nuevo';
    const valor = { ...(this.seleccion() ?? {}), ...this.form.getRawValue() };
    // textos sin espacios de más; vacíos opcionales viajan como null
    for (const c of this.config.campos) {
      if (typeof valor[c.campo] === 'string') {
        valor[c.campo] = c.tipo === 'clave' ? valor[c.campo] : valor[c.campo].trim();
        if (valor[c.campo] === '' && !c.requerido) valor[c.campo] = null;
      }
    }
    const regla = this.config.validar?.(valor, esNuevo);
    if (regla) {
      this.errorGeneral.set(regla);
      return;
    }
    this.guardando.set(true);
    this.config.guardar(valor, esNuevo).subscribe({
      next: (guardado) => {
        this.guardando.set(false);
        this.avisar(this.config.mensajeGuardado?.(esNuevo, guardado) ?? (esNuevo ? 'Se registró correctamente.' : 'Se guardaron los cambios.'), 'exito');
        this.cerrar();
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        // El backend explica el motivo (correo repetido, fechas que se cruzan…)
        this.errorGeneral.set(this.textoError(err, 'No se pudo guardar.'));
      },
    });
  }

  eliminar(fila: any): void {
    if (!this.config.eliminar) return;
    this.dialog.open(this.dialogEliminar, { width: '440px', panelClass: 'dlg-rb', data: fila })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.config.eliminar!(fila).subscribe({
          next: () => {
            this.avisar('Se eliminó correctamente.', 'exito');
            if (this.seleccion()?.[this.config.idCampo] === fila[this.config.idCampo]) this.cerrar();
            this.cargar();
          },
          error: (err) => this.avisar(this.textoError(err, 'No se pudo eliminar.'), 'error'),
        });
      });
  }

  private textoError(err: any, porDefecto: string): string {
    const e = err?.error;
    if (e?.message) return e.message;
    if (e && typeof e === 'object') {
      const primero = Object.values(e).find((x) => typeof x === 'string');
      if (primero) return String(primero);
    }
    if (err?.status === 0) return 'No hay conexión con el servidor.';
    if (err?.status === 403) return 'No tienes permiso para hacer esto.';
    return porDefecto;
  }

  avisar(texto: string, tipo: 'exito' | 'error'): void {
    this.snack.open(texto, 'Cerrar', { duration: 4500, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private normal(s: string): string {
    return (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // ===== Vista en filas (mockup) =====
  get columnasChip(): Columna[] {
    return this.config.columnas.filter((c, i) => i > 0 && (c.tipo === 'chip' || c.tipo === 'si-no'));
  }

  titulo(f: any): string {
    const c = this.config.columnas[0];
    return c ? String(this.valorColumna(f, c) ?? '—') : '—';
  }

  // El resto de columnas, en una línea: «Va sola · 7 puntos»
  detalle(f: any): string {
    return this.config.columnas.slice(1).filter((c) => c.tipo !== 'chip' && c.tipo !== 'si-no').map((c) => {
      const v = this.valorColumna(f, c);
      if (v === null || v === undefined || v === '') return '';
      return c.tipo === 'fecha' ? `${c.titulo}: ${this.fechaCorta(v)}` : String(v);
    }).filter(Boolean).join(' · ');
  }
}
