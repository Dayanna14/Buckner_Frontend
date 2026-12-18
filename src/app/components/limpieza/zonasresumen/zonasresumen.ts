import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Pestanascomponent, PESTANAS_ZONAS } from '../../../shared/pestanas/pestanas';
import { Zonasservice } from '../../../services/zonasservice';
import { Itemsrevisionservice } from '../../../services/itemsrevisionservice';
import { Compatibilidadservice } from '../../../services/compatibilidadservice';
import { ZonaDTO } from '../../../models/ZonaDTO';
import { ItemRevisionDTO } from '../../../models/ItemRevisionDTO';
import { CompatibilidadZonaDTO } from '../../../models/CompatibilidadZonaDTO';
import { iconoZona } from '../../../shared/limpieza-util';
import { textoError } from '../../../shared/usuarias-util';
import { Ui } from '../../../shared/ui';

// Mockup 04_admin_09: Zonas y revisión (lista de zonas, checklist y compatibilidad)
@Component({
  selector: 'app-zonasresumen',
  imports: [RouterLink, FormsModule, MatIconModule, MatTooltipModule, Pestanascomponent],
  templateUrl: './zonasresumen.html',
  styleUrls: ['../../../shared/modulo.css', './zonasresumen.css'],
})
export class Zonasresumencomponent implements OnInit {
  private readonly zS = inject(Zonasservice);
  private readonly iS = inject(Itemsrevisionservice);
  private readonly cS = inject(Compatibilidadservice);
  private readonly ui = inject(Ui);
  readonly pestanas = PESTANAS_ZONAS;
  readonly icono = iconoZona;

  cargando = signal(true);
  zonas = signal<ZonaDTO[]>([]);
  items = signal<ItemRevisionDTO[]>([]);
  reglas = signal<CompatibilidadZonaDTO[]>([]);
  idSel = signal<number | null>(null);
  ocupado = signal(false);

  // Agregar ítem
  agregando = signal(false);
  nuevoTexto = '';
  nuevoObligatorio = true;
  errorItem = signal<string | null>(null);

