import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Entregasservice } from '../../../services/entregasservice';
import { Historialentregaservice } from '../../../services/historialentregaservice';
import { Fotosservice } from '../../../services/fotosservice';
import { revisarFoto } from '../foto-util';
import { EntregaDTO } from '../../../models/EntregaDTO';
import { ItemRevisionDTO } from '../../../models/ItemRevisionDTO';
import { hoyISO, textoError } from '../../usuarioscomponent/usuarias-util';
import {
  LIMITE_EVIDENCIA, aceptada, ahoraLocal, chipEntrega, deISO, fechaHora, fechasDeEntrega, fotosDe, frecuenciaDe, mesISO, periodoDe, textoEntrega,
} from '../limpieza-util';
import { DatosLimpieza, Milimpiezadatos, misTurnos, receptoraDe, zonasDeTurno } from '../mi-limpieza.datos';
import { registrarHistorial } from '../turnos.config';
import { Ui } from '../../../services/uiservice';
import { Notificacionesservice } from '../../../services/notificacionesservice';
import { correccionPendiente, porCorregir } from '../desacuerdo-util';
import { Mascotacomponent } from '../../mascotacomponent/mascotacomponent';

interface Borrador { idTurno: number; hasta: string; marcados: number[]; fotos: string[]; comentario: string; }
const MAX_FOTOS = 3;
const MAX_MB = 15;

// Mockup 02_usuaria_03: Entregar limpieza
@Component({
  selector: 'app-milimpieza',
  imports: [Mascotacomponent, FormsModule, RouterLink, MatIconModule],
  templateUrl: './milimpieza.html',
  styleUrl: './milimpieza.css',
})
export class Milimpiezacomponent implements OnInit {
  private readonly datos = inject(Milimpiezadatos);
  private readonly eS = inject(Entregasservice);
  private readonly hS = inject(Historialentregaservice);
  readonly fotosS = inject(Fotosservice);
  private readonly ui = inject(Ui);
  private readonly nS = inject(Notificacionesservice);
  readonly chip = chipEntrega;
  readonly textoEntrega = textoEntrega;
  readonly fechaHora = fechaHora;
  readonly maxFotos = MAX_FOTOS;

  d = signal<DatosLimpieza | null>(null);
  cargando = signal(true);
  marcados = signal<Set<number>>(new Set());
  fotos = signal<string[]>([]);
  comentario = '';
  subiendo = signal(0);
  // Avisos de «la foto salió oscura o borrosa» (se revisa en el mismo celular)
  avisosFoto = signal<string[]>([]);
  enviando = signal(false);
  error = signal<string | null>(null);

  // Si me pidieron corregir y sigo en plazo, eso va primero (aunque el turno sea del mes pasado)
  readonly pendiente = computed(() => { const d = this.d(); return d ? correccionPendiente(d.entregas, misTurnos(d), ahoraLocal()) : null; });
  readonly turno = computed(() => {
    const d = this.d();
    if (!d) return null;
    const p = this.pendiente();
    if (p) return d.turnos.find((t) => t.idTurno === p.idTurno) ?? null;
    const mes = mesISO();
    return misTurnos(d).filter((t) => t.tipoActividad === 'LIMPIEZA' && t.estado !== 'CANCELADO' && t.fechaProgramada.startsWith(mes))
      .sort((a, b) => a.fechaProgramada.localeCompare(b.fechaProgramada))[0] ?? null;
  });
  readonly zonas = computed(() => (this.d() ? zonasDeTurno(this.turno(), this.d()!) : []));
  readonly nombresZonas = computed(() => this.zonas().map((z) => z.nombre).join(' y ') || 'Sin zona');
  readonly items = computed<ItemRevisionDTO[]>(() => {
    const ids = this.zonas().map((z) => z.idZona);
    return (this.d()?.items ?? []).filter((i) => i.activo && ids.includes(i.idZona));
  });
  readonly fechas = computed(() => fechasDeEntrega(mesISO(), frecuenciaDe(this.zonas())));
  readonly periodo = computed(() => periodoDe(hoyISO(), this.fechas()));

