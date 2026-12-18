import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { ahoraLocal } from '../shared/limpieza-util';

// /api/notificaciones · Crea avisos para una usuaria (la pantalla para leerlas es del bloque 8)
@Injectable({
  providedIn: 'root',
})
export class Notificacionesservice {
  private readonly http = inject(HttpClient);
  private apiURL = `${environment.base}/api/notificaciones`;

  // Nunca corta el flujo: si un aviso falla, lo demás sigue
  avisar(idUsuario: number | null | undefined, tipo: string, mensaje: string, idEvento: number | null = null): Observable<unknown> {
    if (!idUsuario) return of(null);
    return this.http.post(this.apiURL, { idUsuario, tipo, mensaje: mensaje.slice(0, 500), fecha: ahoraLocal(), leida: false, idEvento }).pipe(catchError(() => of(null)));
  }

  avisarVarias(ids: (number | null | undefined)[], tipo: string, mensaje: string, idEvento: number | null = null): Observable<unknown> {
    const unicos = [...new Set(ids.filter((x): x is number => !!x))];
    return unicos.length ? forkJoin(unicos.map((id) => this.avisar(id, tipo, mensaje, idEvento))) : of(null);
  }
}
