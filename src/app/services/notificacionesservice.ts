import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { NotificacionInsertDTO } from '../models/NotificacionInsertDTO';
import { NotificacionListDTO } from '../models/NotificacionListDTO';

@Injectable({
  providedIn: 'root',
})
export class Notificacionesservice {
  private apiURL = `${environment.base}/api/notificaciones`;

  constructor(private http: HttpClient) {}

  list(): Observable<NotificacionListDTO[]> {
    return this.http.get<NotificacionListDTO[]>(this.apiURL);
  }

  insert(obj: NotificacionInsertDTO): Observable<NotificacionListDTO> {
    return this.http.post<NotificacionListDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<NotificacionListDTO> {
    return this.http.get<NotificacionListDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: NotificacionInsertDTO): Observable<NotificacionListDTO> {
    return this.http.put<NotificacionListDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Notificaciones sin leer de una persona
  listarNoLeidas(idUsuario: number): Observable<NotificacionListDTO[]> {
    return this.http.get<NotificacionListDTO[]>(`${this.apiURL}/usuario/${idUsuario}/no-leidas`);
  }

  // Marca una notificación como leída
  marcarLeida(id: number): Observable<NotificacionListDTO> {
    return this.http.put<NotificacionListDTO>(`${this.apiURL}/${id}/leida`, {});
  }

  // Avisa a una persona; nunca corta el flujo: si falla, lo demás sigue
  avisar(idUsuario: number | null | undefined, tipo: string, mensaje: string, idEvento: number | null = null): Observable<unknown> {
    if (!idUsuario) return of(null);
    const obj: NotificacionInsertDTO = { idNotificacion: null, idUsuario, tipo, mensaje: mensaje.slice(0, 500), fecha: this.ahora(), leida: false, idEvento };
    return this.insert(obj).pipe(catchError(() => of(null)));
  }

  avisarVarias(ids: (number | null | undefined)[], tipo: string, mensaje: string, idEvento: number | null = null): Observable<unknown> {
    const unicos = [...new Set(ids.filter((x): x is number => !!x))];
    return unicos.length ? forkJoin(unicos.map((id) => this.avisar(id, tipo, mensaje, idEvento))) : of(null);
  }

  // Fecha y hora local como "AAAA-MM-DDTHH:mm:ss" (lo que espera el backend)
  private ahora(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
