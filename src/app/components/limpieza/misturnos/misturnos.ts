import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TurnoDTO } from '../../../models/TurnoDTO';
import { hoyISO, textoError } from '../../../shared/usuarias-util';
import { aISO, aceptada, deISO, fechaLarga, fechasDeEntrega, finDeMes, frecuenciaDe, mesISO, nombreMes, sumarMes } from '../../../shared/limpieza-util';
import { DatosLimpieza, Milimpiezadatos, misTurnos, zonasDeTurno } from '../mi-limpieza.datos';
import { Ui } from '../../../shared/ui';

interface Evento { texto: string; tipo: string; reemplazo: boolean; }
interface Dia { fecha: string; num: number; otroMes: boolean; hoy: boolean; eventos: Evento[]; }

// Mockup 02_usuaria_02: Mis turnos (calendario del mes)
@Component({
  selector: 'app-misturnos',
  imports: [RouterLink, MatIconModule],
  templateUrl: './misturnos.html',
  styleUrls: ['../../../shared/modulo.css', './misturnos.css'],
})
export class Misturnoscomponent implements OnInit {
  private readonly datos = inject(Milimpiezadatos);
  private readonly ui = inject(Ui);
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

  semanaDe(t: TurnoDTO): string {
    const l = deISO(t.fechaProgramada);
    l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
    return 'Semana del ' + l.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
  }

  mover(n: number): void {
    this.mes.set(sumarMes(this.mes(), n));
  }
}
