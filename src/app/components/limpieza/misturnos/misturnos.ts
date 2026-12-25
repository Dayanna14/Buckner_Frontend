import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { hoyISO, textoError } from '../../usuarioscomponent/usuarias-util';
import { aISO, aceptada, deISO, fechaLarga, fechasDeEntrega, finDeMes, frecuenciaDe, mesISO, nombreMes, sumarMes } from '../limpieza-util';
import { guardarEnCalendario, EventoCalendario } from '../calendario-util';
import { DatosLimpieza, Milimpiezadatos, misTurnos, zonasDeTurno } from '../mi-limpieza.datos';
import { Ui } from '../../../services/uiservice';
import { Turnosservice } from '../../../services/turnosservice';
import { Fotoscasacomponent } from '../../fotoscasacomponent/fotoscasacomponent';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

interface Evento { texto: string; tipo: string; reemplazo: boolean; }
interface Dia { fecha: string; num: number; otroMes: boolean; hoy: boolean; eventos: Evento[]; }

// Mockup 02_usuaria_02: Mis turnos (calendario del mes)
@Component({
  selector: 'app-misturnos',
  imports: [Fotoscasacomponent, Mascotacomponent, RouterLink, MatIconModule],
  templateUrl: './misturnos.html',
  styleUrl: './misturnos.css',
})
export class Misturnoscomponent implements OnInit {
  private readonly datos = inject(Milimpiezadatos);
  private readonly ui = inject(Ui);
  private readonly tS = inject(Turnosservice);
  fotosCocina = signal<string[]>([]);
  guardando = signal(false);
  readonly nombreMes = nombreMes;
  readonly fechaLarga = fechaLarga;
  readonly semana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  d = signal<DatosLimpieza | null>(null);
  mes = signal(mesISO());
  cargando = signal(true);

  readonly mios = computed(() => (this.d() ? misTurnos(this.d()!) : []));

