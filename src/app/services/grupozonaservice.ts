import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { GrupoZonaDTO } from '../models/GrupoZonaDTO';

// /api/grupos-limpieza-zonas (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Grupozonaservice {
  private apiURL = `${environment.base}/api/grupos-limpieza-zonas`;

  constructor(private http: HttpClient) {}

  list(): Observable<GrupoZonaDTO[]> {
    return this.http.get<GrupoZonaDTO[]>(this.apiURL);
  }

  insert(obj: GrupoZonaDTO): Observable<GrupoZonaDTO> {
    return this.http.post<GrupoZonaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<GrupoZonaDTO> {
    return this.http.get<GrupoZonaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: GrupoZonaDTO): Observable<GrupoZonaDTO> {
    return this.http.put<GrupoZonaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorGrupo(idGrupo: number): Observable<GrupoZonaDTO[]> {
    return this.http.get<GrupoZonaDTO[]>(`${this.apiURL}/grupo/${idGrupo}`);
  }
}
