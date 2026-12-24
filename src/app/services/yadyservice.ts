import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Usersservice } from './usersservice';
import { Turnosservice } from './turnosservice';
import { Productoservice } from './productoservice';
import { Menussemanalesservice } from './menussemanalesservice';
import { Platosdelmenuservice } from './platosdelmenuservice';
import { Avisoservice } from './avisoservice';
import { Zonasservice } from './zonasservice';
import { Itemsrevisionservice } from './itemsrevisionservice';
import { Notificacionesservice } from './notificacionesservice';
import { Entregasservice } from './entregasservice';
import { Loginservice } from './loginservice';

export type ModoYady = 'CHAT' | 'RESUMEN' | 'AVISO';

// Yady funciona solo con el front: entiende la pregunta por palabras clave
// y responde con los mismos datos que ya muestra la app. No usa IA ni claves.
@Injectable({
  providedIn: 'root',
})
export class Yadyservice {
  private versionAviso = 0;

  constructor(
    private uS: Usersservice,
    private tS: Turnosservice,
    private pS: Productoservice,
    private mS: Menussemanalesservice,
    private pmS: Platosdelmenuservice,
    private aS: Avisoservice,
    private zS: Zonasservice,
    private iS: Itemsrevisionservice,
    private nS: Notificacionesservice,
    private eS: Entregasservice,
    private lS: Loginservice,
  ) {}

  preguntar(modo: ModoYady, pregunta: string = ''): Observable<string> {
    if (modo === 'RESUMEN') return this.resumen();
    if (modo === 'AVISO') return of(this.redactarAviso(pregunta));
    const q = this.normal(pregunta);
    if (/(quien|a quien|le toca).*(cocin|compr|basur|semana)|(cocin|compr|basur).*(hoy|toca|semana)/.test(q) && !q.includes('que cocino')) return this.turnosDeHoy();
    if (/(que|q) (cocino|cocinar|preparo|hago de comer)|menu|almuerzo|comida de hoy/.test(q)) return this.queCocinar();
    if (/falta|comprar|compras|se acab|agot/.test(q)) return this.queFalta();
    if (/limpi|bano|cocina sucia|zona/.test(q)) return this.comoLimpiar(q);
    if (/mi turno|mis turnos|me toca|cuando/.test(q)) return this.misTurnos();
    if (/aviso|reunion|noticia/.test(q)) return this.ultimosAvisos();
    if (/hola|buenas|gracias/.test(q)) return of('¡Hola! 😊 Pregúntame qué cocinar, a quién le toca hoy, qué falta comprar o cómo limpiar tu zona.');
    return of('Todavía no sé responder eso 🙈 Puedo decirte:\n- Qué cocinar hoy\n- A quién le toca cocinar, comprar o sacar la basura\n- Qué falta comprar\n- Cómo limpiar tu zona\n- Cuándo es tu próximo turno\nSi es otra cosa, usa «¿Algo no está bien?» y le llega a la delegada.');
  }

  // ===== Consultas propias =====

  private turnosDeHoy(): Observable<string> {
    // Basura y compras son turnos de toda la semana (lunes a domingo): se guardan con la fecha del domingo.
    // Cocina es por día.
    const hoy = this.hoy();
    const [lunes, domingo] = this.semana(hoy);
    return forkJoin({ t: this.tS.listarPorFechas(lunes, domingo).pipe(catchError(() => of([]))), u: this.uS.list().pipe(catchError(() => of([]))) }).pipe(
      map(({ t, u }) => {
        const vivos = t.filter((x) => x.estado !== 'CANCELADO');
        const nombre = (id: number | null) => u.find((x) => x.id === id)?.apodo ?? 'alguien';
        const de = (tipo: string) => this.unir([...new Set(vivos.filter((x) => x.tipoActividad === tipo).map((x) => nombre(x.idUsuario)))]);
        const cocina = this.unir([...new Set(vivos.filter((x) => x.tipoActividad === 'COCINA' && x.fechaProgramada.slice(0, 10) === hoy).map((x) => nombre(x.idUsuario)))]);
        const basura = de('BASURA');
        const compras = de('COMPRAS');
        const l: string[] = [];
        if (cocina) l.push(`👩‍🍳 Cocina hoy: ${cocina}`);
        if (basura) l.push(`🗑️ Basura esta semana: ${basura}`);
        if (compras) l.push(`🛒 Compras esta semana: ${compras}`);
        if (!l.length) return 'Esta semana todavía no hay turnos de basura ni de compras. La administración los genera desde «Turnos de la casa».';
        return `Del ${this.fecha(lunes)} al ${this.fecha(domingo)}:\n` + l.map((x) => `- ${x}`).join('\n');
      }),
    );
  }