  readonly dias = computed<Dia[]>(() => {
    const d = this.d();
    const mes = this.mes();
    const ini = deISO(`${mes}-01`);
    ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7)); // desde el lunes
    const fin = deISO(finDeMes(mes));
    fin.setDate(fin.getDate() + (7 - ((fin.getDay() + 6) % 7) - 1)); // hasta el domingo
    const eventos = new Map<string, Evento[]>();
    const poner = (f: string, e: Evento) => eventos.set(f, [...(eventos.get(f) ?? []), e]);
    for (const t of this.mios()) {
      const reemplazo = t.idUsuario !== d?.yo?.id;
      if (t.tipoActividad === 'LIMPIEZA' && d) {
        const m = t.fechaProgramada.slice(0, 7);
        for (const f of fechasDeEntrega(m, frecuenciaDe(zonasDeTurno(t, d)))) poner(f, { texto: 'Entrega limpieza', tipo: 'LIMPIEZA', reemplazo });
      } else if (t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS') {
        // Toda la semana: de lunes a domingo
        const texto = t.tipoActividad === 'BASURA' ? 'Basura' : 'Compras';
        for (let f = this.lunesDeTurno(t); f <= t.fechaProgramada.slice(0, 10); f = this.diaSig(f)) poner(f, { texto, tipo: t.tipoActividad, reemplazo });
      } else {
        poner(t.fechaProgramada, { texto: t.tipoActividad.charAt(0) + t.tipoActividad.slice(1).toLowerCase(), tipo: t.tipoActividad, reemplazo });
      }
    }
    const r: Dia[] = [];
    const hoy = hoyISO();
    for (const x = new Date(ini); x <= fin; x.setDate(x.getDate() + 1)) {
      const f = aISO(x);
      r.push({ fecha: f, num: x.getDate(), otroMes: !f.startsWith(mes), hoy: f === hoy, eventos: eventos.get(f) ?? [] });
    }
    return r;
  });

  // Tarjeta "Zona del mes"
  readonly zonaMes = computed(() => {
    const d = this.d();
    if (!d) return null;
    const t = this.mios().find((x) => x.tipoActividad === 'LIMPIEZA' && x.fechaProgramada.startsWith(mesISO()));
    if (!t) return null;
    const zonas = zonasDeTurno(t, d);
    const esperadas = fechasDeEntrega(mesISO(), frecuenciaDe(zonas)).length;
    const hechas = d.entregas.filter((e) => e.idTurno === t.idTurno && aceptada(e.estadoRevision)).length;
    return { nombre: zonas.map((z) => z.nombre).join(' y ') || 'Sin zona asignada', hechas: Math.min(hechas, esperadas), esperadas };
  });

  readonly proximaBasura = computed(() => this.proximo('BASURA'));
  // RF-106: el turno de basura de esta semana (o uno pasado sin cumplir) se puede avisar como hecho.
  // Es de lunes a domingo y se guarda con la fecha del domingo: vale desde el lunes de esa semana.
  readonly basuraHoy = computed(() => this.mios()
    .filter((t) => t.tipoActividad === 'BASURA' && t.estado === 'PENDIENTE' && this.lunesDeTurno(t) <= hoyISO())
    .sort((a, b) => b.fechaProgramada.localeCompare(a.fechaProgramada))[0] ?? null);

  // Cocina de hoy, o la de ayer si no alcanzó a subir la foto
  readonly cocinaPorCerrar = computed(() => {
    const ayer = deISO(hoyISO());
    ayer.setDate(ayer.getDate() - 1);
    return this.mios().filter((t) => t.tipoActividad === 'COCINA' && t.estado === 'PENDIENTE' && t.fechaProgramada <= hoyISO() && t.fechaProgramada >= aISO(ayer))
      .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0] ?? null;
  });
  readonly otraComida = signal(false); // no se cocinó lo del menú: no se descuenta
  readonly esDeHoy = (t: TurnoDTO) => t.fechaProgramada === hoyISO();
  readonly compraPorCerrar = computed(() => this.mios().find((t) => t.tipoActividad === 'COMPRAS' && t.estado === 'PENDIENTE' && this.esEstaSemana(t) && t.fechaProgramada >= hoyISO()) ?? null);

  // Ella misma marca su turno; la administración lo ve en Turnos de la casa
  cumplir(t: TurnoDTO, mensaje: string): void {
    if (this.guardando()) return;
    this.guardando.set(true);
    const fotos = t.tipoActividad === 'COCINA' ? this.fotosCocina().join(' ') : null;
    this.tS.cumplir(t.idTurno!, fotos, null, t.tipoActividad === 'COCINA' && this.otraComida()).subscribe({
      next: (n) => {
        this.guardando.set(false);
        this.fotosCocina.set([]);
        this.otraComida.set(false);
        this.d.update((d) => (d ? { ...d, turnos: d.turnos.map((x) => (x.idTurno === n.idTurno ? n : x)) } : d));
        this.ui.exito(n.platosDescontados?.length ? `¡Gracias! Ya bajé de la despensa lo de ${n.platosDescontados.join(' y ')}.` : mensaje);
      },
      error: (e) => { this.guardando.set(false); this.ui.error(textoError(e, 'No se pudo marcar.')); },
    });
  }

  readonly proximaCompra = computed(() => this.proximo('COMPRAS'));

  ngOnInit(): void {
    this.datos.cargar().subscribe({
      next: (d) => { this.d.set(d); this.cargando.set(false); },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar tus turnos.')); },
    });
  }

  private proximo(tipo: string): TurnoDTO | null {
    return this.mios().filter((t) => t.tipoActividad === tipo && t.fechaProgramada >= hoyISO()).sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0] ?? null;
  }

  esEstaSemana(t: TurnoDTO): boolean {
    return this.lunesDeTurno(t) <= hoyISO();
  }

  diaSig(f: string): string {
    const d = deISO(f);
    d.setDate(d.getDate() + 1);
    return aISO(d);
  }

  lunesDeTurno(t: TurnoDTO): string {
    const l = deISO(t.fechaProgramada);
    l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
    return aISO(l);
  }

  semanaDe(t: TurnoDTO): string {
    const l = deISO(t.fechaProgramada);
    l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
    return 'Semana del ' + l.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
  }

  // Sus turnos que faltan (desde hoy), para pasarlos al calendario del celular
  readonly proximos = computed<EventoCalendario[]>(() => {
    const d = this.d();
    const hoy = hoyISO();
    const r: EventoCalendario[] = [];
    for (const t of this.mios()) {
      if (t.estado !== 'PENDIENTE') continue;
      if (t.tipoActividad === 'LIMPIEZA' && d) {
        const zonas = zonasDeTurno(t, d).map((z) => z.nombre).join(' y ');
        for (const f of fechasDeEntrega(t.fechaProgramada.slice(0, 7), frecuenciaDe(zonasDeTurno(t, d))))
          if (f >= hoy) r.push({ fecha: f, titulo: 'Entregar limpieza' + (zonas ? ': ' + zonas : ''), detalle: 'Sube tus fotos en RedBeca para que tu compañera la revise.' });
      } else if (t.fechaProgramada >= hoy) {
        if (t.tipoActividad === 'BASURA' || t.tipoActividad === 'COMPRAS') {
          // Toda la semana, de lunes a domingo
          const titulo = t.tipoActividad === 'BASURA' ? 'Sacar la basura (esta semana)' : 'Compras de la semana';
          r.push({ fecha: this.lunesDeTurno(t), hasta: t.fechaProgramada.slice(0, 10), titulo, detalle: 'Turno de lunes a domingo.' });
        } else {
          r.push({ fecha: t.fechaProgramada, titulo: t.tipoActividad.charAt(0) + t.tipoActividad.slice(1).toLowerCase() });
        }
      }
    }
    return r.sort((a, b) => a.fecha.localeCompare(b.fecha));
  });

  async alCalendario(): Promise<void> {
    const ev = this.proximos();
    if (!ev.length) return;
    await guardarEnCalendario(ev);
    this.ui.exito(ev.length === 1 ? 'Listo: 1 turno para tu calendario.' : `Listo: ${ev.length} turnos para tu calendario.`);
  }

  mover(n: number): void {
    this.mes.set(sumarMes(this.mes(), n));
  }
}
