import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, firstValueFrom, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { CategoriaGastoListDTO } from '../../../models/CategoriaGastoListDTO';
import { ComprobanteListDTO } from '../../../models/ComprobanteListDTO';
import { ListaCompraListDTO } from '../../../models/ListaCompraListDTO';
import { ComprobanteRepetidoDTO, GastoRegistradoDTO, RegistroGastoDTO } from '../../../models/RegistroGastoDTO';
import { Categoriagastoservice } from '../../../services/categoriagastoservice';
import { Cloudinaryservice } from '../../../services/cloudinaryservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { FotoLista, Lectorservice } from '../../../services/lectorservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Loginservice } from '../../../services/loginservice';
import { Ui } from '../../../services/uiservice';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { CompraProductoDTO } from '../../../models/CompraProductoDTO';
import { Comprobanteproductoscomponent } from '../comprobanteproductoscomponent/comprobanteproductoscomponent';
import { Renglon, leerRenglones } from '../productos-util';
import { Dato, Lectura, RUC_BUCKNER, grupoSugerido, lecturaVacia, rucValido } from '../lectura-util';

type Paso = 'inicio' | 'preparando' | 'foto' | 'leyendo' | 'datos' | 'productos' | 'listo' | 'repetido';
// Grupos que casi siempre son de la compra de la semana
const DE_LA_SEMANA = ['Alimentación', 'Aseo, vivienda y vestido'];

// Subir comprobante: la foto crea el gasto (Figma: Usuaria · Gastos 1 a 7)
@Component({
  selector: 'app-comprobantesubircomponent',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, MatIconModule, Comprobanteproductoscomponent],
  templateUrl: './comprobantesubircomponent.html',
  styleUrl: './comprobantesubircomponent.css',
})
export class Comprobantesubircomponent implements OnInit, OnDestroy {
  private readonly cS = inject(Comprobanteservice);
  private readonly cgS = inject(Categoriagastoservice);
  private readonly lS = inject(Listacompraservice);
  private readonly cloud = inject(Cloudinaryservice);
  private readonly lector = inject(Lectorservice);
  private readonly ruta = inject(ActivatedRoute);
  private readonly ui = inject(Ui);
  readonly esAdmin = inject(Loginservice).hasAnyRole(['ADMIN']);

  paso = signal<Paso>('inicio');
  grupos = signal<CategoriaGastoListDTO[]>([]);
  listas = signal<ListaCompraListDTO[]>([]);
  mios = signal<ComprobanteListDTO[]>([]);
  porRepetir = signal<ComprobanteListDTO[]>([]); // la administración pidió otra foto
  cambiando = signal(0);
  private malas = 0;
  foto = signal<FotoLista | null>(null);
  intentos = signal(0); // fotos malas seguidas: a la segunda se puede usar igual
  lectura = signal<Lectura>(lecturaVacia());
  leido = signal(true); // false: no se pudo leer casi nada
  tiendaConocida = signal(false);
  repetido = signal<ComprobanteRepetidoDTO | null>(null);
  resultado = signal<GastoRegistradoDTO | null>(null);
  guardando = signal(false);
  renglones = signal<Renglon[]>([]);
  cuadra = signal(false);
  error = signal('');

  // Lo que se envía. Para la foto (F, B) y para el recibo de Buckner u otros sin tienda (R, O, RHE)
  d = signal<RegistroGastoDTO>(new RegistroGastoDTO());
  conTienda = computed(() => ['F', 'B'].includes(this.d().tipo));
  grupo = computed(() => this.grupos().find((g) => g.idCategoria === this.d().idCategoria) ?? null);
  volver = computed(() => (this.esAdmin ? { ruta: '/gastos', texto: 'Gastos y reportes' } : { ruta: '/compras/semana', texto: 'Compras' }));
  hoy = hoyISO();
  private detalleTocado = false;
  private listaTocada = false;
  private listaInicial: number | null = null;
  private fotoSubida: { de: FotoLista; url: string } | null = null;
  private letras: string[] = [];
  private vuelta = 0; // si se cancela mientras lee, lo que llegue después se ignora

  constructor() {
    // Cada paso empieza desde arriba de la pantalla
    effect(() => { this.paso(); window.scrollTo({ top: 0 }); });
  }

