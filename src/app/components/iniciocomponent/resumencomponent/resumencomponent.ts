import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { NgxChartsModule, Color, ScaleType } from '@swimlane/ngx-charts';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { GastoPorMesDTO } from '../../../models/GastoPorMesDTO';
import { TurnoListDTO } from '../../../models/TurnoListDTO';
import { EntregaLimpiezaListDTO } from '../../../models/EntregaLimpiezaListDTO';
import { EntregaLimpiezaInsertDTO } from '../../../models/EntregaLimpiezaInsertDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Reporteservice } from '../../../services/reporteservice';
import { Turnoservice } from '../../../services/turnoservice';
import { Entregalimpiezaservice } from '../../../services/entregalimpiezaservice';
import { Usersservice } from '../../../services/usersservice';
import { Productoservice } from '../../../services/productoservice';
import { Comprobanteservice } from '../../../services/comprobanteservice';
import { Platomenuservice } from '../../../services/platomenuservice';
import { Itemlistacompraservice } from '../../../services/itemlistacompraservice';
import { Listacompraservice } from '../../../services/listacompraservice';
import { Reportedespensaservice } from '../../../services/reportedespensaservice';
import { Menumensualservice } from '../../../services/menumensualservice';

interface Mes { clave: string; nombre: string; mercado: number; makro: number; facturas: number; }
interface Parte { nombre: string; monto: number; color: string; }
interface Zona { turno: TurnoListDTO; estado: string; color: string; }
interface Caso { turno: TurnoListDTO | undefined; ultima: EntregaLimpiezaListDTO | undefined; }
interface Actividad { fecha: string; emoji: string; titulo: string; detalle: string; }

const COLORES = ['#cba2ea', '#91d2f4', '#34d399', '#facc15', '#ed9e6f', '#2868c6'];

// Resumen de la asistenta (igual al Figma): todo lo de la casa en una pantalla, con gráficos hechos en SVG.
@Component({
  selector: 'app-resumencomponent',
  imports: [DatePipe, DecimalPipe, RouterLink, MatSnackBarModule, NgxChartsModule],
  templateUrl: './resumencomponent.html',
  styleUrl: './resumencomponent.css',
})
export class Resumencomponent implements OnInit {
  cargando: boolean = true;
  hoy: Date = new Date();
  meses: Mes[] = [];
  partes: Parte[] = [];
  zonas: Zona[] = [];
  casos: Caso[] = [];
  actividad: Actividad[] = [];
  chicas: { u: UsersListDTO; alDia: number }[] = [];
  porAcabarse: number = 0;
  facturasSemana: number = 0;
  platosMes: number = 0;
  platosPorMes: number[] = [];
  chicasPorMes: number[] = [];
  menuPublicado: boolean = false;
  miId: number | null = null;

