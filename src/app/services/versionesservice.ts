import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { VersionRecetaDTO } from '../models/VersionRecetaDTO';

// /api/versiones-receta (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Versionesservice {
  private apiURL = `${environment.base}/api/versiones-receta`;

  constructor(private http: HttpClient) {}

  list(): Observable<VersionRecetaDTO[]> {
    return this.http.get<VersionRecetaDTO[]>(this.apiURL);
  }

  insert(obj: VersionRecetaDTO): Observable<VersionRecetaDTO> {
    return this.http.post<VersionRecetaDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<VersionRecetaDTO> {
    return this.http.get<VersionRecetaDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: VersionRecetaDTO): Observable<VersionRecetaDTO> {
    return this.http.put<VersionRecetaDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorPlato(idPlato: number): Observable<VersionRecetaDTO[]> {
    return this.http.get<VersionRecetaDTO[]>(`${this.apiURL}/plato/${idPlato}`);
  }
}