  ngOnInit(): void {
    this.cgS.listarActivas().subscribe({ next: (l) => this.grupos.set(l), error: () => this.error.set('No se pudieron cargar los grupos. Revisa tu internet y vuelve a entrar.') });
    this.lS.list().subscribe({
      next: (l) => {
        this.listas.set(l.filter((x) => !x.cerrada && x.tipo !== 'PERSONAL').sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8));
        this.listaInicial = Number(this.ruta.snapshot.queryParamMap.get('lista')) || null;
      },
      error: () => {},
    });
    this.cargarMios();
  }

  ngOnDestroy(): void {
    this.soltarFoto();
  }

  private cargarMios(): void {
    this.cS.listarMios().subscribe({ next: (l) => { const v = l.filter((c) => !c.anulado); this.porRepetir.set(v.filter((c) => c.fotoObservada)); this.mios.set(v.slice(0, 5)); }, error: () => {} });
  }

  // Solo se cambia la foto: el gasto ya está registrado
  async repetir(ev: Event, c: ComprobanteListDTO): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || this.cambiando()) return;
    this.cambiando.set(c.idComprobante);
    this.error.set('');
    try {
      const f = await this.lector.preparar(archivo);
      URL.revokeObjectURL(f.vista);
      if (f.problema && ++this.malas < 2) { this.error.set('Todavía no se lee bien. Busca más luz, acércate y tómala otra vez.'); return; }
      const url = await firstValueFrom(this.cloud.subir(f.archivo, 'facturas'));
      await firstValueFrom(this.cS.cambiarFoto(c.idComprobante, url));
      this.malas = 0;
      this.ui.exito('¡Foto cambiada! Gracias');
      this.cargarMios();
    } catch { this.error.set('No se pudo cambiar la foto. Revisa tu internet y prueba otra vez.'); }
    finally { this.cambiando.set(0); }
  }

  // ===== Paso 1: la foto =====

  async elegida(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    const v = ++this.vuelta;
    this.error.set('');
    if (archivo.size > 25 * 1024 * 1024) { this.error.set('Ese archivo pesa demasiado. Elige otro de menos de 25 MB.'); return; }
    this.paso.set('preparando');
    try {
      const f = await this.lector.preparar(archivo);
      if (v !== this.vuelta) { URL.revokeObjectURL(f.vista); return; }
      this.soltarFoto();
      this.foto.set(f);
      if (f.problema) { this.intentos.update((n) => n + 1); this.paso.set('foto'); } else if (this.conTienda()) { this.intentos.set(0); await this.leer(); } else { this.intentos.set(0); this.paso.set('datos'); }
    } catch (e: any) {
      if (v !== this.vuelta) return;
      this.error.set(/hojas/.test(e?.message ?? '') ? e.message : 'No se pudo abrir ese archivo. Prueba con otra foto o con el PDF.');
      this.paso.set(this.conTienda() ? 'inicio' : 'datos');
    }
  }

  usarIgual(): void {
    if (this.conTienda()) this.leer(); else this.paso.set('datos');
  }

  // ===== Paso 2: leerla =====

  private async leer(): Promise<void> {
    const f = this.foto();
    if (!f) return;
    const v = ++this.vuelta;
    this.paso.set('leyendo');
    let r: Awaited<ReturnType<Lectorservice['leer']>> = { lectura: lecturaVacia(), renglones: [], completo: false };
    try { r = await this.lector.leer(f); } catch (e) { console.warn('No se pudo leer el comprobante', e); }
    if (v !== this.vuelta) return;
    const l = r.lectura;
    this.letras = r.renglones;
    const p = leerRenglones(r.renglones, l.total);
    this.renglones.set(p.items);
    this.cuadra.set(p.cuadra);
    // ¿Ya estaba subido? ¿Conocemos la tienda? Si no hay internet, se sigue igual: el servidor lo revisa al guardar
    const [rep, tienda] = await Promise.all([
      l.tipo && l.serie && l.numero ? this.uno(this.cS.buscarRepetido(l.tipo, l.serie, l.numero, l.rucEmisor || null)) : null,
      l.rucEmisor ? this.uno(this.cS.buscarTienda(l.rucEmisor)) : null,
    ]);
    if (v !== this.vuelta) return;
    if (tienda?.razonSocial) { l.tienda = tienda.razonSocial; l.seguros.add('tienda'); }
    this.lectura.set(l);
    this.tiendaConocida.set(!!tienda?.razonSocial);
    this.leido.set(l.total !== null || !!l.numero);
    this.d.set({
      ...new RegistroGastoDTO(), tipo: l.tipo ?? 'F', serie: l.serie, numero: l.numero, fecha: l.fecha, total: l.total ?? (null as any),
      rucEmisor: l.rucEmisor, razonSocial: l.tienda, rucCliente: l.rucCliente || null, leidoPorIa: l.seguros.size > 0,
    });
    if (rep) { this.repetido.set(rep); this.paso.set('repetido'); return; }
    const g = this.grupos().find((x) => x.nombre === grupoSugerido([l.tienda, ...r.renglones]));
    if (g) this.elegirGrupo(g);
    this.paso.set('datos');
  }

  private uno<T>(o: Observable<T>): Promise<T | null> {
    return firstValueFrom(o.pipe(catchError(() => of(null))));
  }

  // ===== Paso 3: revisar =====

  // Sin comprobante de tienda: recibo de Buckner (o banco y honorarios, para la administración)
  sinTienda(tipo: 'R' | 'O' | 'RHE'): void {
    this.empezar();
    this.d.set({ ...new RegistroGastoDTO(), tipo, fecha: this.hoy, total: null as any });
    this.paso.set('datos');
    if (tipo === 'R') {
      this.cS.siguienteRecibo().subscribe({ next: (n) => { if (this.d().tipo === 'R' && !this.d().numero) this.cambia('numero', n); }, error: () => {} });
    }
  }

  cambia<K extends keyof RegistroGastoDTO>(campo: K, valor: RegistroGastoDTO[K]): void {
    this.d.update((x) => ({ ...x, [campo]: valor }));
    this.error.set('');
    if (campo === 'detalle') this.detalleTocado = true;
    if (campo === 'idLista') this.listaTocada = true;
  }

  elegirGrupo(g: CategoriaGastoListDTO): void {
    const deSemana = DE_LA_SEMANA.includes(g.nombre);
    // La compra de la casa más cercana a la fecha del comprobante (hasta 6 días antes o después)
    const dia = (f: string) => new Date(f.slice(0, 10) + 'T00:00:00').getTime() / 86_400_000;
    const lejos = (l: ListaCompraListDTO) => Math.abs(dia(l.fecha) - dia(this.d().fecha || this.hoy));
    // La factura de Makro va con la lista del mes; las demás, con la de la semana
    const enMakro = /MAKRO/i.test(this.d().razonSocial ?? '');
    const actual = this.listas().filter((l) => (l.tipo === 'MAKRO') === enMakro && (enMakro || lejos(l) <= 6)).sort((x, y) => lejos(x) - lejos(y))[0];
    this.d.update((x) => ({
      ...x, idCategoria: g.idCategoria,
      detalle: this.detalleTocado ? x.detalle : 'Compra de ' + g.nombre.toLowerCase(),
      idLista: this.listaTocada ? x.idLista : this.listaInicial ?? (deSemana ? actual?.idLista ?? null : null),
    }));
    this.error.set('');
  }

  // Verde: se leyó con seguridad. Naranja: hay que mirarlo
  marca(...datos: Dato[]): 'ok' | 'mira' | '' {
    if (!this.conTienda()) return '';
    return datos.every((x) => this.lectura().seguros.has(x)) ? 'ok' : 'mira';
  }

  get serieNumero(): string {
    const x = this.d();
    return x.serie || x.numero ? `${x.serie ?? ''}-${x.numero}` : '';
  }
  set serieNumero(v: string) {
    const [s, ...n] = v.toUpperCase().split('-');
    this.d.update((x) => ({ ...x, serie: s.trim(), numero: n.join('').trim() }));
    this.error.set('');
  }

  nombreFactura = computed(() => this.d().tipo === 'F' && this.d().rucCliente === RUC_BUCKNER);
  otroNombre = computed(() => this.d().tipo === 'F' && this.d().rucCliente !== RUC_BUCKNER);

  private falta(): string {
    const x = this.d();
    if (!this.foto()) return 'Falta la foto del comprobante.';
    if (!(Number(x.total) > 0)) return 'Escribe el total.';
    if (!x.fecha) return 'Escribe la fecha.';
    if (x.fecha > this.hoy) return 'La fecha no puede ser de un día que todavía no llega.';
    if (this.conTienda()) {
      if (!/^[A-Z0-9]{4}$/.test(x.serie ?? '') || !/^\d{1,8}$/.test(x.numero)) return 'Escribe la serie y el número con un guion, por ejemplo F001-1234.';
      if (!rucValido(x.rucEmisor ?? '')) return 'Revisa el RUC de la tienda: son 11 números y alguno no coincide.';
      if (!x.razonSocial?.trim()) return 'Escribe el nombre de la tienda.';
    } else if (!x.numero.trim() || (x.tipo === 'R' && !/^\d{1,9}$/.test(x.numero.trim()))) return x.tipo === 'R' ? 'Escribe el número del recibo. Está arriba, en el papel.' : 'Escribe el número.';
    if (!x.idCategoria) return 'Elige en qué grupo va.';
    if (!x.detalle.trim()) return 'Escribe qué compraste.';
    if (x.vuelto !== null && Number(x.vuelto) < 0) return 'El vuelto no puede ser negativo.';
    return '';
  }

  // ===== Paso 4: guardar =====

  // En las compras de la casa, antes de guardar se miran los productos
  verProductos = computed(() => DE_LA_SEMANA.includes(this.grupo()?.nombre ?? '') && (this.renglones().length > 0 || !!this.d().idLista));

  seguir(): void {
    const f = this.falta();
    this.error.set(f);
    if (f) return;
    if (!this.verProductos()) { this.guardar([]); return; }
    const x = this.d();
    // Si corrigió el total, se vuelve a sumar con el correcto
    const r = leerRenglones(this.letras, Number(x.total));
    this.renglones.set(r.items);
    this.cuadra.set(r.cuadra);
    this.paso.set('productos');
  }

  async guardar(productos: CompraProductoDTO[]): Promise<void> {
    if (this.guardando()) return;
    const f = this.falta();
    this.error.set(f);
    if (f) return;
    this.guardando.set(true);
    const foto = this.foto()!;
    try {
      // Si la foto ya subió y falló lo demás, no se vuelve a subir
      if (this.fotoSubida?.de !== foto) this.fotoSubida = { de: foto, url: await firstValueFrom(this.cloud.subir(foto.archivo, 'facturas')) };
    } catch {
      this.guardando.set(false);
      this.error.set('No se pudo subir la foto. Revisa tu internet y toca Guardar otra vez. No perdiste nada.');
      return;
    }
    const x = this.d();
    const limpio = (t: string | null) => t?.trim() || null;
    const listo: RegistroGastoDTO = {
      ...x, productos, total: Number(x.total), serie: limpio(x.serie), numero: x.numero.trim(), detalle: x.detalle.trim(), fotoUrl: this.fotoSubida.url,
      rucEmisor: this.conTienda() ? limpio(x.rucEmisor) : null, razonSocial: limpio(x.razonSocial), idLista: x.idLista ? Number(x.idLista) : null,
      vuelto: x.idLista && x.vuelto !== null && String(x.vuelto) !== '' ? Number(x.vuelto) : null,
    };
    this.cS.registrarGasto(listo).subscribe({
      next: (r) => { this.guardando.set(false); this.resultado.set(r); this.paso.set('listo'); this.cargarMios(); },
      error: async (e) => {
        const m: string = e?.error?.message ?? '';
        if (/ya está subido/.test(m)) {
          const rep = await this.uno(this.cS.buscarRepetido(listo.tipo, listo.serie ?? listo.tipo, listo.numero, listo.rucEmisor));
          if (rep) { this.guardando.set(false); this.repetido.set(rep); this.paso.set('repetido'); return; }
        }
        this.guardando.set(false);
        this.error.set(e?.status === 0 ? 'No hay conexión con RedBeca. Toca Guardar otra vez en un momento.' : m.replace(/^\w+: /, '') || 'No se pudo guardar. Inténtalo otra vez.');
      },
    });
  }

  // ===== Otra vez =====

  empezar(): void {
    this.vuelta++;
    this.soltarFoto();
    this.foto.set(null);
    this.intentos.set(0);
    this.lectura.set(lecturaVacia());
    this.letras = [];
    this.renglones.set([]);
    this.cuadra.set(false);
    this.leido.set(true);
    this.tiendaConocida.set(false);
    this.repetido.set(null);
    this.resultado.set(null);
    this.error.set('');
    this.detalleTocado = this.listaTocada = false;
    this.d.set(new RegistroGastoDTO());
    this.paso.set('inicio');
  }

  private soltarFoto(): void {
    const f = this.foto();
    if (f) URL.revokeObjectURL(f.vista);
  }

  nombreLista(l: ListaCompraListDTO): string {
    const tipo = l.tipo === 'SEMANAL' ? 'Compra semanal' : l.tipo === 'MAKRO' ? 'Makro' : l.tipo.charAt(0) + l.tipo.slice(1).toLowerCase();
    return `${tipo} · ${new Date(l.fecha + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })}`;
  }

  tiendaDe(c: ComprobanteListDTO): string {
    return c.razonSocial || c.emisorNombre || (c.tipo === 'R' ? 'Recibo ' + c.numero : `${c.serie}-${c.numero}`);
  }
}
