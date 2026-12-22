import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { AvisoInsertDTO } from '../../../models/AvisoInsertDTO';
import { AvisoLecturaListDTO } from '../../../models/AvisoLecturaListDTO';
import { UsersListDTO } from '../../../models/UsersListDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Avisolecturaservice } from '../../../services/avisolecturaservice';
import { Usersservice } from '../../../services/usersservice';
import { Roleservice } from '../../../services/roleservice';
import { RoleListDTO } from '../../../models/RoleListDTO';
import { conRoles } from '../../usuarioscomponent/usuarias-util';
import { Whatsappservice } from '../../../services/whatsappservice';

// Un aviso importante empieza con ❗ (así no hay que cambiar la base de datos)
const MARCA = '❗ ';

// Avisos de la asistenta (igual al Figma). La tabla del CRUD sigue en /avisos/listar.
@Component({
  selector: 'app-avisopanelcomponent',
  imports: [DatePipe, RouterLink, FormsModule, MatSnackBarModule],
  templateUrl: './avisopanelcomponent.html',
  styleUrl: './avisopanelcomponent.css',
})
export class Avisopanelcomponent implements OnInit {
  cargando: boolean = true;
  avisos: AvisoListDTO[] = [];
  lecturas: AvisoLecturaListDTO[] = [];
  chicas: UsersListDTO[] = [];
  delegadas = new Set<number>();
  filtro: 'todos' | 'importantes' | 'mios' = 'todos';
  miId: number | null = null;
  hoy: string = new Date().toDateString();

  // Formulario de aviso nuevo
  texto: string = '';
  importante: boolean = false;
  publicando: boolean = false;

  constructor(
    private aS: Avisoservice,
    private lS: Avisolecturaservice,
    private uS: Usersservice,
    private roS: Roleservice,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private wS: Whatsappservice,
    private route: ActivatedRoute,
  ) {}

  // 💬 Enviar el aviso al grupo de WhatsApp de la casa (enlace wa.me)
  enviarGrupo(a: AvisoListDTO): void {
    this.wS.enviar(`${this.esImportante(a) ? '❗ *Aviso importante*' : '📣 *Aviso de la casa*'}\n\n${this.limpio(a)}\n\n— RedBeca`);
  }

  ngOnInit(): void {
    // Si viene de Yady («Usar este aviso»), el texto ya llega escrito en «Nuevo aviso»
    this.route.queryParamMap.subscribe((q) => { const t = q.get('texto'); if (t) { this.texto = t.slice(0, 500); this.cdr.detectChanges(); } });
    this.uS.yo().subscribe({ next: (u) => { this.miId = u.id; this.cdr.detectChanges(); } });
    this.cargar();
  }

  cargar(): void {
    forkJoin({ avisos: this.aS.list(), lecturas: this.lS.list(), us: this.uS.list(), roles: this.roS.list().pipe(catchError(() => of([] as RoleListDTO[]))) }).subscribe({
      next: ({ avisos, lecturas, us, roles }) => {
        const usuarios = conRoles(us, roles);
        this.avisos = [...avisos].sort((a, b) => b.fechaPublicacion.localeCompare(a.fechaPublicacion));
        this.lecturas = lecturas;
        this.chicas = usuarios.filter((u) => u.enabled && (u.roles.includes('USUARIA') || u.roles.includes('DELEGADA')));
        this.delegadas = new Set(usuarios.filter((u) => u.roles.includes('DELEGADA')).map((u) => u.id));
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.notificar('No se pudo cargar los avisos', 'error');
      },
    });
  }

  get visibles(): AvisoListDTO[] {
    if (this.filtro === 'importantes') return this.avisos.filter((a) => this.esImportante(a));
    if (this.filtro === 'mios') return this.avisos.filter((a) => a.idUsuario === this.miId);
    return this.avisos;
  }

  esImportante(a: AvisoListDTO): boolean { return a.tipo === 'URGENTE' || a.mensaje.startsWith(MARCA.trim()); }
  limpio(a: AvisoListDTO): string { return a.mensaje.replace(MARCA.trim(), '').trim(); }

  leyeron(a: AvisoListDTO): UsersListDTO[] {
    const ids = new Set(this.lecturas.filter((l) => l.idAviso === a.idAviso).map((l) => l.idUsuario));
    return this.chicas.filter((c) => ids.has(c.id));
  }
  faltan(a: AvisoListDTO): string[] {
    const ids = new Set(this.leyeron(a).map((c) => c.id));
    return this.chicas.filter((c) => !ids.has(c.id) && c.id !== a.idUsuario).map((c) => c.apodo);
  }

  esHoy(fecha: string): boolean { return new Date(fecha).toDateString() === this.hoy; }

  publicar(): void {
    const texto = this.texto.trim();
    if (!texto || this.publicando || this.miId === null) return;
    const dto: AvisoInsertDTO = {
      idAviso: 0,
      idUsuario: this.miId,
      titulo: texto.slice(0, 60),
      mensaje: texto,
      tipo: this.importante ? 'URGENTE' : 'INFORMATIVO',
      activo: true,
      fechaPublicacion: this.ahora(),
    };
    this.publicando = true;
    this.aS.insert(dto).subscribe({
      next: () => {
        this.publicando = false;
        this.texto = '';
        this.importante = false;
        this.notificar('Aviso publicado ✦ Las chicas ya lo ven', 'exito');
        this.cargar();
      },
      error: (err) => {
        this.publicando = false;
        this.cdr.detectChanges();
        this.notificar(err?.error?.message ?? 'No se pudo publicar', 'error');
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'advertencia' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, horizontalPosition: 'right', verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  private ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
