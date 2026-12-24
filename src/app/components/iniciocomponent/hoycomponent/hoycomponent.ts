import { Videocomponent } from '../../videocomponent/videocomponent';
import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { catchError, forkJoin, of } from 'rxjs';
import { Ui } from '../../../services/uiservice';
import { Loginservice } from '../../../services/loginservice';
import { Avisoservice } from '../../../services/avisoservice';
import { Avisolecturaservice } from '../../../services/avisolecturaservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { Menussemanalesservice } from '../../../services/menussemanalesservice';
import { Platosdelmenuservice } from '../../../services/platosdelmenuservice';
import { DatosLimpieza, Milimpiezadatos, misTurnos, zonasDeTurno } from '../../limpieza/mi-limpieza.datos';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { NotificacionListDTO } from '../../../models/NotificacionListDTO';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { aceptada, deISO, fechasDeEntrega, frecuenciaDe, mesISO, nombreMes, periodoDe } from '../../limpieza/limpieza-util';
import { hoyISO } from '../../usuarioscomponent/usuarias-util';
import { diasDeSemana, lunesDe, sumarDias } from '../../cocina/cocina-util';
import { TIPO_PEDIDO, TIPO_RESPUESTA } from '../../ayudacomponent/pedidos-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';
import { callar, hablar, puedeHablar } from '../../yadycomponent/voz-util';
import { Pendientesservice } from '../../../services/pendientesservice';
import { Pushservice } from '../../../services/pushservice';
import { PendienteCasaDTO } from '../../../models/PendienteCasaDTO';
import { Avisoscelularcomponent } from '../../avisoscelularcomponent/avisoscelularcomponent';
import { tipoDe } from '../../pendientescomponent/pendientes-util';
import { recordatorioAmable } from './recordatorio-util';