  constructor(
    private rS: Reporteservice,
    private tS: Turnoservice,
    private eS: Entregalimpiezaservice,
    private uS: Usersservice,
    private pS: Productoservice,
    private cS: Comprobanteservice,
    private pmS: Platomenuservice,
    private iS: Itemlistacompraservice,
    private lS: Listacompraservice,
    private rdS: Reportedespensaservice,
    private mS: Menumensualservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; } });
    this.cargar();
  }

  cargar(): void {
    const h = this.hoy;
    const claves = [5, 4, 3, 2, 1, 0].map((n) => new Date(h.getFullYear(), h.getMonth() - n, 1));
    const inicio = this.iso(claves[0]);
    const fin = this.iso(new Date(h.getFullYear(), h.getMonth() + 1, 0));
    const hoy = this.iso(h);
    forkJoin({
      gastos: this.rS.gastoPorMes(inicio, fin),
      desacuerdos: this.rS.desacuerdosLimpieza(),
      turnos: this.tS.list(),
      entregas: this.eS.list(),
      usuarios: this.uS.list(),
      acabarse: this.pS.porAcabarse(),
      productos: this.pS.list(),
      comprobantes: this.cS.list(),
      platosMenu: this.pmS.list(),
      items: this.iS.list(),
      listas: this.lS.list(),
      reportes: this.rdS.list(),
      menus: this.mS.list(),
    }).subscribe({
      next: (r) => {
        // Gastos de los últimos 6 meses
        this.meses = claves.map((d) => {
          const clave = this.iso(d).slice(0, 7);
          const de = (t: string) => r.gastos.filter((g: GastoPorMesDTO) => g.mes === clave && g.tipo === t);
          const todos = r.gastos.filter((g) => g.mes === clave);
          return {
            clave,
            nombre: new DatePipe('es-PE').transform(d, 'MMM')!.replace('.', ''),
            mercado: de('MERCADO').reduce((s, g) => s + g.gasto, 0),
            makro: de('MAKRO').reduce((s, g) => s + g.gasto, 0),
            facturas: todos.reduce((s, g) => s + g.facturas, 0),
          };
        });

        // En qué se gasta este mes (por categoría del producto)
        const mesActual = hoy.slice(0, 7);
        const listasMes = new Set(r.listas.filter((l) => l.fecha.startsWith(mesActual)).map((l) => l.idLista));
        const porCat = new Map<string, number>();
        for (const i of r.items.filter((x) => x.estado === 'COMPRADO' && x.precioUnitario && listasMes.has(x.listaIdLista))) {
          const cat = r.productos.find((p) => p.idProducto === i.productoIdProducto)?.categoria ?? 'Otros';
          porCat.set(cat, (porCat.get(cat) ?? 0) + i.cantidad * (i.precioUnitario ?? 0));
        }
        const orden = [...porCat.entries()].sort((a, b) => b[1] - a[1]);
        const top = orden.slice(0, 4);
        const resto = orden.slice(4).reduce((s, [, m]) => s + m, 0);
        if (resto) top.push(['Otros', resto]);
        this.partes = top.map(([nombre, monto], i) => ({ nombre, monto, color: COLORES[i % COLORES.length] }));

        // Zonas de esta semana con su estado
        const ultimaDe = (id: number, estado?: string) =>
          r.entregas.filter((e) => e.turnoIdTurno === id && (!estado || e.estado === estado)).sort((a, b) => b.intento - a.intento)[0];
        this.zonas = r.turnos
          .filter((t) => t.tipo === 'ZONA' && t.fechaInicio <= hoy && t.fechaFin >= hoy)
          .map((t) => {
            const e = ultimaDe(t.idTurno)?.estado;
            if (!e) return { turno: t, estado: 'Sin entregar', color: 'info' };
            if (e === 'PENDIENTE') return { turno: t, estado: 'Por revisar', color: 'aviso' };
            if (e === 'RECHAZADA') return { turno: t, estado: 'Rechazada', color: 'mal' };
            return { turno: t, estado: 'Aceptada', color: 'ok' };
          });

        this.casos = r.desacuerdos.map((d) => ({ turno: r.turnos.find((t) => t.idTurno === d.idTurno), ultima: ultimaDe(d.idTurno, 'RECHAZADA') }));
        this.porAcabarse = r.acabarse.length;

        // Facturas de los últimos 7 días
        const hace7 = this.iso(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 7));
        this.facturasSemana = r.comprobantes.filter((c) => c.fecha > hace7).length;

        // Platos del menú por mes y si este mes ya se publicó
        this.platosPorMes = claves.map((d) => r.platosMenu.filter((p) => p.fecha.startsWith(this.iso(d).slice(0, 7))).length);
        this.platosMes = this.platosPorMes[5];
        this.menuPublicado = !!r.menus.find((m) => m.mes.startsWith(mesActual))?.fechaPublicacion;

        // Chicas y cuánto cumplen
        const chicas = r.usuarios.filter((u) => u.roles.includes('USUARIA') || u.roles.includes('DELEGADA'));
        this.chicas = chicas.map((u) => {
          const suyos = r.turnos.filter((t) => t.usuarioId === u.id && t.fechaInicio <= hoy);
          return { u, alDia: suyos.length ? Math.round((suyos.filter((t) => t.cumplido).length * 100) / suyos.length) : 100 };
        });
        this.chicasPorMes = claves.map((d) => chicas.filter((u) => u.fechaIngreso <= this.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0))).length);

        // Lo último que pasó en la casa
        const act: Actividad[] = [];
        r.comprobantes.forEach((c) => act.push({ fecha: c.fecha, emoji: '🧾', titulo: `${c.usuarioApodo} subió factura`,
          detalle: `${c.listaTipo === 'MAKRO' ? 'Makro' : 'Mercado'} · S/ ${c.total.toFixed(2)}` }));
        r.entregas.filter((e) => e.estado === 'ACEPTADA' && e.fechaRevision).forEach((e) => {
          const t = r.turnos.find((x) => x.idTurno === e.turnoIdTurno);
          act.push({ fecha: e.fechaRevision!, emoji: '✅', titulo: `${e.receptoraApodo} aceptó ${t?.zonaNombre ?? 'una zona'}`, detalle: `de ${t?.usuarioApodo ?? ''}` });
        });
        r.reportes.forEach((x) => act.push({ fecha: x.fecha, emoji: '📦', titulo: `${x.tipo === 'SE_ACABO' ? 'Se acabó' : 'Queda poco'} ${x.productoNombre.toLowerCase()}`, detalle: `marcado por ${x.usuarioApodo}` }));
        this.actividad = act.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3);

        this.armarGraficos();
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar el resumen', 'error');
      },
    });
  }

  // ----- Números de arriba -----
  get saludo(): string {
    const h = this.hoy.getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }
  get entregadas(): number { return this.zonas.filter((z) => z.estado !== 'Sin entregar').length; }
  get limpiezaHoy(): number {
    return this.zonas.length ? Math.round((this.zonas.filter((z) => z.estado === 'Aceptada').length * 100) / this.zonas.length) : 0;
  }
  get gastoMes(): number { const m = this.meses[5]; return m ? m.mercado + m.makro : 0; }
  get cambioGasto(): number {
    const antes = this.meses[4] ? this.meses[4].mercado + this.meses[4].makro : 0;
    return antes ? Math.round(((this.gastoMes - antes) * 100) / antes) : 0;
  }
  get facturasMes(): number { return this.meses[5]?.facturas ?? 0; }
  get enInduccion(): number { return this.chicas.filter((c) => !c.u.induccionCompleta).length; }
  get totalMercado(): number { return this.meses.reduce((s, m) => s + m.mercado, 0); }
  get totalMakro(): number { return this.meses.reduce((s, m) => s + m.makro, 0); }
  get promedio(): number {
    const con = this.meses.filter((m) => m.mercado + m.makro > 0);
    return con.length ? (this.totalMercado + this.totalMakro) / con.length : 0;
  }
  get totalPartes(): number { return this.partes.reduce((s, p) => s + p.monto, 0); }

  // ----- Gráficos con ngx-charts -----
  esquemaGastos: Color = { name: 'gastos', selectable: true, group: ScaleType.Ordinal, domain: ['#cba2ea', '#91d2f4'] };
  // Se arman una sola vez al cargar (si fueran getters, el gráfico se redibujaría sin parar)
  serieGastos: { name: string; series: { name: string; value: number }[] }[] = [];
  seriePartes: { name: string; value: number }[] = [];
  esquemaPartes: Color = { name: 'partes', selectable: true, group: ScaleType.Ordinal, domain: COLORES };
  private armarGraficos(): void {
    const nombre = (m: Mes) => m.nombre.charAt(0).toUpperCase() + m.nombre.slice(1);
    this.serieGastos = [
      { name: 'Mercado', series: this.meses.map((m) => ({ name: nombre(m), value: Math.round(m.mercado) })) },
      { name: 'Makro', series: this.meses.map((m) => ({ name: nombre(m), value: Math.round(m.makro) })) },
    ];
    this.seriePartes = this.partes.map((p) => ({ name: p.nombre, value: Math.round(p.monto) }));
    this.esquemaPartes = { name: 'partes', selectable: true, group: ScaleType.Ordinal, domain: this.partes.map((p) => p.color) };
  }
  soles = (v: number) => 'S/ ' + v;

  // ----- Líneas chiquitas en SVG -----
  // Línea chiquita de las tarjetas (ancho 100 × alto 36)
  linea(valores: number[]): string {
    const max = Math.max(...valores, 1);
    const min = Math.min(...valores, 0);
    return valores.map((v, i) => `${(i * 100) / (valores.length - 1)},${32 - ((v - min) / (max - min || 1)) * 28}`).join(' ');
  }
  get gastosSerie(): number[] { return this.meses.map((m) => m.mercado + m.makro); }
  get facturasSerie(): number[] { return this.meses.map((m) => m.facturas); }

  // La asistenta da la zona por buena (queda RESUELTA_ADMIN)
  aceptar(c: Caso): void {
    const e = c.ultima;
    if (!e) return;
    const dto: EntregaLimpiezaInsertDTO = {
      idEntrega: e.idEntrega, turnoIdTurno: e.turnoIdTurno, receptoraId: e.receptoraId, intento: e.intento,
      estado: 'RESUELTA_ADMIN', fotoUrl: e.fotoUrl, fecha: e.fecha, fechaRevision: this.ahora(),
      comentario: e.comentario, adminResolvioId: this.miId,
    };
    this.eS.update(dto).subscribe({
      next: () => { this.notificar('Listo, la zona quedó aceptada ✦', 'exito'); this.cargar(); },
      error: (err) => this.notificar(err?.error?.message ?? 'No se pudo aceptar', 'error'),
    });
  }

  emoji(nombre: string | null): string {
    const n = (nombre ?? '').toLowerCase();
    if (n.includes('baño')) return '🚿';
    if (n.includes('cocina')) return '🍳';
    if (n.includes('patio') || n.includes('jard')) return '🌿';
    if (n.includes('sala')) return '🛋️';
    if (n.includes('lavander')) return '🧺';
    if (n.includes('cuarto') || n.includes('dormi')) return '🛏️';
    return '🧽';
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private iso(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  private ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${this.iso(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
