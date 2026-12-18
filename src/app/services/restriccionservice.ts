import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RestriccionAlimentariaDTO } from '../models/RestriccionAlimentariaDTO';

@Injectable({
  providedIn: 'root',
})
export class Restriccionservice {
  private apiURL = `${environment.base}/api/restricciones`;

  constructor(private http: HttpClient) {}

  list(): Observable<RestriccionAlimentariaDTO[]> {
    return this.http.get<RestriccionAlimentariaDTO[]>(this.apiURL);
  }

  insert(obj: RestriccionAlimentariaDTO): Observable<RestriccionAlimentariaDTO> {
    return this.http.post<RestriccionAlimentariaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<RestriccionAlimentariaDTO> {
    return this.http.get<RestriccionAlimentariaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: RestriccionAlimentariaDTO): Observable<RestriccionAlimentariaDTO> {
    return this.http.put<RestriccionAlimentariaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  // ===== Consultas propias =====

  // Restricciones de una usuaria
  listarPorUsuario(idUsuario: number): Observable<RestriccionAlimentariaDTO[]> {
    return this.http.get<RestriccionAlimentariaDTO[]>(`${this.apiURL}/usuario/${idUsuario}`);
  }
}