  private queCocinar(): Observable<string> {
    const hoy = this.hoy();
    return forkJoin({ menus: this.mS.list().pipe(catchError(() => of([]))), productos: this.pS.list().pipe(catchError(() => of([]))), faltan: this.pS.porAcabarse().pipe(catchError(() => of([]))) }).pipe(
      switchMap(({ menus, productos: todos, faltan }) => {
        const poco = new Set(faltan.map((f) => f.idProducto));
        const productos = todos.filter((x) => !poco.has(x.idProducto));
        const menu = menus.find((m) => m.fechaInicio <= hoy && m.fechaFin >= hoy && (m.estado === 'PUBLICADO' || m.estado === 'APROBADO'));
        const platos = menu?.idMenuSemanal ? this.pmS.listarPorMenu(menu.idMenuSemanal).pipe(catchError(() => of([]))) : of([]);
        return platos.pipe(map((p) => ({ p, productos })));
      }),
      map(({ p, productos }) => {
        const deHoy = p.filter((x) => (x.fecha ?? '').startsWith(hoy) && x.nombrePlato);
        const hay = productos.filter((x) => x.stockEstimado > 0).sort((a, b) => b.stockEstimado - a.stockEstimado).slice(0, 5).map((x) => x.nombre.toLowerCase());
        let r = deHoy.length ? `Hoy en el menú toca: ${deHoy.map((x) => x.nombrePlato).join(' y ')} 🍲` : 'Hoy no hay un plato fijo en el menú.';
        if (hay.length) r += `\nEn la despensa hay bastante ${this.unir(hay)}.`;
        if (!deHoy.length && hay.length) r += '\nUna idea: un arroz o un guiso con eso, ¡rinde para todas!';
        return r;
      }),
    );
  }

  private queFalta(): Observable<string> {
    return this.pS.porAcabarse().pipe(
      catchError(() => of([])),
      map((l) => (l.length ? 'Se está acabando:\n' + l.slice(0, 8).map((p) => `- ${p.nombre} (quedan ${p.stockEstimado} ${p.unidad})`).join('\n') + '\nLa delegada lo pone en la lista de compras.' : 'No falta nada por ahora 🙌')),
    );
  }

  private comoLimpiar(q: string): Observable<string> {
    return this.zS.list().pipe(
      catchError(() => of([])),
      switchMap((zonas) => {
        const zona = zonas.find((z) => q.includes(this.normal(z.nombre).split(' ')[0])) ?? (q.includes('bano') ? zonas.find((z) => this.normal(z.nombre).includes('bano')) : undefined);
        if (!zona?.idZona) return of(this.consejo(q, null, []));
        return this.iS.listarPorZona(zona.idZona).pipe(catchError(() => of([])), map((items) => this.consejo(q, zona.nombre, items.filter((i) => i.activo).map((i) => i.descripcion))));
      }),
    );
  }

  private consejo(q: string, zona: string | null, puntos: string[]): string {
    const tips: [RegExp, string][] = [
      [/bano/, 'Empieza por arriba (espejo y lavamanos), luego el inodoro y al final el piso. Usa guantes y ventila.'],
      [/cocina/, 'Lava primero los utensilios, luego limpia la cocina y el mesón, y deja el piso para el final.'],
      [/sala|comedor/, 'Despeja la mesa, sacude los muebles, barre (también debajo del sofá) y trapea.'],
    ];
    const tip = tips.find(([r]) => r.test(q) || (zona && r.test(this.normal(zona))))?.[1] ?? 'De arriba hacia abajo y de adentro hacia la puerta: así no ensucias lo que ya limpiaste.';
    let r = (zona ? `Para ${zona}: ` : '') + tip;
    if (puntos.length) r += '\nLo que se revisa:\n' + puntos.map((p) => `- ${p}`).join('\n');
    return r + '\nAl terminar, toma la foto en «Mi limpieza» ✨';
  }

