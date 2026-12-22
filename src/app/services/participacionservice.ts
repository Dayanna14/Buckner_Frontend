import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ParticipacionActividadDTO } from '../models/ParticipacionActividadDTO';

import { campo, filtrar, unoDe } from './consultas-front';
@Injectable({
  providedIn: 'root',
})
export class Participacionservice {
  private apiURL = `${environment.base}/api/participaciones`;

  constructor(private http: HttpClient) {}

  list(): Observable<ParticipacionActividadDTO[]> {
    return this.http.get<ParticipacionActividadDTO[]>(this.apiURL);
  }

  insert(obj: ParticipacionActividadDTO): Observable<ParticipacionActividadDTO> {
    return this.http.post<ParticipacionActividadDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<ParticipacionActividadDTO> {
    return unoDe(this.list(), 'idParticipacion', id);
  }

  update(obj: ParticipacionActividadDTO): Observable<ParticipacionActividadDTO> {
    return this.http.put<ParticipacionActividadDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Actividades de una usuaria
  listarPorUsuario(idUsuario: number): Observable<ParticipacionActividadDTO[]> {
    return this.http.get<ParticipacionActividadDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }
}
