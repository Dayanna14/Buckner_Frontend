import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SeguimientoInduccionDTO } from '../models/SeguimientoInduccionDTO';

@Injectable({
  providedIn: 'root',
})
export class Seguimientoservice {
  private apiURL = `${environment.base}/api/seguimientos-induccion`;

  constructor(private http: HttpClient) {}

  list(): Observable<SeguimientoInduccionDTO[]> {
    return this.http.get<SeguimientoInduccionDTO[]>(this.apiURL);
  }

  insert(obj: SeguimientoInduccionDTO): Observable<SeguimientoInduccionDTO> {
    return this.http.post<SeguimientoInduccionDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<SeguimientoInduccionDTO> {
    return this.http.get<SeguimientoInduccionDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: SeguimientoInduccionDTO): Observable<SeguimientoInduccionDTO> {
    return this.http.put<SeguimientoInduccionDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Actividades de inducción de una usuaria
  listarPorUsuario(idUsuario: number): Observable<SeguimientoInduccionDTO[]> {
    return this.http.get<SeguimientoInduccionDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }
}
