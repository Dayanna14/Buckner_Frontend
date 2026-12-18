import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { AvisoListDTO } from '../../../models/AvisoListDTO';
import { AvisoLecturaInsertDTO } from '../../../models/AvisoLecturaInsertDTO';
import { Avisoservice } from '../../../services/avisoservice';
import { Avisolecturaservice } from '../../../services/avisolecturaservice';
import { Usersservice } from '../../../services/usersservice';
import { Loginservice } from '../../../services/loginservice';
import { Cargandocomponent } from '../../cargandocomponent/cargandocomponent';

// Avisos: lo que todas deben saber. Al abrirlos quedan como leídos
@Component({
  selector: 'app-avisovercomponent',
  imports: [Cargandocomponent, DatePipe, RouterLink, MatIconModule],
  templateUrl: './avisovercomponent.html',
  styleUrl: './avisovercomponent.css',
})
export class Avisovercomponent implements OnInit {
  avisos: AvisoListDTO[] = [];
  nuevos = new Set<number>();
  lecturas = new Map<number, number>();
  totalChicas: number = 0;
  cargando: boolean = true;

  constructor(
    private aS: Avisoservice,
    private alS: Avisolecturaservice,
    private uS: Usersservice,
    private loginService: Loginservice,
    private cdr: ChangeDetectorRef,
  ) {}

  get puedePublicar(): boolean {
    return this.loginService.hasAnyRole(['ADMIN', 'DELEGADA']);
  }

  ngOnInit(): void {
    this.uS.listarActivas().subscribe({ next: data => { this.totalChicas = data.length; this.cdr.detectChanges(); } });
    this.uS.yo().subscribe({
      next: yo => {
        const miId = yo.id ?? 0;
        forkJoin({ todos: this.aS.listarRecientes(), noLeidos: this.aS.noLeidos(miId) }).subscribe({
          next: ({ todos, noLeidos }) => {
            this.avisos = todos;
            this.nuevos = new Set(noLeidos.map(a => a.idAviso));
            this.cargando = false;
            this.cdr.detectChanges();
            // Marcar como leídos los que eran nuevos
            noLeidos.forEach(a => {
              const l: AvisoLecturaInsertDTO = { idLectura: 0, avisoIdAviso: a.idAviso, usuarioId: miId, fecha: this.ahora() };
              this.alS.insert(l).subscribe({ next: () => this.contar(a.idAviso) });
            });
            todos.forEach(a => this.contar(a.idAviso));
          },
          error: () => { this.cargando = false; this.cdr.detectChanges(); },
        });
      },
    });
  }

  contar(idAviso: number): void {
    this.alS.contarLecturas(idAviso).subscribe({
      next: n => { this.lecturas.set(idAviso, n); this.cdr.detectChanges(); },
    });
  }

  ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