interface Tarea { icono: string; color: string; titulo: string; detalle: string; chip: string; chipColor: string; link: string; }
interface Dia { fecha: string; corto: string; num: number; esHoy: boolean; etiquetas: { texto: string; color: string }[]; plato: string; }

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Inicio de usuaria y delegada (mockup «Usuaria · Inicio»): tu limpieza, lo que te toca, la comida de hoy, avisos y tu semana
@Component({
  selector: 'app-hoycomponent',
  imports: [Avisoscelularcomponent, Videocomponent, Mascotacomponent, RouterLink, MatIconModule],
  templateUrl: './hoycomponent.html',
  styleUrl: './hoycomponent.css',
})
export class Hoycomponent implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly pushS = inject(Pushservice);
  private readonly peS = inject(Pendientesservice);
  misPendientes: PendienteCasaDTO[] = [];
  esDelegada: boolean = false;
  hoy: string = hoyISO();
  fechaTexto: string = '';
  cargando: boolean = true;

  apodo: string = '';
  d: DatosLimpieza | null = null;
  turno: TurnoDTO | null = null;
  entrega: EntregaDTO | null = null;
  nombreZona: string = '';
  revisora: string = 'tu compañera';
  paso: 'nueva' | 'espera' | 'corregir' | 'lista' = 'nueva';
  fechaLimite: string = '';
  faltan = { dias: 0, horas: 0 };
  textoLimpieza: string = '';
  mesTexto: string = '';

  porRevisar: EntregaDTO[] = [];
  tareas: Tarea[] = [];
  semana: Dia[] = [];
  // Para que la semana no se vea vacía: lo que se come cada día y quién tiene basura y compras
  platosSemana = new Map<string, string>();
  casaSemana: { icono: string; texto: string; quienes: string }[] = [];
  rangoSemana: string = '';
  resumen: string = '';
  recordatorio: string = '';
  readonly puedeHablar = puedeHablar();
  hablando = false;

  avisos: AvisoListDTO[] = [];
  leidos = new Set<number>();
  platoHoy: string = '';
  pedidos: NotificacionListDTO[] = [];
  respuestas: NotificacionListDTO[] = [];

  constructor(
    private loginService: Loginservice,
    private datos: Milimpiezadatos,
    private aS: Avisoservice,
    private lS: Avisolecturaservice,
    private nS: Notificacionesservice,
    private mS: Menussemanalesservice,
    private pmS: Platosdelmenuservice,
    private cdr: ChangeDetectorRef,
    public ui: Ui,
  ) {}

  // Tarjeta "Instala RedBeca": sale si el navegador lo permite y ella no la cerró antes
  verInstalar = typeof localStorage !== 'undefined' && localStorage.getItem('rb-instalar-cerrado') !== 'si';
  // «Escuchar mi día»: Yady lee en voz alta lo que te toca, con la voz del navegador
  escucharDia(): void {
    if (this.hablando) { callar(); this.hablando = false; this.cdr.detectChanges(); return; }
    const partes: string[] = [`Hola, ${this.apodo}. Hoy es ${this.fechaTexto}.`, this.resumen];
    for (const t of this.tareas) partes.push(`${t.titulo}: ${t.detalle}.`);
    if (this.platoHoy) partes.push(`Hoy se come ${this.platoHoy}.`);
    const sinLeer = this.avisos.filter((a) => !this.leidos.has(a.idAviso)).length;
    if (sinLeer) partes.push(`Tienes ${sinLeer} aviso${sinLeer === 1 ? '' : 's'} sin leer.`);
    if (this.recordatorio) partes.push(this.recordatorio);
    this.hablando = true;
    this.hablando = hablar(partes.join(' '), () => { this.hablando = false; this.cdr.detectChanges(); }) && this.hablando;
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    callar();
  }

  cerrarInstalar(): void {
    localStorage.setItem('rb-instalar-cerrado', 'si');
    this.verInstalar = false;
  }

  ngOnInit(): void {
    this.esDelegada = this.loginService.hasAnyRole(['DELEGADA']);
    // Se usa el apodo de la última vez para que el saludo no cambie al llegar los datos («dayana» → «Dayana»)
    const u = this.loginService.getUsername() ?? '';
    this.apodo = sessionStorage.getItem('apodo') || (u.charAt(0).toUpperCase() + u.slice(1));
    const d = deISO(this.hoy);
    this.fechaTexto = `${DIAS_LARGOS[d.getDay()][0].toUpperCase()}${DIAS_LARGOS[d.getDay()].slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}`;
    this.mesTexto = nombreMes(mesISO()).split(' ')[0].toUpperCase();
    this.listar();
    this.listarMenu();
  }

  // También cuando responde un pendiente sin salir de Inicio
  @HostListener('window:rb-contar')
  listar(): void {
    this.datos.cargar().subscribe({
      next: (d) => {
        this.d = d;
        this.apodo = d.yo?.apodo || this.apodo;
        sessionStorage.setItem('apodo', this.apodo);
        this.cargando = false;
        this.armar();
        const id = d.yo?.id;
        if (id) this.listarAvisos(id);
      },
      error: () => {
        this.cargando = false;
        this.armar();
      },
    });
  }

  listarAvisos(id: number): void {
    forkJoin({
      avisos: this.aS.listarRecientes().pipe(catchError(() => of([] as AvisoListDTO[]))),
      lecturas: this.lS.listarPorUsuario(id).pipe(catchError(() => of([]))),
      abiertos: this.peS.listarAbiertos().pipe(catchError(() => of([] as PendienteCasaDTO[]))),
      noLeidas: this.nS.listarNoLeidas(id).pipe(catchError(() => of([] as NotificacionListDTO[]))),
    }).subscribe(({ avisos, lecturas, noLeidas, abiertos }) => {
      this.misPendientes = abiertos.filter((p) => p.idResponsable === id);
      this.avisos = avisos;
      this.leidos = new Set(lecturas.map((l) => l.idAviso));
      this.respuestas = noLeidas.filter((n) => n.tipo === TIPO_RESPUESTA);
      this.pedidos = this.esDelegada ? noLeidas.filter((n) => n.tipo === TIPO_PEDIDO) : [];
      this.armar();
    });
  }

  listarMenu(): void {
    forkJoin({ menus: this.mS.list(), platos: this.pmS.list() }).pipe(catchError(() => of({ menus: [], platos: [] }))).subscribe(({ menus, platos }) => {
      const publicados = new Set(menus.filter((m) => m.estado === 'PUBLICADO').map((m) => m.idMenuSemanal));
      this.platoHoy = platos.find((p) => publicados.has(p.idMenu) && p.fecha === this.hoy)?.nombrePlato ?? '';
      const dias = new Set(diasDeSemana(lunesDe()));
      this.platosSemana = new Map(platos.filter((p) => publicados.has(p.idMenu) && dias.has(p.fecha)).map((p) => [p.fecha, p.nombrePlato ?? ''] as [string, string]));
      this.semana = this.semana.map((x) => ({ ...x, plato: this.platosSemana.get(x.fecha) ?? '' }));
      this.cdr.detectChanges();
    });
  }

  // Calcula todo lo que muestra la pantalla
  armar(): void {
    const d = this.d;
    const miId = d?.yo?.id ?? 0;
    const mes = mesISO();
    this.turno = d ? misTurnos(d).filter((t) => t.tipoActividad === 'LIMPIEZA' && t.estado !== 'CANCELADO' && t.fechaProgramada.startsWith(mes))
      .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0] ?? null : null;
    const zonas = d ? zonasDeTurno(this.turno, d) : [];
    this.nombreZona = zonas.map((z) => z.nombre).join(' y ') || 'Tu zona';
    const hasta = periodoDe(this.hoy, fechasDeEntrega(mes, frecuenciaDe(zonas)))[1];
    this.entrega = this.turno ? (d?.entregas ?? []).filter((e) => e.idTurno === this.turno!.idTurno)
      .sort((a, b) => (b.fechaEntrega ?? '').localeCompare(a.fechaEntrega ?? ''))[0] ?? null : null;
    this.revisora = d?.usuarias.find((u) => u.id === this.entrega?.idRevisora)?.apodo ?? 'tu compañera';
    const e = this.entrega;
    this.paso = !e ? 'nueva' : aceptada(e.estadoRevision) ? 'lista' : (e.estadoRevision === 'OBSERVADA' || e.estadoRevision === 'RECHAZADA') ? 'corregir' : 'espera';
    this.fechaLimite = this.paso === 'corregir' ? ((e?.fechaLimiteCorreccion ?? '').slice(0, 10) || hasta) : hasta;
    const ms = deISO(this.fechaLimite).getTime() + 86399000 - Date.now();
    const h = Math.max(0, Math.floor(ms / 3600000));
    this.faltan = { dias: Math.floor(h / 24), horas: h % 24 };
    const lim = this.fechaLarga(this.fechaLimite);
    this.textoLimpieza = {
      corregir: `${this.revisora} la revisó y pidió corregir algo. Tienes hasta el ${lim} para corregirla.`,
      espera: `Ya la entregaste. ${this.revisora} la está revisando.`,
      lista: '¡Tu limpieza fue aceptada! Gracias por cuidar la casa.',
      nueva: `Entrégala hasta el ${lim}: marca lo que limpiaste y sube una foto.`,
    }[this.paso];

    this.porRevisar = (d?.entregas ?? []).filter((x) => x.idRevisora === miId && (x.estadoRevision === 'PENDIENTE' || x.estadoRevision === 'EN_REVISION'));
    this.tareas = this.armarTareas(d);
    this.semana = this.armarSemana(d);
    this.casaSemana = this.armarCasa(d);
    const s = diasDeSemana(lunesDe());
    const a = deISO(s[0]); const b = deISO(s[6]);
    this.rangoSemana = a.getMonth() === b.getMonth() ? `Del ${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]}` : `Del ${a.getDate()} de ${MESES[a.getMonth()]} al ${b.getDate()} de ${MESES[b.getMonth()]}`;
    const n = this.tareas.length;
    this.resumen = n === 0 ? 'Hoy no tienes pendientes. ¡Todo al día!' : `Tienes ${n} cosa${n === 1 ? '' : 's'} por hacer. Lo demás está al día.`;
    this.recordatorio = recordatorioAmable({
      nombre: this.apodo,
      hoy: this.hoy,
      limpieza: this.turno && (this.paso === 'nueva' || this.paso === 'corregir') ? { zona: this.nombreZona, dias: this.faltan.dias, corregir: this.paso === 'corregir' } : null,
      semanales: d ? misTurnos(d).filter((t) => t.estado === 'PENDIENTE' && (t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS') && t.fechaProgramada >= this.hoy && t.fechaProgramada <= diasDeSemana(lunesDe())[6]).map((t) => t.tipoActividad) : [],
      cocinaHoy: d ? misTurnos(d).some((t) => t.tipoActividad === 'COCINA' && t.estado === 'PENDIENTE' && t.fechaProgramada === this.hoy) : false,
      porRevisar: this.porRevisar.length,
    });
    this.cdr.detectChanges();
    this.verHoyEnSemana();
  }

  // En el celular la semana se desliza de costado: se deja a la vista el día de hoy
  private verHoyEnSemana(): void {
    setTimeout(() => {
      const caja = this.host.nativeElement.querySelector('.semana') as HTMLElement | null;
      const hoy = caja?.querySelector('.dia.hoy') as HTMLElement | null;
      if (caja && hoy && caja.scrollWidth > caja.clientWidth) caja.scrollLeft = Math.max(0, hoy.offsetLeft - caja.offsetLeft - 8);
    });
  }

  armarTareas(d: DatosLimpieza | null): Tarea[] {
    if (!d) return [];
    const r: Tarea[] = [];
    if (this.turno) {
      const chip = this.faltan.dias > 0 ? `${this.faltan.dias} día${this.faltan.dias === 1 ? '' : 's'}` : 'Hoy';
      const detalle = `${this.nombreZona} · hasta el ${this.fechaLarga(this.fechaLimite)}`;
      if (this.paso === 'corregir') r.push({ icono: 'edit', color: 'dur', titulo: 'Corrige tu limpieza', detalle, chip, chipColor: 'c-dur', link: '/limpieza/mi-limpieza' });
      if (this.paso === 'nueva') r.push({ icono: 'cleaning_services', color: '', titulo: 'Entrega tu limpieza', detalle, chip, chipColor: 'c-mor', link: '/limpieza/mi-limpieza' });
    }
    for (const e of this.porRevisar) {
      const t = d.turnos.find((x) => x.idTurno === e.idTurno);
      const quien = d.usuarias.find((u) => u.id === t?.idUsuario)?.apodo ?? 'una compañera';
      r.push({ icono: 'check', color: '', titulo: `Revisa la limpieza de ${quien}`, detalle: e.fechaLimiteRevision ? `Hasta el ${this.fechaLarga(e.fechaLimiteRevision)}` : 'Te toca revisarla', chip: 'Revisar', chipColor: 'c-mor', link: '/limpieza/revisar' });
    }
    const fin = diasDeSemana(lunesDe())[6];
    const info: Record<string, { icono: string; color: string; titulo: string; link: string }> = {
      COMPRAS: { icono: 'shopping_cart', color: 'ver', titulo: 'Te toca comprar', link: '/compras' },
      BASURA: { icono: 'delete', color: 'gris', titulo: 'Sacar la basura', link: '/limpieza/mis-turnos' },
      COCINA: { icono: 'restaurant', color: 'oro', titulo: 'Te toca cocinar y dejar limpia la cocina', link: '/limpieza/mis-turnos' },
    };
    for (const t of misTurnos(d).filter((x) => x.estado === 'PENDIENTE' && x.fechaProgramada >= this.hoy && x.fechaProgramada <= fin)) {
      const i = info[t.tipoActividad];
      if (!i) continue;
      if (t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS') {
        // Turno de toda la semana (lunes a domingo), guardado con la fecha del domingo
        r.push({ ...i, detalle: `Toda la semana · hasta el dom ${deISO(t.fechaProgramada).getDate()}`, chip: 'Semana', chipColor: 'c-mor' });
        continue;
      }
      const esHoy = t.fechaProgramada === this.hoy;
      r.push({ ...i, detalle: this.fechaLarga(t.fechaProgramada), chip: esHoy ? 'Hoy' : DIAS[deISO(t.fechaProgramada).getDay()], chipColor: esHoy ? 'c-mor' : 'c-gris' });
    }
    for (const p of this.misPendientes) {
      r.unshift({ icono: tipoDe(p).icono, color: 'dur', titulo: tipoDe(p).titulo, detalle: [p.lugar, p.mensaje].filter(Boolean).join(' · ') || 'Dijiste que es tuyo', chip: 'Ahora', chipColor: 'c-dur', link: '/pendientes' });
    }
    if (this.esDelegada && this.pedidos.length) {
      const n = this.pedidos.length;
      r.unshift({ icono: 'support_agent', color: 'oro', titulo: n === 1 ? 'Una chica te pidió ayuda' : `${n} pedidos de ayuda`, detalle: 'Respóndele o pásalo a la administración', chip: 'Nuevo', chipColor: 'c-oro', link: '/avisos/listar' });
    }
    return r;
  }

  get semanaLibre(): boolean {
    return this.semana.every((d) => !d.etiquetas.length);
  }

  // Quién saca la basura y quién hace las compras esta semana (turnos semanales guardados con la fecha del domingo)
  armarCasa(d: DatosLimpieza | null): { icono: string; texto: string; quienes: string }[] {
    if (!d) return [];
    const dom = diasDeSemana(lunesDe())[6];
    const miId = d.yo?.id;
    const quien = (tipo: string) => d.turnos.filter((t) => t.tipoActividad === tipo && t.estado !== 'CANCELADO' && t.fechaProgramada === dom)
      .map((t) => t.idUsuario === miId ? 'Tú' : d.usuarias.find((u) => u.id === t.idUsuario)?.apodo ?? '').filter(Boolean);
    const unir = (n: string[]) => n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0] ?? '';
    const cocina = d.turnos.filter((t) => t.tipoActividad === 'COCINA' && t.estado !== 'CANCELADO' && t.fechaProgramada === this.hoy)
      .map((t) => t.idUsuario === miId ? 'Tú' : d.usuarias.find((u) => u.id === t.idUsuario)?.apodo ?? '').filter(Boolean);
    return [
      { icono: 'restaurant', texto: 'Cocina hoy', quienes: unir(cocina) },
      { icono: 'delete', texto: 'Basura', quienes: unir(quien('BASURA')) },
      { icono: 'shopping_cart', texto: 'Compras', quienes: unir(quien('COMPRAS')) },
    ].filter((c) => c.quienes);
  }

  armarSemana(d: DatosLimpieza | null): Dia[] {
    const mios = d ? misTurnos(d) : [];
    const etiquetas: Record<string, { texto: string; color: string }> = {
      COMPRAS: { texto: 'Compras', color: 'c-ver' }, BASURA: { texto: 'Basura', color: 'c-gris' }, COCINA: { texto: 'Cocina', color: 'c-oro' },
    };
    return diasDeSemana(lunesDe()).map((f) => {
      const dia = deISO(f);
      const et: { texto: string; color: string }[] = [];
      for (const t of mios) {
        if (!etiquetas[t.tipoActividad] || t.estado === 'CANCELADO') continue;
        // Basura y compras van todos los días de su semana; cocina solo su día
        const semanal = t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS';
        if (semanal ? (f <= t.fechaProgramada && f >= sumarDias(t.fechaProgramada, -6)) : t.fechaProgramada === f) et.push(etiquetas[t.tipoActividad]);
      }
      if (this.turno && f === this.fechaLimite && this.paso !== 'lista') et.push({ texto: 'Limpieza', color: 'c-dur' });
      if (this.porRevisar.some((e) => (e.fechaLimiteRevision ?? '').slice(0, 10) === f)) et.push({ texto: 'Revisar', color: 'c-mor' });
      if (this.avisos.some((a) => a.tipo === 'REUNION' && this.diaReunion(a) === f)) et.push({ texto: 'Reunión', color: 'c-oro' });
      return { fecha: f, corto: f === this.hoy ? 'Hoy' : DIAS[dia.getDay()], num: dia.getDate(), esHoy: f === this.hoy, etiquetas: et, plato: this.platosSemana.get(f) ?? '' };
    });
  }

  // El día de la reunión va en la primera línea del mensaje («Reunión: domingo, 27 de diciembre, 7:00 p. m.»).
  // Si no está, se usa el día en que se publicó el aviso.
  diaReunion(a: { mensaje: string; fechaPublicacion: string | null }): string {
    const pub = (a.fechaPublicacion ?? '').slice(0, 10);
    const m = /^Reunión: [^,]+, (\d{1,2}) de (\p{L}+)/u.exec(a.mensaje ?? '');
    const mes = m ? MESES.indexOf(m[2].toLowerCase()) : -1;
    if (!m || mes < 0 || !pub) return pub;
    const anio = Number(pub.slice(0, 4));
    let f = `${anio}-${String(mes + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (f < pub) f = `${anio + 1}${f.slice(4)}`;
    return f;
  }

  entendido(n: NotificacionListDTO): void {
    this.respuestas = this.respuestas.filter((x) => x !== n);
    this.nS.marcarLeida(n.idNotificacion).subscribe({ error: () => {} });
  }

  pasoActivo(p: string): boolean {
    const orden = ['nueva', 'espera', 'corregir', 'lista'];
    return orden.indexOf(this.paso) >= orden.indexOf(p);
  }

  fechaLarga(iso: string): string {
    if (!iso) return '';
    const d = deISO(iso.slice(0, 10));
    return `${DIAS_LARGOS[d.getDay()]} ${d.getDate()}`;
  }

  hace(v: string | null): string {
    if (!v) return '';
    const dias = Math.floor((deISO(this.hoy).getTime() - deISO(v.slice(0, 10)).getTime()) / 86400000);
    return dias <= 0 ? 'Hoy' : dias === 1 ? 'Ayer' : `Hace ${dias} días`;
  }
}
