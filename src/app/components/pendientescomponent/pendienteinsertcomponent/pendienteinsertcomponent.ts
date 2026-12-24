import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PendienteCasaDTO } from '../../../models/PendienteCasaDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Pendientesservice } from '../../../services/pendientesservice';
import { Ui } from '../../../services/uiservice';
import { Usersservice } from '../../../services/usersservice';
import { Fotoscasacomponent } from '../../fotoscasacomponent/fotoscasacomponent';
import { textoError, yoDe } from '../../usuarioscomponent/usuarias-util';
import { LUGARES, TIPOS_PENDIENTE } from '../pendientes-util';

// Reportar algo de la casa: qué pasa, foto, dónde y (si se sabe) de quién es
@Component({
  selector: 'app-pendienteinsertcomponent',
  imports: [FormsModule, RouterLink, MatIconModule, Fotoscasacomponent],
  templateUrl: './pendienteinsertcomponent.html',
  styleUrl: './pendienteinsertcomponent.css',
})
export class Pendienteinsertcomponent implements OnInit {
  private readonly pS = inject(Pendientesservice);
  private readonly uS = inject(Usersservice);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  readonly tipos = TIPOS_PENDIENTE;
  readonly lugares = LUGARES;

  tipo = signal('PLATOS_SUCIOS');
  fotos = signal<string[]>([]);
  mensaje = signal('');
  lugar = signal('Cocina');
  idResponsable = signal<number | null>(null);
  chicas = signal<UsersListDTO[]>([]);
  enviando = signal(false);
  readonly elegido = computed(() => this.tipos.find((t) => t.valor === this.tipo())!);
  readonly pideDuena = computed(() => !['NO_TOCAR', 'PARA_TODAS', 'DE_QUIEN_ES'].includes(this.tipo()));
  readonly listo = computed(() => !!this.fotos().length || !!this.mensaje().trim());

  ngOnInit(): void {
    const t = this.ruta.snapshot.queryParamMap.get('tipo');
    if (t && this.tipos.some((x) => x.valor === t)) this.tipo.set(t);
    this.uS.listarActivas().subscribe({
      next: (l) => { const yo = yoDe(l); this.chicas.set(l.filter((u) => u.id !== yo?.id)); },
      error: () => {},
    });
  }

  enviar(): void {
    if (!this.listo() || this.enviando()) return;
    this.enviando.set(true);
    this.pS.insert({
      ...new PendienteCasaDTO(),
      tipo: this.tipo(),
      lugar: this.lugar() || null,
      mensaje: this.mensaje().trim() || null,
      urlFoto: this.fotos()[0] ?? null,
      idResponsable: this.pideDuena() ? this.idResponsable() : null,
    }).subscribe({
      next: () => { this.ui.exito('Avisamos a la casa.'); void this.router.navigateByUrl('/pendientes'); },
      error: (e) => { this.enviando.set(false); this.ui.error(textoError(e, 'No se pudo enviar.')); },
    });
  }
}
