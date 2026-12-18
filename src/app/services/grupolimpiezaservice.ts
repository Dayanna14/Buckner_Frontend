import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { GrupoLimpiezaDTO } from '../models/GrupoLimpiezaDTO';

// /api/grupos-limpieza (bloque 3: limpieza)
@Injectable({
  providedIn: 'root',
})
export class Grupolimpiezaservice {
  private apiURL = `${environment.base}/api/grupos-limpieza`;

  constructor(private http: HttpClient) {}

  list(): Observable<GrupoLimpiezaDTO[]> {
    return this.http.get<GrupoLimpiezaDTO[]>(this.apiURL);
  }

  insert(obj: GrupoLimpiezaDTO): Observable<GrupoLimpiezaDTO> {
    return this.http.post<GrupoLimpiezaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<GrupoLimpiezaDTO> {
    return this.http.get<GrupoLimpiezaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: GrupoLimpiezaDTO): Observable<GrupoLimpiezaDTO> {
    return this.http.put<GrupoLimpiezaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarVigentes(): Observable<GrupoLimpiezaDTO[]> {
    return this.http.get<GrupoLimpiezaDTO[]>(`${this.apiURL}/vigentes`);
  }
}
