import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AprobacionMenuDTO } from '../models/AprobacionMenuDTO';

// /api/aprobaciones-menu (bloque 5: cocina)
@Injectable({
  providedIn: 'root',
})
export class Aprobacionesmenuservice {
  private apiURL = `${environment.base}/api/aprobaciones-menu`;

  constructor(private http: HttpClient) {}

  list(): Observable<AprobacionMenuDTO[]> {
    return this.http.get<AprobacionMenuDTO[]>(this.apiURL);
  }

  insert(obj: AprobacionMenuDTO): Observable<AprobacionMenuDTO> {
    return this.http.post<AprobacionMenuDTO>(this.apiURL, obj);
  }

  listId(id: number): Observable<AprobacionMenuDTO> {
    return this.http.get<AprobacionMenuDTO>(`${this.apiURL}/${id}`);
  }

  update(obj: AprobacionMenuDTO): Observable<AprobacionMenuDTO> {
    return this.http.put<AprobacionMenuDTO>(this.apiURL, obj);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiURL}/${id}`);
  }

  listarPorMenu(idMenuSemanal: number): Observable<AprobacionMenuDTO[]> {
    return this.http.get<AprobacionMenuDTO[]>(`${this.apiURL}/menu/${idMenuSemanal}`);
  }
}
