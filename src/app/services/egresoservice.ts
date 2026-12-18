import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EgresoDTO } from '../models/EgresoDTO';

@Injectable({
  providedIn: 'root',
})
export class Egresoservice {
  private apiURL = `${environment.base}/api/egresos`;

  constructor(private http: HttpClient) {}

  list(): Observable<EgresoDTO[]> {
    return this.http.get<EgresoDTO[]>(this.apiURL);
  }

  insert(obj: EgresoDTO): Observable<EgresoDTO> {
    return this.http.post<EgresoDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<EgresoDTO> {
    return this.http.get<EgresoDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: EgresoDTO): Observable<EgresoDTO> {
    return this.http.put<EgresoDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Egresos en un estado (PROGRAMADO, CONFIRMADO, EJECUTADO)
  listarPorEstado(estado: string): Observable<EgresoDTO[]> {
    return this.http.get<EgresoDTO[]>(`${this.apiURL}/estado/${estado}`);
  }
}