  private misTurnos(): Observable<string> {
    const hoy = this.hoy();
    return this.uS.yo().pipe(
      switchMap((yo) => this.tS.listarPorUsuario(yo.id).pipe(catchError(() => of([])))),
      map((t) => {
        const prox = t.filter((x) => x.estado !== 'CANCELADO' && (x.tipoActividad === 'LIMPIEZA' ? x.fechaProgramada.slice(0, 7) >= hoy.slice(0, 7) : x.fechaProgramada.slice(0, 10) >= hoy)).sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada)).slice(0, 4);
        if (!prox.length) return 'No tienes turnos próximos. 😌';
        const semanal = (x: { tipoActividad: string }) => x.tipoActividad === 'BASURA' || x.tipoActividad === 'COMPRAS';
        const mes = (f: string) => new Date(f.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
        return 'Tus próximos turnos:\n' + prox.map((x) => x.tipoActividad === 'LIMPIEZA'
          ? `- Todo ${mes(x.fechaProgramada)}: limpieza de tu zona`
          : semanal(x)
          ? `- Semana del ${this.fecha(this.semana(x.fechaProgramada.slice(0, 10))[0])} al ${this.fecha(x.fechaProgramada)}: ${x.tipoActividad.toLowerCase()}`
          : `- ${this.fecha(x.fechaProgramada)}: ${x.tipoActividad.toLowerCase()}`).join('\n');
      }),
      catchError(() => of('No pude ver tus turnos ahora. Míralos en «Mi limpieza».')),
    );
  }

  private ultimosAvisos(): Observable<string> {
    return this.aS.listarRecientes().pipe(
      catchError(() => of([])),
      map((l) => {
        const a = l.filter((x) => x.activo).slice(0, 3);
        return a.length ? 'Los últimos avisos:\n' + a.map((x) => `- ${x.titulo}`).join('\n') + '\nMíralos completos en «Avisos».' : 'No hay avisos nuevos.';
      }),
    );
  }

  private resumen(): Observable<string> {
    const admin = this.lS.hasAnyRole(['ADMIN']);
    return this.uS.yo().pipe(
      switchMap((yo) => forkJoin({
        notis: this.nS.list().pipe(catchError(() => of([]))),
        entregas: this.eS.list().pipe(catchError(() => of([]))),
        faltan: this.pS.porAcabarse().pipe(catchError(() => of([]))),
        menus: this.mS.list().pipe(catchError(() => of([]))),
      }).pipe(map((r) => ({ ...r, yo })))),
      map(({ notis, entregas, faltan, menus, yo }) => {
        const pedidos = notis.filter((n) => n.tipo === 'PEDIDO' && !n.leida && n.idUsuario === yo.id).length;
        const porRevisar = entregas.filter((e) => ['PENDIENTE', 'EN_REVISION'].includes(e.estadoRevision)).length;
        const rechazadas = entregas.filter((e) => e.estadoRevision === 'RECHAZADA' && !e.decisionAdmin).length;
        const propuestos = menus.filter((m) => m.estado === 'PROPUESTO').length;
        const l = [
          `${pedidos ? `📩 Tienes ${pedidos} ${pedidos === 1 ? 'pedido' : 'pedidos'} de ayuda sin responder` : '📩 No tienes pedidos pendientes'}`,
          `🧽 ${porRevisar} ${porRevisar === 1 ? 'limpieza espera' : 'limpiezas esperan'} revisión`,
        ];
        if (admin && rechazadas) l.push(`⚖️ ${rechazadas} ${rechazadas === 1 ? 'desacuerdo' : 'desacuerdos'} por decidir en Limpieza`);
        if (propuestos) l.push(admin ? `🍲 ${propuestos} menú por aprobar` : `🍲 Tu menú está esperando aprobación`);
        l.push(faltan.length ? `🛒 Se acaba: ${this.unir(faltan.slice(0, 4).map((p) => p.nombre.toLowerCase()))}` : '🛒 La despensa está bien');
        return 'Así va la casa:\n' + l.map((x) => `- ${x}`).join('\n');
      }),
      catchError(() => of('No pude armar el resumen ahora. Intenta en un ratito.')),
    );
  }

  // Borradores de aviso con plantillas; «otra versión» rota entre ellas
  private redactarAviso(tema: string): string {
    const limpio = tema.replace(/\(dame otra versión distinta\)/, '').trim() || 'algo importante';
    const T = limpio.charAt(0).toUpperCase() + limpio.slice(1);
    const plantillas = [
      `📣 ${T}\nHola chicas, les recuerdo: ${limpio}. Cualquier duda me escriben. ¡Gracias por su apoyo! 💜`,
      `✨ Aviso: ${T}\nQueridas, tengan en cuenta: ${limpio}. Contamos con todas. 🙌`,
      `🏡 Para la casa\n${T}. Por favor, estén atentas y avísenme si no pueden. ¡Gracias!`,
    ];
    if (tema.includes('otra versión')) this.versionAviso++;
    else this.versionAviso = 0;
    return plantillas[this.versionAviso % plantillas.length];
  }

  private normal(t: string): string {
    return (t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]/g, '');
  }

  private unir(l: string[]): string {
    return l.length <= 1 ? (l[0] ?? '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  }

  private hoy(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Lunes y domingo de la semana de una fecha (AAAA-MM-DD)
  private semana(f: string): [string, string] {
    const d = new Date(f + 'T12:00:00');
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    const lunes = iso(d);
    d.setDate(d.getDate() + 6);
    return [lunes, iso(d)];
  }

  private fecha(f: string): string {
    return new Date(f.slice(0, 10) + 'T00:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'short' });
  }
}