  // La entrega de este período (si ya entregó)
  readonly actual = computed<EntregaDTO | null>(() => {
    if (this.pendiente()) return this.pendiente();
    const t = this.turno();
    const [desde, hasta] = this.periodo();
    return (this.d()?.entregas ?? []).filter((e) => e.idTurno === t?.idTurno && (e.fechaEntrega ?? '').slice(0, 10) >= desde && (e.fechaEntrega ?? '').slice(0, 10) <= hasta)
      .sort((a, b) => (b.fechaEntrega ?? '').localeCompare(a.fechaEntrega ?? ''))[0] ?? null;
  });
  // nueva · correccion · espera · rechazada · lista
  readonly modo = computed(() => {
    const a = this.actual();
    if (!a) return 'nueva';
    if (aceptada(a.estadoRevision)) return 'lista';
    if (a.estadoRevision === 'RECHAZADA') return 'rechazada';
    if (porCorregir(a)) return 'correccion';
    return 'espera';
  });
  // Una observada que ya corregí se muestra como CORREGIDA (la revisora la vuelve a ver)
  readonly estadoVisible = computed(() => {
    const a = this.actual();
    if (!a) return '';
    return a.estadoRevision === 'OBSERVADA' && !!a.fechaRevision && (a.fechaEntrega ?? '') > a.fechaRevision ? 'CORREGIDA' : a.estadoRevision;
  });
  readonly revisora = computed(() => {
    const t = this.turno();
    return t && this.d() ? receptoraDe(t, this.d()!) : undefined;
  });
  readonly nombreRevisora = computed(() => {
    const a = this.actual();
    const id = a?.idRevisora ?? this.revisora()?.id;
    return this.d()?.usuarias.find((u) => u.id === id)?.apodo ?? null;
  });
  readonly obligatoriosOk = computed(() => this.items().length > 0 && this.items().filter((i) => i.obligatorio).every((i) => this.marcados().has(i.idItem!)));
  readonly paso = computed(() => {
    if (this.modo() !== 'nueva' && this.modo() !== 'correccion') return 3;
    if (!this.obligatoriosOk()) return 0;
    if (!this.fotos().length) return 1;
    return 2;
  });
  readonly textoPeriodo = computed(() => {
    const [desde, hasta] = this.periodo();
    const f = (v: string) => deISO(v).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
    return desde.slice(0, 7) === hasta.slice(0, 7) && desde.endsWith('-01') && hasta === this.fechas()[this.fechas().length - 1] && this.fechas().length === 1
      ? 'entrega del mes, hasta el ' + f(hasta)
      : `del ${deISO(desde).getDate()} al ${f(hasta)}`;
  });
  // Ítems que la revisora observó (para corregir)
  readonly observados = computed(() => {
    const a = this.actual();
    return a?.observacionRevision ?? null;
  });
  readonly vencido = computed(() => {
    const t = this.turno();
    if (!t || hoyISO() <= t.fechaProgramada || this.pendiente()) return false;
    return !(this.d()?.cambios ?? []).some((c) => c.idTurno === t.idTurno && c.estado === 'APROBADA');
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.datos.cargar().subscribe({
      next: (d) => {
        this.d.set(d);
        this.cargando.set(false);
        this.leerBorrador();
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudo cargar tu limpieza.')); },
    });
  }

  private clave(): string {
    return `rb-borrador-limpieza-${this.d()?.yo?.id ?? 'x'}`;
  }

  private leerBorrador(): void {
    const t = this.turno();
    if (!t) return;
    try {
      const b = JSON.parse(localStorage.getItem(this.clave()) ?? 'null') as Borrador | null;
      if (b && b.idTurno === t.idTurno && b.hasta === this.periodo()[1]) {
        this.marcados.set(new Set(b.marcados));
        this.fotos.set(b.fotos.slice(0, MAX_FOTOS));
        this.comentario = b.comentario ?? '';
      } else if (this.modo() === 'correccion') {
        const a = this.actual()!;
        this.fotos.set(fotosDe(a.urlEvidencia));
        this.comentario = a.comentarioUsuaria ?? '';
      }
    } catch {
      localStorage.removeItem(this.clave());
    }
  }

  guardarBorrador(): void {
    const t = this.turno();
    if (!t) return;
    const b: Borrador = { idTurno: t.idTurno!, hasta: this.periodo()[1], marcados: [...this.marcados()], fotos: this.fotos(), comentario: this.comentario };
    localStorage.setItem(this.clave(), JSON.stringify(b));
    this.ui.exito('Borrador guardado en este dispositivo.');
  }

  marcar(i: ItemRevisionDTO): void {
    const s = new Set(this.marcados());
    if (s.has(i.idItem!)) s.delete(i.idItem!); else s.add(i.idItem!);
    this.marcados.set(s);
  }

  nombreZona(id: number | null): string {
    return this.zonas().find((z) => z.idZona === id)?.nombre ?? '';
  }

  elegirFotos(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const archivos = Array.from(input.files ?? []);
    input.value = '';
    this.error.set(null);
    if (!this.fotosS.configurado) { this.error.set('No hay dónde guardar las fotos: falta configurar Supabase o Cloudinary en environment.'); return; }
    const libres = MAX_FOTOS - this.fotos().length - this.subiendo();
    if (archivos.length > libres) this.error.set(`Puedes subir hasta ${MAX_FOTOS} fotos.`);
    for (const f of archivos.slice(0, Math.max(libres, 0))) {
      if (!f.type.startsWith('image/')) { this.error.set(`"${f.name}" no es una imagen.`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { this.error.set(`"${f.name}" pesa más de ${MAX_MB} MB.`); continue; }
      this.subiendo.update((n) => n + 1);
      revisarFoto(f).then((r) => {
        if (r.aviso) this.avisosFoto.update((l) => [...l.filter((x) => !x.startsWith(f.name)), `${f.name}: ${r.aviso}.`].slice(-3));
      }).catch(() => {});
      this.fotosS.subir(f, 'limpieza').subscribe({
        next: (url) => { this.subiendo.update((n) => n - 1); this.fotos.update((l) => [...l, url]); },
        error: () => { this.subiendo.update((n) => n - 1); this.error.set(`No se pudo subir "${f.name}". Revisa tu conexión e intenta otra vez.`); },
      });
    }
  }

  quitarFoto(url: string): void {
    this.fotos.update((l) => l.filter((x) => x !== url));
  }

  enviar(): void {
    this.error.set(null);
    const t = this.turno();
    const d = this.d();
    if (!t || !d) return;
    if (this.vencido()) { this.error.set('El plazo de tu turno ya pasó. Pide un cambio de turno a la delegada para poder entregar.'); return; }
    if (!this.items().length) { this.error.set('Tu zona todavía no tiene checklist. Avísale a la administrativa.'); return; }
    if (!this.obligatoriosOk()) { this.error.set('Marca todos los puntos obligatorios del checklist.'); return; }
    if (!this.fotos().length) { this.error.set('Sube al menos una foto de cómo quedó la zona.'); return; }
    if (this.subiendo()) { this.error.set('Espera a que terminen de subir las fotos.'); return; }
    const url = this.fotos().join(' ');
    if (url.length > LIMITE_EVIDENCIA) { this.error.set('Los links de las fotos son muy largos: quita una foto.'); return; }
    if (this.comentario.length > 255) { this.error.set('El comentario puede tener hasta 255 caracteres.'); return; }
    const comentario = this.comentario.trim() || null;
    const yo = d.yo?.id ?? null;
    this.enviando.set(true);

    if (this.modo() === 'correccion') {
      const a = this.actual()!;
      // La responsable no cambia el estado (eso lo hace la revisora): sube la corrección y vuelve a correr el plazo de 24 h
      this.eS.update({ ...a, urlEvidencia: url, comentarioUsuaria: comentario, fechaEntrega: ahoraLocal(), fechaLimiteRevision: ahoraLocal(24) }).subscribe({
        next: (g) => {
          this.nS.avisar(g.idRevisora, 'ENTREGA', `${d.yo?.apodo ?? 'Tu compañera'} corrigió su limpieza: revísala de nuevo en 24 h.`, g.idEntrega).subscribe();
          registrarHistorial(this.hS, g.idEntrega!, 'OBSERVADA', 'CORREGIDA', yo, comentario ?? 'Corrección enviada.').subscribe(() => this.listo('Corrección enviada. Tu compañera la vuelve a revisar.'));
        },
        error: (e) => { this.enviando.set(false); this.error.set(textoError(e, 'No se pudo enviar la corrección.')); },
      });
      return;
    }

    const rev = this.revisora();
    const nueva: EntregaDTO = {
      idEntrega: null, urlEvidencia: url, comentarioUsuaria: comentario, fechaEntrega: ahoraLocal(), estadoRevision: 'PENDIENTE',
      observacionRevision: null, fechaRevision: null, idTurno: t.idTurno, idRevisora: rev?.id ?? null,
      fechaLimiteRevision: ahoraLocal(24), fechaLimiteCorreccion: null, tipoAceptacion: null, motivoExcepcion: null,
    };
    this.eS.insert(nueva).subscribe({
      next: (g) => {
        this.nS.avisar(rev?.id, 'ENTREGA', `${d.yo?.apodo ?? 'Una compañera'} entregó su limpieza (${this.nombresZonas()}). Tienes 24 h para revisarla.`, g.idEntrega).subscribe();
        registrarHistorial(this.hS, g.idEntrega!, null, 'PENDIENTE', yo, rev ? `Entregada. Revisa ${rev.apodo}.` : 'Entregada. Revisa la administrativa.')
        .subscribe(() => this.listo(rev ? `¡Entrega enviada! ${rev.apodo} tiene 24 h para revisarla.` : '¡Entrega enviada! La revisa la administrativa.'));
      },
      error: (e) => { this.enviando.set(false); this.error.set(textoError(e, 'No se pudo enviar la entrega.')); },
    });
  }

  private listo(msg: string): void {
    localStorage.removeItem(this.clave());
    this.enviando.set(false);
    this.marcados.set(new Set());
    this.fotos.set([]);
    this.avisosFoto.set([]);
    this.comentario = '';
    this.ui.exito(msg);
    this.cargar();
  }

  fotosDe = fotosDe;
}
