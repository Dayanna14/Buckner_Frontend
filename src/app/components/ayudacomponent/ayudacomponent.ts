import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Loginservice } from '../../services/loginservice';
import { Notificacionesservice } from '../../services/notificacionesservice';
import { Roleservice } from '../../services/roleservice';
import { Usersservice } from '../../services/usersservice';
import { Ui } from '../../services/uiservice';
import { MOTIVOS_PEDIDO, TIPO_PEDIDO, armarPedido, idsConRol } from './pedidos-util';

interface Opcion { clave: string; titulo: string; detalle: string; icono: string; quien: 'TU' | 'DELEGADA' | 'ADMIN'; }

// «¿Algo no está bien?»: 1) qué pasó, 2) lo arreglas tú, 3) avisar a la delegada (o a la administración)
@Component({
  selector: 'app-ayudacomponent',
  imports: [FormsModule, MatIconModule],
  templateUrl: './ayudacomponent.html',
  styleUrl: './ayudacomponent.css',
})
export class Ayudacomponent implements OnInit {
  paso: 1 | 2 | 3 = 1;
  motivo: Opcion | null = null;
  delegadas: { id: number; apodo: string }[] = [];
  admins: number[] = [];
  miId: number = 0;
  turno: string = '';
  texto: string = '';
  alAdmin: boolean = false;
  enviando: boolean = false;
  enviado: boolean = false;

  opciones: Opcion[] = [
    { clave: 'YO', titulo: 'Me equivoqué en algo que registré', detalle: 'Una entrega, una revisión o una boleta', icono: 'edit', quien: 'TU' },
    { clave: 'TURNO', titulo: 'No puedo cumplir mi turno', detalle: 'Limpieza, basura o compras', icono: 'schedule', quien: 'DELEGADA' },
    { clave: 'REVISION', titulo: 'No estoy de acuerdo con una revisión', detalle: 'Quieres que alguien más la mire', icono: 'warning', quien: 'ADMIN' },
    { clave: 'DATOS', titulo: 'Mis datos están mal', detalle: 'Mi nombre, correo o teléfono', icono: 'person', quien: 'ADMIN' },
    { clave: 'OTRA', titulo: 'Otra cosa', detalle: 'Cuéntalo con tus palabras', icono: 'notifications', quien: 'DELEGADA' },
  ];

  arreglos = [
    { titulo: 'Mi entrega de limpieza', detalle: 'Cambiar fotos o mensaje', icono: 'cleaning_services', link: '/limpieza/mi-limpieza' },
    { titulo: 'Mi revisión a una compañera', detalle: 'Cambiar lo que marcaste', icono: 'check', link: '/limpieza/revisar' },
    { titulo: 'Mi boleta de compras', detalle: 'Cambiar monto o foto', icono: 'attach_money', link: '/compras/semana' },
  ];

  constructor(
    private ref: MatDialogRef<Ayudacomponent>,
    private router: Router,
    private loginService: Loginservice,
    private nS: Notificacionesservice,
    private rS: Roleservice,
    private uS: Usersservice,
    private ui: Ui,
    private cdr: ChangeDetectorRef,
  ) {}

  get soyDelegada(): boolean {
    return this.loginService.hasAnyRole(['DELEGADA', 'ADMIN']);
  }

  ngOnInit(): void {
    forkJoin({ yo: this.uS.yo(), roles: this.rS.list(), usuarias: this.uS.listarActivas() }).subscribe({
      next: ({ yo, roles, usuarias }) => {
        this.miId = yo.id ?? 0;
        this.admins = idsConRol(roles, 'ADMIN');
        const ids = idsConRol(roles, 'DELEGADA').filter((id) => id !== this.miId && !this.admins.includes(id));
        this.delegadas = usuarias.filter((u) => ids.includes(u.id)).map((u) => ({ id: u.id, apodo: u.apodo || u.username }));
        this.cdr.detectChanges();
      },
    });
  }

  // A quién le llega: la delegada salvo que sea tema de la administración, que ella sea delegada o que no haya delegada
  get vaAlAdmin(): boolean {
    return this.alAdmin || this.motivo?.quien === 'ADMIN' || this.soyDelegada || !this.delegadas.length;
  }

  get destino(): string {
    return this.vaAlAdmin ? 'la administración' : this.delegadas.length === 1 ? this.delegadas[0].apodo : 'las delegadas';
  }

  chip(o: Opcion): string {
    if (o.quien === 'TU') return 'Lo arreglas tú';
    return o.quien === 'ADMIN' || this.soyDelegada ? 'Administración' : 'Delegada';
  }

  elegir(o: Opcion): void {
    this.motivo = o;
    this.paso = o.quien === 'TU' ? 2 : 3;
  }

  // Desde «Lo arreglas tú» también puede escribir a la delegada
  avisarDesdeArreglos(): void {
    this.motivo = this.opciones.find((o) => o.clave === 'OTRA') ?? null;
    this.paso = 3;
  }

  ir(link: string): void {
    this.ref.close();
    this.router.navigateByUrl(link);
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  enviar(): void {
    const texto = this.texto.trim();
    if (!texto || this.enviando || !this.motivo) return;
    const clave = this.motivo.clave in MOTIVOS_PEDIDO ? this.motivo.clave : 'OTRA';
    const mensaje = armarPedido(clave, this.turno.trim() ? `${this.turno.trim()} · ${texto}` : texto);
    const para = this.vaAlAdmin ? this.admins : this.delegadas.map((d) => d.id);
    if (!para.length) { this.ui.error('No hay a quién enviarlo todavía'); return; }
    this.enviando = true;
    this.nS.avisarVarias(para, TIPO_PEDIDO, mensaje, this.miId).subscribe({
      next: () => { this.enviando = false; this.enviado = true; this.cdr.detectChanges(); },
      error: () => { this.enviando = false; this.ui.error('No se pudo enviar'); this.cdr.detectChanges(); },
    });
  }

  cerrar(): void {
    this.ref.close();
  }
}