  readonly sel = computed(() => this.zonas().find((z) => z.idZona === this.idSel()) ?? null);
  readonly itemsSel = computed(() => this.items().filter((i) => i.idZona === this.idSel()).sort((a, b) => Number(b.activo) - Number(a.activo) || Number(b.obligatorio) - Number(a.obligatorio)));
  readonly otras = computed(() => this.zonas().filter((z) => z.idZona !== this.idSel()));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    forkJoin({ z: this.zS.list(), i: this.iS.list(), c: this.cS.list() }).subscribe({
      next: ({ z, i, c }) => {
        this.zonas.set([...z].sort((a, b) => Number(b.activa) - Number(a.activa) || a.nombre.localeCompare(b.nombre)));
        this.items.set(i);
        this.reglas.set(c);
        if (!this.sel() && z.length) this.idSel.set(this.zonas()[0].idZona);
        this.cargando.set(false);
      },
      error: (e) => { this.cargando.set(false); this.ui.error(textoError(e, 'No se pudieron cargar las zonas.')); },
    });
  }

  elegir(z: ZonaDTO): void {
    this.idSel.set(z.idZona);
    this.agregando.set(false);
  }

  // Interruptores Agrupable y Activa (PUT /api/zonas)
  cambiarZona(campo: 'agrupable' | 'activa', valor: boolean): void {
    const z = this.sel();
    if (!z || this.ocupado()) return;
    this.ocupado.set(true);
    this.zS.update({ ...z, [campo]: valor }).subscribe({
      next: (g) => {
        this.zonas.update((l) => l.map((x) => (x.idZona === z.idZona ? { ...x, ...g } : x)));
        this.ocupado.set(false);
        this.ui.exito(campo === 'activa' ? (valor ? `${z.nombre} está activa.` : `${z.nombre} quedó inactiva: no recibe turnos nuevos.`) : (valor ? `${z.nombre} se puede agrupar.` : `${z.nombre} ya no se agrupa con otras.`));
      },
      error: (e) => { this.ocupado.set(false); this.ui.error(textoError(e, 'No se pudo guardar.')); },
    });
  }

  // OBLIGATORIO ↔ OPCIONAL
  cambiarTipo(i: ItemRevisionDTO): void {
    this.guardarItem({ ...i, obligatorio: !i.obligatorio }, i.obligatorio ? 'Ahora es opcional.' : 'Ahora es obligatorio.');
  }

  cambiarActivo(i: ItemRevisionDTO): void {
    this.guardarItem({ ...i, activo: !i.activo }, i.activo ? 'Ítem desactivado: ya no se revisa.' : 'Ítem activado.');
  }

  private guardarItem(i: ItemRevisionDTO, msg: string): void {
    this.iS.update(i).subscribe({
      next: (g) => { this.items.update((l) => l.map((x) => (x.idItem === i.idItem ? { ...x, ...g } : x))); this.ui.exito(msg); },
      error: (e) => this.ui.error(textoError(e, 'No se pudo guardar el ítem.')),
    });
  }

  eliminarItem(i: ItemRevisionDTO): void {
    this.ui.confirmar({ titulo: '¿Eliminar este ítem?', detalle: `"${i.descripcion}" dejará de estar en el checklist. Si ya se revisó en entregas, mejor desactívalo.`, boton: 'Sí, eliminar', peligro: true })
      .subscribe((si) => {
        if (!si) return;
        this.iS.delete(i.idItem!).subscribe({
          next: () => { this.items.update((l) => l.filter((x) => x.idItem !== i.idItem)); this.ui.exito('Ítem eliminado.'); },
          error: (e) => this.ui.error(textoError(e, 'No se pudo eliminar: ya tiene revisiones. Desactívalo.')),
        });
      });
  }

  abrirAgregar(): void {
    this.agregando.set(true);
    this.nuevoTexto = '';
    this.nuevoObligatorio = true;
    this.errorItem.set(null);
  }

  agregarItem(): void {
    const texto = this.nuevoTexto.trim();
    if (!texto) { this.errorItem.set('Escribe qué se revisa.'); return; }
    if (texto.length > 200) { this.errorItem.set('Máximo 200 caracteres.'); return; }
    if (this.itemsSel().some((i) => i.descripcion.trim().toLowerCase() === texto.toLowerCase())) { this.errorItem.set('Esa zona ya tiene ese ítem.'); return; }
    this.iS.insert({ idItem: null, descripcion: texto, obligatorio: this.nuevoObligatorio, activo: true, idZona: this.idSel() }).subscribe({
      next: (g) => { this.items.update((l) => [...l, g]); this.agregando.set(false); this.ui.exito('Ítem agregado.'); },
      error: (e) => this.errorItem.set(textoError(e, 'No se pudo agregar.')),
    });
  }

  // Compatibilidad: sin regla o "permitida" = pueden ir juntas
  regla(otra: ZonaDTO): CompatibilidadZonaDTO | undefined {
    const a = this.idSel(), b = otra.idZona;
    return this.reglas().find((r) => (r.idZonaOrigen === a && r.idZonaDestino === b) || (r.idZonaOrigen === b && r.idZonaDestino === a));
  }

  permitida(otra: ZonaDTO): boolean {
    return this.regla(otra)?.permitida !== false;
  }

  alternar(otra: ZonaDTO): void {
    const r = this.regla(otra);
    const fin = (msg: string) => () => { this.cS.list().subscribe((c) => this.reglas.set(c)); this.ui.exito(msg); };
    const err = (e: any) => this.ui.error(textoError(e, 'No se pudo cambiar la compatibilidad.'));
    const z = this.sel()!.nombre;
    if (!r) {
      this.cS.insert({ idCompatibilidad: null, idZonaOrigen: this.idSel(), idZonaDestino: otra.idZona, permitida: false })
        .subscribe({ next: fin(`${z} y ${otra.nombre} ya no pueden ir en el mismo grupo.`), error: err });
    } else {
      this.cS.update({ ...r, permitida: !r.permitida })
        .subscribe({ next: fin(r.permitida ? `${z} y ${otra.nombre} ya no pueden ir en el mismo grupo.` : `${z} y ${otra.nombre} pueden ir juntas.`), error: err });
    }
  }
}
